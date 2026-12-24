import { db } from "./db.ts";

export type Target = { id: string; url: string };
export type Result = { ok: boolean; ms: number; status: number | null; error: string | null };

export const CHECK_EVERY = 60_000;
/** Older than this, the last result says nothing about now. */
export const STALE_AFTER = 3 * CHECK_EVERY;
const TIMEOUT = 10_000;
const DAY = 24 * 60 * 60_000;

const reasons: Record<string, string> = {
  ENOTFOUND: "Domain not found",
  EAI_AGAIN: "Domain lookup failed",
  ECONNREFUSED: "Connection refused",
  ECONNRESET: "Connection was cut off",
  CERT_HAS_EXPIRED: "Certificate has expired",
  ERR_TLS_CERT_ALTNAME_INVALID: "Certificate is for another domain",
};

export async function probe(url: string): Promise<Result> {
  const started = performance.now();
  const ms = () => Math.round(performance.now() - started);
  try {
    const response = await fetch(url, {
      cache: "no-store",
      headers: { "User-Agent": "uptime-check" },
      signal: AbortSignal.timeout(TIMEOUT),
    });
    const result = { ok: response.ok, ms: ms(), status: response.status, error: response.ok ? null : `HTTP ${response.status}` };
    await response.body?.cancel();
    return result;
  } catch (error) {
    const { name, cause } = error as Error & { cause?: { code?: string } };
    const reason = name === "TimeoutError" ? "No answer within 10 seconds" : (reasons[cause?.code ?? ""] ?? "Could not connect");
    return { ok: false, ms: ms(), status: null, error: reason };
  }
}

/** Stores a result. Two failures in a row open an incident, the next success closes it. */
export function record(app: string, at: number, result: Result) {
  const previous = db().prepare("SELECT at, ok FROM checks WHERE app = ? ORDER BY at DESC LIMIT 1").get(app) as
    | { at: number; ok: number }
    | undefined;
  db().prepare("INSERT INTO checks (app, at, ok, ms, status, error) VALUES (?, ?, ?, ?, ?, ?)").run(app, at, Number(result.ok), result.ms, result.status, result.error);

  const open = db().prepare("SELECT id FROM incidents WHERE app = ? AND ended_at IS NULL").get(app);
  if (result.ok) {
    if (open) db().prepare("UPDATE incidents SET ended_at = ? WHERE id = ?").run(at, open.id);
  } else if (!open && previous?.ok === 0 && at - previous.at <= STALE_AFTER) {
    db().prepare("INSERT INTO incidents (app, started_at, cause) VALUES (?, ?, ?)").run(app, previous.at, result.error);
  }
}

/** Keeps the database small: measurements for 30 days, logs for 90. */
export function prune(now = Date.now()) {
  db().prepare("DELETE FROM checks WHERE at < ?").run(now - 30 * DAY);
  db().prepare("DELETE FROM samples WHERE at < ?").run(now - 30 * DAY);
  db().prepare("DELETE FROM audit WHERE at < ?").run(now - 90 * DAY);
  db().prepare("DELETE FROM blocks WHERE ended_at < ?").run(now - 90 * DAY);
  db().prepare("DELETE FROM login_failures WHERE at < ?").run(now - DAY);
  db().prepare("DELETE FROM sessions WHERE expires_at < ?").run(now);
}

const shared = globalThis as { hwasaltyTimer?: NodeJS.Timeout };

export function startChecks(targets: Target[]) {
  let pruned = 0;
  async function round() {
    const at = Date.now();
    try {
      await Promise.all(targets.map(async ({ id, url }) => record(id, at, await probe(url))));
      if (at - pruned > DAY / 24) {
        prune(at);
        pruned = at;
      }
    } catch (error) {
      // The public pages must keep working when the data folder does not.
      console.error("Uptime checks failed:", error);
    }
  }
  clearInterval(shared.hwasaltyTimer);
  shared.hwasaltyTimer = setInterval(round, CHECK_EVERY);
  void round();
}
