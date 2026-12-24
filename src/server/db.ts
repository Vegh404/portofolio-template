import type { DatabaseSync } from "node:sqlite";
import { openDatabase } from "./schema.ts";

const shared = globalThis as { hwasaltyDb?: DatabaseSync };

/** Opened on first use, so building the site needs no database. */
export function db() {
  return (shared.hwasaltyDb ??= openDatabase(process.env.DATA_DIR || "data"));
}

export function getSetting(key: string) {
  return db().prepare("SELECT value FROM settings WHERE key = ?").get(key)?.value as string | undefined;
}

export function setSetting(key: string, value: string) {
  db().prepare("INSERT INTO settings VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value").run(key, value);
}
