import { STALE_AFTER } from "./checks.ts";
import { db } from "./db.ts";

const HOUR = 60 * 60_000;

/** `step` is the width of a chart point, `cell` that of a block in the uptime strip. */
export const ranges = {
  "24h": { label: "24 hours", length: 24 * HOUR, step: HOUR / 12, cell: HOUR },
  "7d": { label: "7 days", length: 7 * 24 * HOUR, step: HOUR, cell: 6 * HOUR },
  "30d": { label: "30 days", length: 30 * 24 * HOUR, step: 4 * HOUR, cell: 24 * HOUR },
};
export type Range = keyof typeof ranges;
export const isRange = (value: unknown): value is Range => typeof value === "string" && Object.hasOwn(ranges, value);

export type State = "up" | "down" | "unknown";
export type Cell = { from: number; total: number; failed: number };
export type Series = (number | null)[];

export function appStats(app: string, range: Range, now = Date.now()) {
  const { length, step, cell } = ranges[range];
  const since = now - length;
  const last = db().prepare("SELECT at, ok, ms, error FROM checks WHERE app = ? ORDER BY at DESC LIMIT 1").get(app) as
    | { at: number; ok: number; ms: number; error: string | null }
    | undefined;
  const fresh = last !== undefined && now - last.at < STALE_AFTER;
  const state: State = !fresh ? "unknown" : last.ok ? "up" : "down";

  const cells: Cell[] = Array.from({ length: length / cell }, (_, i) => ({ from: since + i * cell, total: 0, failed: 0 }));
  const counts = db()
    .prepare("SELECT CAST((at - ?) / ? AS INTEGER) AS i, count(*) AS total, sum(1 - ok) AS failed FROM checks WHERE app = ? AND at >= ? AND at < ? GROUP BY i")
    .all(since, cell, app, since, now) as { i: number; total: number; failed: number }[];
  for (const { i, total, failed } of counts) if (cells[i]) Object.assign(cells[i], { total, failed });
  const total = counts.reduce((sum, c) => sum + c.total, 0);
  const failed = counts.reduce((sum, c) => sum + c.failed, 0);

  const latency: Series = Array(length / step).fill(null);
  const averages = db()
    .prepare("SELECT CAST((at - ?) / ? AS INTEGER) AS i, avg(ms) AS ms FROM checks WHERE app = ? AND ok = 1 AND at >= ? AND at < ? GROUP BY i")
    .all(since, step, app, since, now) as { i: number; ms: number }[];
  for (const { i, ms } of averages) latency[i] = Math.round(ms);

  return { state, last, cells, latency, since, step, total, uptime: total ? (total - failed) / total : null };
}

export type Incident = { id: number; app: string; started_at: number; ended_at: number | null; cause: string };

export function incidents(limit: number) {
  return db().prepare("SELECT * FROM incidents ORDER BY ended_at IS NULL DESC, started_at DESC LIMIT ?").all(limit) as Incident[];
}
