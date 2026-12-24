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
    demo: "حساب‌های نمایشی — رمز:",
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
    demo: "Demo accounts — password:",
    empty: "Enter your email and password.",
    invalid: "Those credentials are not valid.",
    switch: "فارسی",
  },
} as const;

const DEMOS = [
  { email: "ceo@soul.ir", fa: "مدیرعامل", en: "CEO" },
  { email: "hr@soul.ir", fa: "منابع انسانی", en: "HR Director" },
  { email: "dept@soul.ir", fa: "مدیر دپارتمان", en: "Dept Manager" },
  { email: "finance@soul.ir", fa: "مدیر مالی", en: "CFO" },
  { email: "emp@soul.ir", fa: "کارمند", en: "Employee" },
];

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

      <details className="login-demo">
        <summary>{locale==="fa"?"حساب‌های نمایشی":"Demo accounts"}</summary>
        <p className="text-[11px] mb-2.5" style={{ color: "var(--soul-text-secondary)" }}>
          {c.demo} <code dir="ltr" style={{ color: "var(--soul-primary-hover)" }}>soul1234</code>
        </p>
        <div className="flex flex-col gap-1.5">
          {DEMOS.map((d) => (
            <div key={d.email} className="flex items-center justify-between text-[11.5px]">
              <code dir="ltr" style={{ color: "var(--soul-text)" }}>{d.email}</code>
              <span style={{ color: "var(--soul-text-muted)" }}>{locale === "fa" ? d.fa : d.en}</span>
            </div>
          ))}
        </div>
      </details>
    </div>
  );
}
