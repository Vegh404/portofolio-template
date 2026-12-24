import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";

// Times are milliseconds since 1970, everywhere.
const schema = `
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY, username TEXT NOT NULL UNIQUE, password TEXT NOT NULL
  ) STRICT;
  CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    expires_at INTEGER NOT NULL
  ) STRICT;
  CREATE TABLE IF NOT EXISTS login_failures (client TEXT NOT NULL, at INTEGER NOT NULL) STRICT;
  CREATE INDEX IF NOT EXISTS login_failures_client ON login_failures (client, at);
  CREATE TABLE IF NOT EXISTS audit (
    id INTEGER PRIMARY KEY, at INTEGER NOT NULL, action TEXT NOT NULL, username TEXT NOT NULL, client TEXT NOT NULL
  ) STRICT;
  CREATE TABLE IF NOT EXISTS checks (
    app TEXT NOT NULL, at INTEGER NOT NULL, ok INTEGER NOT NULL, ms INTEGER NOT NULL, status INTEGER, error TEXT
  ) STRICT;
  CREATE INDEX IF NOT EXISTS checks_app ON checks (app, at);
  CREATE TABLE IF NOT EXISTS incidents (
    id INTEGER PRIMARY KEY, app TEXT NOT NULL, started_at INTEGER NOT NULL, ended_at INTEGER, cause TEXT NOT NULL
  ) STRICT;
  CREATE TABLE IF NOT EXISTS samples (
    at INTEGER PRIMARY KEY, cpu REAL, load REAL NOT NULL,
    mem_total INTEGER NOT NULL, mem_used INTEGER NOT NULL,
    disk_total INTEGER NOT NULL, disk_used INTEGER NOT NULL,
    rx REAL, tx REAL, uptime INTEGER NOT NULL,
    cpu_total INTEGER NOT NULL, cpu_idle INTEGER NOT NULL, rx_total INTEGER NOT NULL, tx_total INTEGER NOT NULL
  ) STRICT;
  CREATE TABLE IF NOT EXISTS blocks (
    id INTEGER PRIMARY KEY, jail TEXT NOT NULL, address TEXT NOT NULL, started_at INTEGER NOT NULL, ended_at INTEGER
  ) STRICT;
  CREATE INDEX IF NOT EXISTS blocks_started ON blocks (started_at);
  CREATE UNIQUE INDEX IF NOT EXISTS blocks_open ON blocks (jail, address) WHERE ended_at IS NULL;
  CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL) STRICT;
`;

export function openDatabase(folder: string) {
  mkdirSync(folder, { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(join(folder, "hwasalty.db"), { timeout: 5000 });
  db.exec("PRAGMA journal_mode = WAL; PRAGMA synchronous = NORMAL; PRAGMA foreign_keys = ON;");
  db.exec(schema);
  return db;
}
