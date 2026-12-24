import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";

const cost = { N: 2 ** 15, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };
let queue: Promise<unknown> = Promise.resolve();

/** One at a time: every calculation takes 32 MB, and a flood of logins must not use up the memory. */
function derive(password: string, salt: Buffer) {
  const result = queue.then(
    () =>
      new Promise<Buffer>((resolve, reject) =>
        scrypt(password.normalize("NFKC"), salt, 32, cost, (error, key) => (error ? reject(error) : resolve(key))),
      ),
  );
  queue = result.catch(() => {});
  return result;
}

export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  return `${salt.toString("base64url")}.${(await derive(password, salt)).toString("base64url")}`;
}

/** Without a stored hash it does the same work, so response times do not reveal which usernames exist. */
export async function verifyPassword(password: string, stored: string | undefined) {
  const [salt, hash] = (stored ?? `${"A".repeat(22)}.${"A".repeat(43)}`).split(".");
  const matches = timingSafeEqual(await derive(password, Buffer.from(salt, "base64url")), Buffer.from(hash, "base64url"));
  return matches && stored !== undefined;
}

export const newToken = () => randomBytes(32).toString("base64url");

/** Tokens are random, so a fast hash is enough. Only hashes are stored. */
export const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");
