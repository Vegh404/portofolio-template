import Link from "next/link";
import { Check, CircleHelp, X } from "lucide-react";
import type { ReactNode } from "react";
import { Label, Mark, Slashes } from "@/components/ui";
import type { Monitor } from "@/content/monitors";
import { ranges, type Cell, type Incident, type Range, type State } from "@/server/stats";
import { formatDuration, formatTime, formatUptime } from "./format";

const states = {
  up: { text: "Up", Icon: Check },
  down: { text: "Down", Icon: X },
  unknown: { text: "Unknown", Icon: CircleHelp },
};

export function StateTag({ state, children }: { state: State; children?: ReactNode }) {
  const { text, Icon } = states[state];
  return (
    <span className="state" data-state={state}>
      <Icon aria-hidden="true" strokeWidth={3} />
      {children ?? text}
    </span>
  );
}

export function MonitorMark({ monitor }: { monitor: Monitor }) {
  if (monitor.project) return <Mark project={monitor.project} />;
  return (
    <span className="mark">
      <Slashes />
    </span>
  );
}

export function Panel({ title, children, more }: { title: string; children: ReactNode; more?: { href: string; label: string } }) {
  return (
    <section className="box">
      <header>
        <Label as="h2">{title}</Label>
        {more && <Link href={more.href}>{more.label}</Link>}
      </header>
      {children}
    </section>
  );
}

/** Full ink: every check passed. Red: at least one failed. Outline: nothing was measured. */
export function UptimeStrip({ cells, width, uptime }: { cells: Cell[]; width: number; uptime: number | null }) {
  const describe = ({ from, total, failed }: Cell) =>
    `${formatTime(from)}, ${formatDuration(width)}: ${total === 0 ? "no data" : failed === 0 ? `all ${total} checks passed` : `${failed} of ${total} checks failed`}`;
  return (
    <ul className="strip-cells" aria-label={`Uptime ${formatUptime(uptime)}`}>
      {cells.map((cell) => (
        <li key={cell.from} data-cell={cell.total === 0 ? "none" : cell.failed ? "failed" : "ok"} title={describe(cell)}>
          <span className="sr-only">{describe(cell)}</span>
        </li>
      ))}
    </ul>
  );
}

export function RangePicker({ range }: { range: Range }) {
  return (
    <nav className="ranges" aria-label="Period">
      {(Object.keys(ranges) as Range[]).map((key) => (
        <Link key={key} href={`?range=${key}`} scroll={false} replace aria-current={key === range ? "true" : undefined}>
          {ranges[key].label}
        </Link>
      ))}
    </nav>
  );
}

/** From this share on, a full disk or full memory needs attention. */
const HIGH = 90;

export function Meter({ name, percent, note }: { name: string; percent: number | null; note: string }) {
  const high = percent !== null && percent >= HIGH;
  return (
    <div className="meter" data-high={high}>
      <h3>{name}</h3>
      <p>
        <strong>{percent === null ? "–" : `${Math.round(percent)}%`}</strong>
        {high && " High"}
      </p>
      <div className="track">
        <div style={{ width: `${percent ?? 0}%` }} />
      </div>
      <small>{note}</small>
    </div>
  );
}

export function IncidentTable({ items, monitors, now }: { items: Incident[]; monitors: Monitor[]; now: number }) {
  if (items.length === 0) return <p className="empty">No incidents recorded.</p>;
  return (
    <div className="scroll">
      <table>
        <thead>
          <tr>
            <th>App</th>
            <th>Started</th>
            <th>Lasted</th>
            <th>Cause</th>
          </tr>
        </thead>
        <tbody>
          {items.map((i) => (
            <tr key={i.id}>
              <th scope="row">{monitors.find((m) => m.id === i.app)?.name ?? i.app}</th>
              <td>{formatTime(i.started_at)}</td>
              <td>{i.ended_at ? formatDuration(i.ended_at - i.started_at) : <StateTag state="down">{`Ongoing, ${formatDuration(now - i.started_at)}`}</StateTag>}</td>
              <td>{i.cause}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
