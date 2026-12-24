"use client";
import { ValidatedForm } from "@/components/ui/validated-form";

import { useActionState } from "react";
import { loginAction, type LoginState } from "@/server/actions/auth";
import { setLocale } from "@/server/actions/prefs";
import { Button, Field, Input } from "@/components/ui/kit";
import { SoulMark } from "@/components/experience/brand";
import Link from "next/link";
import { GlobeIcon } from "@/components/shell/icons";
import type { Locale } from "@/i18n/locale";

const COPY = {
  fa: {
    brand: "soul",
    tagline: "سیستم مدیریت سرمایه انسانی",
    email: "ایمیل",
    password: "رمز عبور",
    submit: "ورود به سول",
    empty: "ایمیل و رمز عبور را وارد کنید.",
    invalid: "اطلاعات ورود نادرست است.",
    switch: "English",
  },
  en: {
    brand: "Soul",
    tagline: "Human Capital Platform",
    email: "Email",
    password: "Password",
    submit: "Sign in to Soul",
    empty: "Enter your email and password.",
    invalid: "Those credentials are not valid.",
    switch: "فارسی",
  },
} as const;

export function LoginForm({ locale }: { locale: Locale }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(loginAction, undefined);
  const c = COPY[locale];
  const error = state?.error === "EMPTY" ? c.empty : state?.error === "INVALID" ? c.invalid : null;

  return (
    <div className="login-box">
      <div className="flex items-center justify-between">
        <Link aria-label="Soul" href="/"><SoulMark/></Link>
        <button
          type="button"
          onClick={() => void setLocale(locale === "fa" ? "en" : "fa")}
          className="flex items-center gap-1.5 text-[11.5px] px-2.5 h-7 rounded-lg"
          style={{ color: "var(--soul-text-secondary)", background: "var(--soul-surface)", border: "1px solid var(--soul-border)" }}
        >
          <GlobeIcon />
          {c.switch}
        </button>
      </div>

      <ValidatedForm action={action} className="soul-card p-5 flex flex-col gap-3.5">
        <h1>{locale==="fa"?"ورود به سول":"Welcome to Soul"}</h1>
        <Field label={c.email}>
          <Input name="email" type="email" autoComplete="email" required dir="ltr" placeholder="you@soul.ir" />
        </Field>
        <Field label={c.password}>
          <Input name="password" type="password" autoComplete="current-password" required dir="ltr" />
        </Field>

        {error ? (
          <p className="text-[12px] px-3 py-2 rounded-lg" style={{ background: "rgba(239,68,68,0.1)", color: "#f87171" }}>
            {error}
          </p>
        ) : null}

        <Button type="submit" variant="primary" className="h-9 w-full mt-1" disabled={pending}>
          {c.submit}
        </Button>
      </ValidatedForm>


    </div>
  );
}
