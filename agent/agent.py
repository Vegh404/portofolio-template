#!/usr/bin/env python3
"""Sends one measurement of this server to the website, then exits.

It reads /proc, the size of the root disk and the status files prepared by collect.sh. It accepts no
connections, runs no commands and ignores what the website answers, apart from success or failure.
"""
import json
import os
import re
import sys
import urllib.error
import urllib.request
from datetime import datetime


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


def jails(path):
    """The addresses fail2ban is blocking, or None if it did not answer."""
    if not os.path.exists(path):
        return None
    found = []
    for part in read(path).split("Status for the jail: ")[1:]:
        value = lambda label: re.search(label + r":[ \t]*(.*)", part).group(1).strip()
        found.append({
            "name": part.split("\n", 1)[0].strip(),
            "failed": int(value("Total failed")),
            "blocked": int(value("Total banned")),
            "now": int(value("Currently banned")),
            "addresses": sorted(value("Banned IP list").split())[:1000],
        })
    return found


def size(text):
    """Docker writes sizes for people: "0B", "12.3kB", "1.2GB". Unknown ones are "N/A"."""
    match = re.match(r"([\d.]+) ?([kKMGT]?)B", text)
    return round(float(match[1]) * 1000 ** " KMGT".index(match[2].upper() or " ")) if match else 0


def storage(path):
    """What fills the disk, or None if it was not measured."""
    if not os.path.exists(path):
        return None
    docker, rest = read(path).split("--- totals\n")
    totals, folders = rest.split("--- folders\n")
    images, volumes, builds = (json.loads(line) or [] for line in docker.splitlines() if line)
    return {
        "at": round(os.path.getmtime(path) * 1000),
        "images": [{
            "repository": i["Repository"],
            "tag": i["Tag"],
            "created": round(datetime.strptime(i["CreatedAt"][:25], "%Y-%m-%d %H:%M:%S %z").timestamp() * 1000),
            "size": size(i["Size"]),
            "own": size(i["UniqueSize"]),
            "used": i["Containers"] != "0",
        } for i in images[:300]],
        "volumes": [{"name": v["Name"], "size": size(v["Size"]), "used": v["Links"] != "0"} for v in volumes[:300]],
        "build_cache": sum(size(b["Size"]) for b in builds if b["InUse"] != "true"),
        "docker": sum(size(t["Size"]) for t in map(json.loads, totals.splitlines())),
        "folders": [{"path": p, "size": int(kb) * 1024} for kb, p in (f.split("\t", 1) for f in folders.splitlines())],
    }


def report(folder):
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
        "containers": containers(f"{folder}/containers"),
        "jails": jails(f"{folder}/jails"),
        "storage": storage(f"{folder}/storage"),
    }


class NoRedirect(urllib.request.HTTPRedirectHandler):
    """The token goes to the configured address and nowhere else."""

    def redirect_request(self, *args):
        return None


def main():
    url, token_file, folder = sys.argv[1:]
    request = urllib.request.Request(
        url,
        data=json.dumps(report(folder)).encode(),
        headers={"Authorization": f"Bearer {read(token_file).strip()}", "Content-Type": "application/json"},
    )
    try:
        with urllib.request.build_opener(NoRedirect).open(request, timeout=20):
            pass
    except urllib.error.URLError as error:
        sys.exit(f"Not delivered: {error}")


if __name__ == "__main__":
    main()
