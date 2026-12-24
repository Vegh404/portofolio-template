import type { Metadata } from "next";
import Link from "next/link";
import { formatBytes, formatDuration, formatUptime } from "@/components/admin/format";
import { IncidentTable, Meter, MonitorMark, Panel, StateTag, UptimeStrip } from "@/components/admin/parts";
import { monitors } from "@/content/monitors";
import { isUnwell, serverStats } from "@/server/samples";
import { requireUser } from "@/server/session";
import { appStats, incidents, ranges } from "@/server/stats";

export const metadata: Metadata = { title: "Overview" };

function headline(down: string[], unknown: number) {
  if (down.length === 1) return `${down[0]} is down`;
  if (down.length > 1) return `${down.length} apps are down`;
  if (unknown === monitors.length) return "Waiting for the first check";
  if (unknown > 0) return `No recent check for ${unknown} of ${monitors.length} apps`;
  return `All ${monitors.length} apps are up`;
}

export default async function OverviewPage() {
  await requireUser();
  const now = Date.now();
  const apps = monitors.map((monitor) => ({ monitor, ...appStats(monitor.id, "24h", now) }));
  const down = apps.filter((a) => a.state === "down").map((a) => a.monitor.name);
  const newest = Math.max(...apps.map((a) => a.last?.at ?? 0));
  const { last, stale, containers } = serverStats("24h", now);
  const unwell = containers.filter(isUnwell);

  return (
    <>
      <header className="admin-head" data-alert={down.length > 0}>
        <h1>{headline(down, apps.filter((a) => a.state === "unknown").length)}</h1>
        <p>{newest ? `Last checked ${formatDuration(now - newest)} ago. Every app is checked once a minute.` : "Every app is checked once a minute."}</p>
      </header>

      <Panel title="Apps" more={{ href: "/admin/apps", label: "Response times" }}>
        <table className="app-table">
          <thead>
            <tr>
              <th>App</th>
              <th>Status</th>
              <th className="number">Response</th>
              <th className="number">Uptime, 24 h</th>
              <th className="wide">Last 24 hours</th>
            </tr>
          </thead>
          <tbody>
            {apps.map(({ monitor, state, last: check, cells, uptime }) => (
              <tr key={monitor.id}>
                <th scope="row">
                  <MonitorMark monitor={monitor} />
                  <a href={monitor.url} target="_blank" rel="noreferrer">
                    {monitor.name}
                  </a>
                </th>
                <td>
                  <StateTag state={state} />
                  {state === "down" && <small>{check?.error}</small>}
                </td>
                <td className="number">{state === "up" && check ? `${check.ms.toLocaleString("en")} ms` : "–"}</td>
                <td className="number">{formatUptime(uptime)}</td>
                <td className="wide">
                  <UptimeStrip cells={cells} width={ranges["24h"].cell} uptime={uptime} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>

      <Panel title="Server" more={last && { href: "/admin/server", label: "All measurements" }}>
        {!last ? (
          <div className="empty">
            <p>The server is not connected yet, so there is nothing to show here.</p>
            <Link className="btn" href="/admin/settings">
              Set up the agent
            </Link>
          </div>
        ) : (
          <>
            {stale && (
              <p className="notice">
                <StateTag state="unknown">No news</StateTag> The last report came {formatDuration(now - last.at)} ago. These numbers are old.
              </p>
            )}
            <div className="meters">
              <Meter name="CPU" percent={last.cpu} note={`Load ${last.load.toFixed(2)}`} />
              <Meter name="Memory" percent={(100 * last.mem_used) / last.mem_total} note={`${formatBytes(last.mem_used)} of ${formatBytes(last.mem_total)}`} />
              <Meter name="Disk" percent={(100 * last.disk_used) / last.disk_total} note={`${formatBytes(last.disk_used)} of ${formatBytes(last.disk_total)}`} />
              <div className="meter" data-high={unwell.length > 0}>
                <h3>Containers</h3>
                <p>
                  <strong>
                    {containers.length - unwell.length}/{containers.length}
                  </strong>{" "}
                  running well
                </p>
                <small>{unwell.length ? `Check ${unwell.map((c) => c.name).join(", ")}` : `Server up for ${formatDuration(last.uptime * 1000)}`}</small>
              </div>
            </div>
          </>
        )}
      </Panel>

      <Panel title="Latest incidents">
        <IncidentTable items={incidents(5)} monitors={monitors} now={now} />
      </Panel>
    </>
  );
}
