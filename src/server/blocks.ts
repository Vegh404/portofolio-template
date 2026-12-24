import { db, getSetting, setSetting } from "./db.ts";

/** One service watched by fail2ban. `now` can be higher than the number of addresses if the list was cut off. */
export type Jail = { name: string; failed: number; blocked: number; now: number; addresses: string[] };
export type Block = { id: number; jail: string; address: string; started_at: number; ended_at: number | null; times: number };

const isCount = (value: unknown): value is number => typeof value === "number" && Number.isSafeInteger(value) && value >= 0;

/** Undefined: something is wrong with it. Null: the server has no fail2ban, or an older agent. */
export function parseJails(input: unknown): Jail[] | null | undefined {
  if (input === undefined || input === null) return null;
  if (!Array.isArray(input) || input.length > 50) return undefined;
  const jails: Jail[] = [];
  for (const item of input) {
    const { name, failed, blocked, now, addresses } = (item ?? {}) as Record<string, unknown>;
    if (typeof name !== "string" || !isCount(failed) || !isCount(blocked) || !isCount(now)) return undefined;
    if (!Array.isArray(addresses) || addresses.length > 1000) return undefined;
    if (!addresses.every((a) => typeof a === "string" && /^[0-9a-f:.]{2,45}(\/\d{1,3})?$/i.test(a))) return undefined;
    jails.push({ name: name.slice(0, 60), failed, blocked, now, addresses });
  }
  return jails;
}

/** Fail2ban only tells who is blocked right now. Comparing every report with the last one turns that into a log. */
export function saveJails(jails: Jail[] | null, at: number) {
  setSetting("jails", JSON.stringify(jails));
  if (!jails) return;
  const add = db().prepare("INSERT INTO blocks (jail, address, started_at) VALUES (?, ?, ?) ON CONFLICT DO NOTHING");
  const end = db().prepare("UPDATE blocks SET ended_at = ? WHERE id = ?");
  const open = db().prepare("SELECT id, jail, address FROM blocks WHERE ended_at IS NULL").all() as Pick<Block, "id" | "jail" | "address">[];
  const current = new Map(jails.map((jail) => [jail.name, jail]));
  for (const block of open) {
    const jail = current.get(block.jail);
    // An address missing from a list that was cut off may still be blocked.
    const complete = !jail || jail.addresses.length >= jail.now;
    if (complete && !jail?.addresses.includes(block.address)) end.run(at, block.id);
  }
  for (const { name, addresses } of jails) for (const address of addresses) add.run(name, address, at);
}

export function blockStats(limit = 100) {
  const jails = JSON.parse(getSetting("jails") ?? "null") as Jail[] | null;
  const log = db()
    .prepare(
      `SELECT *, (SELECT count(*) FROM blocks AS same WHERE same.address = blocks.address AND same.jail = blocks.jail) AS times
       FROM blocks ORDER BY started_at DESC, id DESC LIMIT ?`,
    )
    .all(limit) as Block[];
  return { jails, log };
}
