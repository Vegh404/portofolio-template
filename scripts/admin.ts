// Creates the admin account, or gives it a new password and signs out every device.
//   npm run admin -- <username>
import { randomBytes } from "node:crypto";
import { hashPassword } from "../src/server/password.ts";
import { openDatabase } from "../src/server/schema.ts";

const username = process.argv[2];
if (!username || !/^[a-z0-9_.-]{2,40}$/i.test(username)) {
  console.error("Usage: npm run admin -- <username>   (2 to 40 letters, digits, dots, dashes or underscores)");
  process.exit(2);
}

const password = randomBytes(15).toString("base64url");
const hash = await hashPassword(password);
const db = openDatabase(process.env.DATA_DIR || "data");
db.prepare("INSERT INTO users (username, password) VALUES (?, ?) ON CONFLICT (username) DO UPDATE SET password = excluded.password").run(username, hash);
db.prepare("DELETE FROM sessions WHERE user_id = (SELECT id FROM users WHERE username = ?)").run(username);
db.close();
console.log(`Username: ${username}\nPassword: ${password}\n\nSign in at /admin and change the password under Settings.`);
