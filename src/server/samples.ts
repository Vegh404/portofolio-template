import { audit } from "./accounts.ts";
import { parseJails, saveJails, type Jail } from "./blocks.ts";
import { db, getSetting, setSetting } from "./db.ts";
import { hashToken, newToken } from "./password.ts";
import { parseStorage, saveStorage, type Storage } from "./storage.ts";
import { ranges, type Range, type Series } from "./stats.ts";

const MIN_GAP = 10_000;
const STALE_AFTER = 3 * 60_000;

export type Container = { name: string; state: string; status: string };
export type Sample = {
  at: number;
  cpu: number | null;
  load: number;
  mem_total: number;
  mem_used: number;
  disk_total: number;
  disk_used: number;
  rx: number | null;
  tx: number | null;
  uptime: number;
};
type Counters = { at: number; cpu_total: number; cpu_idle: number; rx_total: number; tx_total: number };

const fields = ["load", "mem_total", "mem_used", "disk_total", "disk_used", "uptime", "cpu_total", "cpu_idle", "rx_total", "tx_total"] as const;
type Report = Record<(typeof fields)[number], number> & { containers: Container[]; jails: Jail[] | null; storage: Storage | null };

/** The agent runs on another machine: nothing in its report is taken on trust. */
export function parseReport(input: unknown): Report | null {
  if (typeof input !== "object" || input === null) return null;
  const body = input as Record<string, unknown>;
  const report = {} as Report;
  for (const field of fields) {
    const value = body[field];
    if (typeof value !== "number" || !(value >= 0) || value > Number.MAX_SAFE_INTEGER) return null;
    report[field] = field === "load" ? value : Math.round(value);
  }
  if (report.mem_used > report.mem_total || report.disk_used > report.disk_total) return null;
  if (!Array.isArray(body.containers) || body.containers.length > 200) return null;
  report.containers = [];
  for (const item of body.containers) {
    const { name, state, status } = (item ?? {}) as Record<string, unknown>;
    if (typeof name !== "string" || typeof state !== "string" || typeof status !== "string") return null;
    report.containers.push({ name: name.slice(0, 100), state: state.slice(0, 30), status: status.slice(0, 100) });
  }
  const jails = parseJails(body.jails);
  if (jails === undefined) return null;
  report.jails = jails;
  const storage = parseStorage(body.storage);
  if (storage === undefined) return null;
  report.storage = storage;
  return report;
}

/** Counters only ever grow, until the server restarts. */
function growth(now: number, before: number | undefined) {
  return before === undefined || now < before ? null : now - before;
}

export function saveReport(report: Report, at = Date.now()) {
  const last = db().prepare("SELECT at, cpu_total, cpu_idle, rx_total, tx_total FROM samples ORDER BY at DESC LIMIT 1").get() as Counters | undefined;
  if (last && at - last.at < MIN_GAP) return false;

  const seconds = last ? (at - last.at) / 1000 : 0;
  const cpuTime = growth(report.cpu_total, last?.cpu_total);
  const idleTime = growth(report.cpu_idle, last?.cpu_idle);
  const cpu = cpuTime && idleTime !== null ? Math.min(100, Math.max(0, 100 * (1 - idleTime / cpuTime))) : null;
  const rx = growth(report.rx_total, last?.rx_total);
  const tx = growth(report.tx_total, last?.tx_total);

  db().exec("BEGIN IMMEDIATE");
  try {
    db()
      .prepare(
        `INSERT INTO samples (at, cpu, rx, tx, ${fields.join(", ")}) VALUES (?, ?, ?, ?, ${fields.map(() => "?").join(", ")})`,
      )
      .run(at, cpu, rx === null ? null : rx / seconds, tx === null ? null : tx / seconds, ...fields.map((f) => report[f]));
    setSetting("containers", JSON.stringify(report.containers));
    saveJails(report.jails, at);
    saveStorage(report.storage);
    db().exec("COMMIT");
  } catch (error) {
    db().exec("ROLLBACK");
    throw error;
  }
  return true;
}

export function serverStats(range: Range, now = Date.now()) {
  const last = db().prepare("SELECT * FROM samples ORDER BY at DESC LIMIT 1").get() as Sample | undefined;
  const { length, step } = ranges[range];
  const since = now - length;
  const empty = (): Series => Array(length / step).fill(null);
  const series = { cpu: empty(), memory: empty(), rx: empty(), tx: empty() };
  const rows = db()
    .prepare(
      "SELECT CAST((at - ?) / ? AS INTEGER) AS i, avg(cpu) AS cpu, avg(100.0 * mem_used / mem_total) AS memory, avg(rx) AS rx, avg(tx) AS tx FROM samples WHERE at >= ? AND at < ? GROUP BY i",
    )
    .all(since, step, since, now) as ({ i: number } & Record<keyof typeof series, number | null>)[];
  for (const row of rows) for (const key of ["cpu", "memory", "rx", "tx"] as const) series[key][row.i] = row[key];

  const containers = JSON.parse(getSetting("containers") ?? "[]") as Container[];
  return { last, stale: last !== undefined && now - last.at > STALE_AFTER, series, since, step, containers };
}

export const isUnwell = ({ state, status }: Container) => state !== "running" || status.includes("(unhealthy)");

/* The token of the agent. Making a new one cancels the old one. */

export function createAgentToken(username: string, client: string) {
  const token = newToken();
  setSetting("agent_token", hashToken(token));
  audit("Agent token created", username, client);
  return token;
}

export function revokeAgentToken(username: string, client: string) {
  db().prepare("DELETE FROM settings WHERE key = 'agent_token'").run();
  audit("Agent token revoked", username, client);
}

export const hasAgentToken = () => getSetting("agent_token") !== undefined;

/** Compares hashes, so the time it takes reveals nothing useful about the token. */
export const isAgentToken = (token: string) => getSetting("agent_token") === hashToken(token);
