import { isIPv6 } from "node:net";
import { db } from "./db.ts";
import { hashPassword, hashToken, newToken, verifyPassword } from "./password.ts";

const MINUTE = 60_000;
export const SESSION_MS = 7 * 24 * 60 * MINUTE;
export const MIN_PASSWORD = 12;
const MAX_PASSWORD = 200;
const MAX_FAILURES = 5;
const FAILURE_WINDOW = 15 * MINUTE;

export type User = { id: number; username: string };

/** One home connection owns a whole /64 of IPv6 addresses, so those count as one visitor. */
export function clientKey(address: string) {
  if (!isIPv6(address) || address.includes(".")) return address;
  const [head, tail] = address.split("::");
  const start = head ? head.split(":") : [];
  const end = tail ? tail.split(":") : [];
  const groups = tail === undefined ? start : [...start, ...Array(8 - start.length - end.length).fill("0"), ...end];
  return `${groups.slice(0, 4).map((g) => g.replace(/^0+(?=.)/, "")).join(":")}::/64`;
}

export function audit(action: string, username: string, client: string) {
  db().prepare("INSERT INTO audit (at, action, username, client) VALUES (?, ?, ?, ?)").run(Date.now(), action, username.slice(0, 60), client);
}

/** Checks a password. The attempt is counted before the slow part, so parallel requests cannot slip past the limit. */
async function checkPassword(username: string, password: string, client: string) {
  const key = clientKey(client);
  const now = Date.now();
  const { failures } = db()
    .prepare("SELECT count(*) AS failures FROM login_failures WHERE client = ? AND at > ?")
    .get(key, now - FAILURE_WINDOW) as { failures: number };
  if (failures >= MAX_FAILURES) return "limited";
  db().prepare("INSERT INTO login_failures VALUES (?, ?)").run(key, now);

  const user = db().prepare("SELECT id, username, password FROM users WHERE username = ?").get(username) as
    | (User & { password: string })
    | undefined;
  if (password.length > MAX_PASSWORD || !(await verifyPassword(password, user?.password)) || !user) return "wrong";
  db().prepare("DELETE FROM login_failures WHERE client = ?").run(key);
  return user;
}

function startSession(userId: number) {
  const token = newToken();
  db().prepare("INSERT INTO sessions VALUES (?, ?, ?)").run(hashToken(token), userId, Date.now() + SESSION_MS);
  return token;
}

export async function login(username: string, password: string, client: string) {
  const result = await checkPassword(username, password, client);
  if (typeof result === "string") {
    audit(result === "limited" ? "Sign-in blocked" : "Sign-in failed", username, client);
    return { error: result } as const;
  }
  audit("Signed in", result.username, client);
  return { token: startSession(result.id) };
}

export function sessionUser(token: string) {
  return db()
    .prepare("SELECT id, username FROM sessions JOIN users ON id = user_id WHERE token_hash = ? AND expires_at > ?")
    .get(hashToken(token), Date.now()) as User | undefined;
}

export function endSession(token: string) {
  db().prepare("DELETE FROM sessions WHERE token_hash = ?").run(hashToken(token));
}

/** Signs out every device and returns a new session for this one. */
export async function changePassword(user: User, current: string, next: string, client: string) {
  if (next.length < MIN_PASSWORD || next.length > MAX_PASSWORD) return { error: "length" } as const;
  const result = await checkPassword(user.username, current, client);
  if (typeof result === "string") return { error: result } as const;
  db().prepare("UPDATE users SET password = ? WHERE id = ?").run(await hashPassword(next), user.id);
  db().prepare("DELETE FROM sessions WHERE user_id = ?").run(user.id);
  audit("Password changed", user.username, client);
  return { token: startSession(user.id) };
}

export function recentActivity() {
  return db().prepare("SELECT id, at, action, username, client FROM audit ORDER BY id DESC LIMIT 100").all() as {
    id: number;
    at: number;
    action: string;
    username: string;
    client: string;
  }[];
}
