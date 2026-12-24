import type { Metadata } from "next";
import { ExternalLink } from "lucide-react";
import { formatDuration, formatUptime } from "@/components/admin/format";
import { LineChart } from "@/components/admin/line-chart";
import { IncidentTable, MonitorMark, Panel, RangePicker, StateTag, UptimeStrip } from "@/components/admin/parts";
import { monitors } from "@/content/monitors";
import { requireUser } from "@/server/session";
import { appStats, incidents, isRange, ranges } from "@/server/stats";

export const metadata: Metadata = { title: "Apps" };

export default async function AppsPage({ searchParams }: { searchParams: Promise<{ range?: string }> }) {
  await requireUser();
  const { range: wanted } = await searchParams;
  const range = isRange(wanted) ? wanted : "24h";
  const now = Date.now();
  return (
    <>
      <header className="admin-head">
        <h1>Apps</h1>
        <RangePicker range={range} />
      </header>
      <div className="app-cards">
        {monitors.map((monitor) => {
          const { state, last, cells, latency, since, step, total, uptime } = appStats(monitor.id, range, now);
          return (
            <section className="box" key={monitor.id}>
              <header className="app-head">
                <MonitorMark monitor={monitor} />
                <div>
                  <h2>{monitor.name}</h2>
                  <a href={monitor.url} target="_blank" rel="noreferrer">
                    {new URL(monitor.url).host} <ExternalLink aria-hidden="true" />
                  </a>
                </div>
                <StateTag state={state} />
              </header>
              <p className="uptime">
                <strong>{formatUptime(uptime)}</strong> of {total.toLocaleString("en")} checks passed
              </p>
              <UptimeStrip cells={cells} width={ranges[range].cell} uptime={uptime} />
              <LineChart title="Response time" lines={[{ name: "Average", values: latency }]} since={since} step={step} unit="ms" />
              <p className="card-foot">
                {last ? `Last checked ${formatDuration(now - last.at)} ago${last.error ? `: ${last.error}` : ""}` : "Not checked yet"}
              </p>
            </section>
          );
        })}
      </div>
      <Panel title="Incidents">
        <IncidentTable items={incidents(50)} monitors={monitors} now={now} />
      </Panel>
    </>
  );
}
