"use server";
import { isValidEmail } from "@/lib/validation";

import { allowed } from "../avalai";
import { redirect } from "next/navigation";
import { db } from "../db";
import { audit, createSession, destroySession, verifyPassword } from "../auth";

export type LoginState = { error?: string } | undefined;

export async function loginAction(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  if (!email || !password) return { error: "EMPTY" };

  if (email.length>254 || password.length>256 || !isValidEmail(email) || !allowed("login:"+email,10)) return { error: "INVALID" };
  const user = await db.user.findUnique({ where: { email } });
  if (!user || !user.isActive || !verifyPassword(password, user.passwordHash)) {
    await audit(user?.id ?? null, "auth.login.failed", "User", user?.id, { email });
    return { error: "INVALID" };
  }
  await createSession(user.id);
  await audit(user.id, "auth.login", "User", user.id);
  redirect("/");
}

export async function logoutAction() {
  await destroySession();
  redirect("/login");
}

export async function signOut() {
  await destroySession();
  redirect("/login");
}
