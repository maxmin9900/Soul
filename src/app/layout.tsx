import type { Metadata } from "next";
import "@fontsource-variable/vazirmatn";
import { cookies } from "next/headers";
import "./globals.css";
import "./soul.css";
import "./showcase.css";
import "./motion.css";
import { dirOf } from "@/i18n/locale";
import { getLocale } from "@/i18n/server";



export const metadata: Metadata = {
  title: "Soul — Human Capital Platform",
  description: "Soul — workspace-based HCM: Organization, Talent Acquisition, HR Operations, Self-Service, Reports and Settings.",
};

const THEME_COOKIE = "soul_theme";

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = await getLocale();
  const jar = await cookies();
  const theme = jar.get(THEME_COOKIE)?.value === "light" ? "light" : "dark";

  return (
    <html
      lang={locale}
      dir={dirOf(locale)}
      className={`h-full ${theme === "light" ? "soul-light" : ""}`}
    >
      <body className="h-full">{children}</body>
    </html>
  );
}
