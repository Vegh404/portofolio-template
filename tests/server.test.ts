import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";

const folder = mkdtempSync(join(tmpdir(), "hwasalty-"));
process.env.DATA_DIR = folder;

const { db } = await import("../src/server/db.ts");
const { changePassword, clientKey, endSession, login, sessionUser } = await import("../src/server/accounts.ts");
const { hashPassword } = await import("../src/server/password.ts");
const { prune, record } = await import("../src/server/checks.ts");
const { blockStats } = await import("../src/server/blocks.ts");
const { parseStorage, sortStorage } = await import("../src/server/storage.ts");
const { appStats, incidents } = await import("../src/server/stats.ts");
const { createAgentToken, isAgentToken, parseReport, revokeAgentToken, saveReport, serverStats } = await import("../src/server/samples.ts");

after(() => {
  db().close();
  rmSync(folder, { recursive: true, force: true });
});

const MINUTE = 60_000;
const good = { ok: true, ms: 100, status: 200, error: null };
const bad = { ok: false, ms: 50, status: 502, error: "HTTP 502" };

test("signing in, changing the password and signing out", async () => {
  db().prepare("INSERT INTO users (username, password) VALUES (?, ?)").run("yono", await hashPassword("first password"));
  assert.deepEqual(await login("nobody", "first password", "1.1.1.1"), { error: "wrong" });
  assert.deepEqual(await login("yono", "", "1.1.1.1"), { error: "wrong" });

  const { token } = await login("yono", "first password", "1.1.1.1");
  assert.ok(token);
  const user = sessionUser(token);
  assert.equal(user?.username, "yono");
  assert.equal(sessionUser("made up"), undefined);

  assert.deepEqual(await changePassword(user, "first password", "short", "1.1.1.1"), { error: "length" });
  assert.deepEqual(await changePassword(user, "not it", "second password", "1.1.1.1"), { error: "wrong" });
  const changed = await changePassword(user, "first password", "second password", "1.1.1.1");
  assert.ok(changed.token);
  assert.equal(sessionUser(token), undefined, "other sessions end");
  assert.ok(sessionUser(changed.token));
  assert.deepEqual(await login("yono", "first password", "1.1.1.1"), { error: "wrong" });

  endSession(changed.token);
  assert.equal(sessionUser(changed.token), undefined);
});

test("five wrong passwords block that visitor only, also when sent at once", async () => {
  const results = await Promise.all(Array.from({ length: 8 }, () => login("yono", "wrong", "2.2.2.2")));
  assert.equal(results.filter((r) => r.error === "wrong").length, 5);
  assert.deepEqual(await login("yono", "second password", "2.2.2.2"), { error: "limited" });
  assert.ok((await login("yono", "second password", "3.3.3.3")).token);
});

test("an expired session no longer counts", async () => {
  const { token } = await login("yono", "second password", "3.3.3.3");
  assert.ok(token);
  db().prepare("UPDATE sessions SET expires_at = ?").run(Date.now() - 1);
  assert.equal(sessionUser(token), undefined);
});

test("IPv6 addresses are grouped by network", () => {
  assert.equal(clientKey("103.1.2.3"), "103.1.2.3");
  assert.equal(clientKey("2001:db8:1:2:a:b:c:d"), "2001:db8:1:2::/64");
  assert.equal(clientKey("2001:db8:1:2::9"), "2001:db8:1:2::/64");
  assert.equal(clientKey("2001:db8::1"), "2001:db8:0:0::/64");
  assert.equal(clientKey("::1"), "0:0:0:0::/64");
});

