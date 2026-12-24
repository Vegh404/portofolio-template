import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { SESSION_MS, sessionUser } from "./accounts";

const COOKIE = "session";

export const currentToken = async () => (await cookies()).get(COOKIE)?.value;

export const currentUser = cache(async () => {
  const token = await currentToken();
  return token ? sessionUser(token) : undefined;
});

/** Every admin page and action calls this itself: a layout alone does not protect the pages inside it. */
export async function requireUser() {
  return (await currentUser()) ?? redirect("/admin/login");
}

export async function setSession(token: string) {
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MS / 1000,
  });
}

export const clearSession = async () => (await cookies()).delete(COOKIE);

/** The last address is the one our own Nginx added. Anything before it can be made up by the visitor. */
export async function clientAddress() {
  return (await headers()).get("x-forwarded-for")?.split(",").at(-1)?.trim() || "local";
}
