"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { audit, changePassword, endSession, login, MIN_PASSWORD } from "@/server/accounts";
import { createAgentToken, revokeAgentToken } from "@/server/samples";
import { clearSession, clientAddress, currentToken, requireUser, setSession } from "@/server/session";

export type FormState = { error?: string; done?: string; token?: string };

const messages = {
  limited: "Too many failed attempts. Wait 15 minutes, then try again.",
  length: `Use between ${MIN_PASSWORD} and 200 characters.`,
};
const text = (form: FormData, name: string) => String(form.get(name) ?? "");

export async function loginAction(_: FormState, form: FormData): Promise<FormState> {
  const { token, error } = await login(text(form, "username").trim(), text(form, "password"), await clientAddress());
  if (!token) return { error: error === "limited" ? messages.limited : "Wrong username or password." };
  await setSession(token);
  redirect("/admin");
}

export async function logoutAction() {
  const user = await requireUser();
  const token = await currentToken();
  if (token) endSession(token);
  audit("Signed out", user.username, await clientAddress());
  await clearSession();
  redirect("/admin/login");
}

export async function passwordAction(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const { token, error } = await changePassword(user, text(form, "current"), text(form, "next"), await clientAddress());
  if (!token) return { error: error === "wrong" ? "The current password is wrong." : messages[error ?? "limited"] };
  await setSession(token);
  return { done: "Password changed. Other devices are signed out." };
}

export async function createTokenAction(): Promise<FormState> {
  const user = await requireUser();
  const token = createAgentToken(user.username, await clientAddress());
  revalidatePath("/admin", "layout");
  return { token };
}

export async function revokeTokenAction() {
  const user = await requireUser();
  revokeAgentToken(user.username, await clientAddress());
  revalidatePath("/admin", "layout");
}