test("one failure is not an incident, two are, and a success ends it", () => {
  const start = Date.now() - 10 * MINUTE;
  const results = [good, bad, good, bad, bad, bad, good];
  results.forEach((result, i) => record("app", start + i * MINUTE, result));
  const all = incidents(10);
  assert.equal(all.length, 1);
  assert.equal(all[0].started_at, start + 3 * MINUTE);
  assert.equal(all[0].ended_at, start + 6 * MINUTE);
  assert.equal(all[0].cause, "HTTP 502");

  const now = start + 6 * MINUTE + 1;
  const stats = appStats("app", "24h", now);
  assert.equal(stats.state, "up");
  assert.equal(stats.total, 7);
  assert.equal(stats.uptime, 3 / 7);
  assert.equal(stats.cells.length, 24);
  assert.deepEqual([stats.cells[23].total, stats.cells[23].failed], [7, 4]);
  assert.equal(stats.latency.at(-1), 100);
  assert.equal(appStats("app", "24h", now + 10 * MINUTE).state, "unknown", "old results say nothing about now");
  assert.equal(appStats("never checked", "7d").uptime, null);
});

const report = {
  load: 0.4, mem_total: 4000, mem_used: 1000, disk_total: 30000, disk_used: 15000, uptime: 500,
  cpu_total: 1000, cpu_idle: 900, rx_total: 5000, tx_total: 1000,
  containers: [{ name: "web", state: "running", status: "Up 2 days (healthy)" }],
};

test("reports from the agent are checked", () => {
  assert.ok(parseReport(report));
  assert.equal(parseReport(null), null);
  assert.equal(parseReport({ ...report, load: "1" }), null);
  assert.equal(parseReport({ ...report, uptime: -1 }), null);
  assert.equal(parseReport({ ...report, mem_used: 5000 }), null);
  assert.equal(parseReport({ ...report, containers: [{ name: 1 }] }), null);
  assert.equal(parseReport({ ...report, containers: [null] }), null);
});

test("rates come from counters, and a restarted server starts over", () => {
  const now = Date.now();
  const save = (change: object, at: number) => saveReport(parseReport({ ...report, ...change })!, at);
  assert.equal(save({}, now - 3 * MINUTE), true);
  assert.equal(serverStats("24h", now).last?.cpu, null);
  assert.equal(save({}, now - 3 * MINUTE + 1000), false, "too soon");

  save({ cpu_total: 2000, cpu_idle: 1650, rx_total: 65000, tx_total: 7000 }, now - 2 * MINUTE);
  const { last } = serverStats("24h", now);
  assert.equal(last?.cpu, 25);
  assert.equal(last?.rx, 1000);
  assert.equal(last?.tx, 100);

  save({ cpu_total: 10, cpu_idle: 5, rx_total: 1, tx_total: 1 }, now - MINUTE);
  const restarted = serverStats("24h", now);
  assert.equal(restarted.last?.cpu, null);
  assert.equal(restarted.last?.rx, null);
  assert.equal(restarted.stale, false);
  assert.equal(serverStats("24h", now + 10 * MINUTE).stale, true);
});

test("blocked addresses become a log", () => {
  const start = Date.now() + 60 * MINUTE;
  const jail = (addresses: string[], now = addresses.length) => ({ name: "sshd", failed: 90, blocked: 7, now, addresses });
  const save = (jails: unknown, at: number) => {
    const parsed = parseReport({ ...report, jails });
    assert.ok(parsed && saveReport(parsed, at));
  };
  save([jail(["192.0.2.1", "2001:db8::5"])], start);
  save([jail(["192.0.2.1"])], start + MINUTE);
  save([jail(["192.0.2.1", "2001:db8::5"])], start + 2 * MINUTE);

  const { log, jails } = blockStats();
  assert.deepEqual([jails?.[0].now, jails?.[0].failed], [2, 90]);
  assert.deepEqual(log.map((b) => [b.address, b.started_at - start, b.ended_at && b.ended_at - start, b.times]), [
    ["2001:db8::5", 2 * MINUTE, null, 2],
    ["2001:db8::5", 0, MINUTE, 2],
    ["192.0.2.1", 0, null, 1],
  ]);

  save([jail(["192.0.2.1"], 2)], start + 3 * MINUTE);
  assert.equal(blockStats().log[0].ended_at, null, "a list that was cut off ends nothing");
  save(null, start + 4 * MINUTE);
  assert.equal(blockStats().jails, null);
  assert.equal(blockStats().log[0].ended_at, null, "no report from fail2ban ends nothing");
  save([], start + 5 * MINUTE);
  assert.ok(blockStats().log.every((b) => b.ended_at));

  assert.equal(parseReport(report)?.jails, null, "older agents do not send this");
  assert.equal(parseReport({ ...report, jails: [jail(["<script>"])] }), null);
  assert.equal(parseReport({ ...report, jails: "none" }), null);
});

