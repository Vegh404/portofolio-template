import type { Metadata } from "next";
import Link from "next/link";
import { BlockedPanel } from "@/components/admin/blocked";
import { formatBytes, formatDuration } from "@/components/admin/format";
import { LineChart } from "@/components/admin/line-chart";
import { Meter, Panel, RangePicker, StateTag } from "@/components/admin/parts";
import { isUnwell, serverStats } from "@/server/samples";
import { requireUser } from "@/server/session";
import { isRange } from "@/server/stats";

export const metadata: Metadata = { title: "Server" };

export default async function ServerPage({ searchParams }: { searchParams: Promise<{ range?: string }> }) {
  await requireUser();
  const { range: wanted } = await searchParams;
  const range = isRange(wanted) ? wanted : "24h";
  const now = Date.now();
  const { last, stale, series, since, step, containers } = serverStats(range, now);

  if (!last) {
    return (
      <>
        <header className="admin-head">
          <h1>Server</h1>
        </header>
        <div className="box empty">
          <h2>Not connected yet</h2>
          <p>A small agent on the server sends its measurements here. Create a token for it to get started.</p>
          <Link className="btn btn-red" href="/admin/settings">
            Set up the agent
          </Link>
        </div>
      </>
    );
  }

  const chart = { since, step };
  const sorted = containers.toSorted((a, b) => Number(isUnwell(b)) - Number(isUnwell(a)) || a.name.localeCompare(b.name));
  return (
    <>
      <header className="admin-head" data-alert={stale}>
        <h1>{stale ? "The server has gone quiet" : "Server"}</h1>
        <p>
          {stale
            ? `The last report came ${formatDuration(now - last.at)} ago, so these numbers are old.`
            : `Up for ${formatDuration(last.uptime * 1000)}. Last report ${formatDuration(now - last.at)} ago.`}
        </p>
        <RangePicker range={range} />
      </header>

      <section className="box">
        <div className="meters">
          <Meter name="CPU" percent={last.cpu} note={`Load ${last.load.toFixed(2)}`} />
          <Meter name="Memory" percent={(100 * last.mem_used) / last.mem_total} note={`${formatBytes(last.mem_used)} of ${formatBytes(last.mem_total)}`} />
          <Meter name="Disk" percent={(100 * last.disk_used) / last.disk_total} note={`${formatBytes(last.disk_used)} of ${formatBytes(last.disk_total)}`} />
        </div>
      </section>

      <div className="app-cards">
        <section className="box">
          <LineChart title="CPU" lines={[{ name: "CPU", values: series.cpu }]} unit="percent" max={100} {...chart} />
        </section>
        <section className="box">
          <LineChart title="Memory" lines={[{ name: "Memory", values: series.memory }]} unit="percent" max={100} {...chart} />
        </section>
        <section className="box span">
          <LineChart
            title="Network"
            lines={[
              { name: "Received", values: series.rx },
              { name: "Sent", values: series.tx, second: true },
            ]}
            unit="rate"
            {...chart}
          />
        </section>
      </div>

      <Panel title="Containers">
        {sorted.length === 0 ? (
          <p className="empty">The last report listed no containers.</p>
        ) : (
          <div className="scroll">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>State</th>
                  <th>Details</th>
                </tr>
              </thead>
              <tbody>
                {sorted.map((c) => (
                  <tr key={c.name}>
                    <th scope="row">{c.name}</th>
                    <td>
                      <StateTag state={stale ? "unknown" : isUnwell(c) ? "down" : "up"}>
                        {c.state === "running" && isUnwell(c) ? "unhealthy" : c.state}
                      </StateTag>
                    </td>
                    <td>{c.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <BlockedPanel now={now} />
    </>
  );
}
