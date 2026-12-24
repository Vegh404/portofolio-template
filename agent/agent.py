#!/usr/bin/env python3
"""Sends one measurement of this server to the website, then exits.

It reads /proc, the size of the root disk and a container list prepared by systemd. It accepts no
connections, runs no commands and ignores what the website answers, apart from success or failure.
"""
import json
import os
import sys
import urllib.error
import urllib.request


def read(path):
    with open(path, encoding="utf-8") as file:
        return file.read()


def cpu():
    # user nice system idle iowait irq softirq steal. Guest time is already part of user.
    times = [int(n) for n in read("/proc/stat").split("\n", 1)[0].split()[1:9]]
    return sum(times), times[3] + times[4]


def memory():
    values = {}
    for line in read("/proc/meminfo").splitlines():
        name, value = line.split(":")
        values[name] = int(value.split()[0]) * 1024
    return values["MemTotal"], values["MemTotal"] - values["MemAvailable"]


def network():
    # Only the interface that leads to the internet; Docker's own would count traffic twice.
    routes = [line.split() for line in read("/proc/net/route").splitlines()[1:]]
    interface = next((r[0] for r in routes if r[1] == "00000000"), None)
    for line in read("/proc/net/dev").splitlines()[2:]:
        name, values = line.split(":", 1)
        if name.strip() == interface:
            values = values.split()
            return int(values[0]), int(values[8])
    return 0, 0


def containers(path):
    items = [json.loads(line) for line in read(path).splitlines() if line]
    return [{"name": i["Names"], "state": i["State"], "status": i["Status"]} for i in items]


def report(container_file):
    cpu_total, cpu_idle = cpu()
    mem_total, mem_used = memory()
    rx_total, tx_total = network()
    disk = os.statvfs("/")
    return {
        "load": os.getloadavg()[0],
        "mem_total": mem_total,
        "mem_used": mem_used,
        "disk_total": disk.f_blocks * disk.f_frsize,
        "disk_used": (disk.f_blocks - disk.f_bfree) * disk.f_frsize,
        "uptime": float(read("/proc/uptime").split()[0]),
        "cpu_total": cpu_total,
        "cpu_idle": cpu_idle,
        "rx_total": rx_total,
        "tx_total": tx_total,
        "containers": containers(container_file),
    }


class NoRedirect(urllib.request.HTTPRedirectHandler):
    """The token goes to the configured address and nowhere else."""

    def redirect_request(self, *args):
        return None


def main():
    url, token_file, container_file = sys.argv[1:]
    request = urllib.request.Request(
        url,
        data=json.dumps(report(container_file)).encode(),
        headers={"Authorization": f"Bearer {read(token_file).strip()}", "Content-Type": "application/json"},
    )
    try:
        with urllib.request.build_opener(NoRedirect).open(request, timeout=20):
            pass
    except urllib.error.URLError as error:
        sys.exit(f"Not delivered: {error}")


if __name__ == "__main__":
    main()