const MB = 1_000_000;
const image = (tag: string, created: number, used = false, repository = "ghcr.io/me/app") => ({ repository, tag, created, size: 90 * MB, own: 40 * MB, used });
const storage = {
  at: 1,
  images: [
    image("api-1111111", 1), image("api-2222222", 2), image("api-3333333", 3), image("api-4444444", 4, true),
    image("web-1111111", 1), image("web-4444444", 4, true),
    image("latest", 1, false, "stranger"), image("<none>", 1, false, "<none>"),
  ],
  volumes: [{ name: "app_data", size: 5 * MB, used: true }, { name: "lost", size: MB, used: false }],
  build_cache: 0,
  docker: 500 * MB,
  folders: [
    { path: "/var/cache/apt/archives", size: 400 * MB }, { path: "/var/log/journal", size: 180 * MB },
    { path: "/var/log", size: 290 * MB }, { path: "/opt/backups", size: 10 * MB },
  ],
};

test("storage is sorted by what can be deleted", () => {
  const { safe, check, keep } = sortStorage(parseStorage(storage)!, 2000 * MB);
  const names = (items: { name: string }[]) => items.map((i) => i.name).sort();
  assert.deepEqual(safe.map((i) => i.command).sort(), [
    "apt-get clean", "docker image rm ghcr.io/me/app:api-1111111", "docker image rm ghcr.io/me/app:api-2222222",
  ]);
  assert.deepEqual(names(check), [
    "Everything else", "Image without a name", "Other logs in /var/log", "System journal",
    "ghcr.io/me/app:api-3333333", "ghcr.io/me/app:web-1111111", "stranger:latest",
  ]);
  assert.deepEqual(names(keep), ["/opt/backups", "app_data", "ghcr.io/me/app:api-4444444", "ghcr.io/me/app:web-4444444", "lost"]);
  assert.equal(check.find((i) => i.name === "Everything else")?.size, 800 * MB);
  assert.equal(check.find((i) => i.name.startsWith("Other logs"))?.size, 110 * MB);
  assert.ok([...check, ...keep].every((i) => !i.command));
});

test("a name from the agent cannot smuggle in a command", () => {
  for (const repository of ["app;reboot", "app$(reboot)", "app`reboot`", "app reboot", "-f", "app\nreboot", "app&&reboot", "app|sh"]) {
    const images = [1, 2, 3].map((n) => image(`v${"1234567".replace("7", String(n))}`, n, n === 3, repository));
    assert.deepEqual(sortStorage({ ...storage, images, folders: [] }, 0).safe, [], repository);
  }
});

test("storage reports are checked", () => {
  assert.equal(parseReport(report)?.storage, null, "older agents do not send this");
  assert.ok(parseReport({ ...report, storage }));
  assert.equal(parseReport({ ...report, storage: "big" }), null);
  assert.equal(parseReport({ ...report, storage: { ...storage, docker: -1 } }), null);
  assert.equal(parseReport({ ...report, storage: { ...storage, images: [{ tag: "x" }] } }), null);
  assert.equal(parseReport({ ...report, storage: { ...storage, volumes: [null] } }), null);
});

test("a new agent token replaces the old one, and it can be revoked", () => {
  const first = createAgentToken("yono", "local");
  const second = createAgentToken("yono", "local");
  assert.equal(isAgentToken(first), false);
  assert.equal(isAgentToken(second), true);
  revokeAgentToken("yono", "local");
  assert.equal(isAgentToken(second), false);
});

test("old measurements are removed", () => {
  record("old", Date.now() - 31 * 24 * 60 * MINUTE, good);
  prune();
  assert.equal(appStats("old", "30d").last, undefined);
});
