import { redirect } from "next/navigation";
import { getSession } from "@/server/auth";
import { getLocale } from "@/i18n/server";
import { Ribbon } from "@/components/experience/brand";
import { LoginForm } from "./login-form";

export default async function LoginPage() {
  if (await getSession()) redirect("/");
  const locale = await getLocale();
  return (
    <div className="login-view"><Ribbon/>
      <LoginForm locale={locale} />
    </div>
  );
}
