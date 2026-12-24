"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { LOCALE_COOKIE, isLocale } from "@/i18n/locale";

const THEME_COOKIE = "soul_theme";
const ONE_YEAR = 60 * 60 * 24 * 365;

export async function setLocale(next: string) {
  const jar = await cookies();
  jar.set(LOCALE_COOKIE, isLocale(next) ? next : "fa", { path: "/", maxAge: ONE_YEAR, sameSite: "lax" });
  revalidatePath("/", "layout");
}

export async function setTheme(next: string) {
  const jar = await cookies();
  jar.set(THEME_COOKIE, next === "light" ? "light" : "dark", { path: "/", maxAge: ONE_YEAR, sameSite: "lax" });
  revalidatePath("/", "layout");
}
