"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";
import { dirOf, faNum, formatMoney, pick, translator, type Locale, type TKey } from "./locale";

interface LocaleValue {
  locale: Locale;
  dir: "rtl" | "ltr";
  t: (key: TKey) => string;
  pick: (fa: string | null | undefined, en: string | null | undefined) => string;
  num: (value: string | number) => string;
  money: (amount: number) => string;
}

const LocaleContext = createContext<LocaleValue | null>(null);

export function LocaleProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
  const value = useMemo<LocaleValue>(
    () => ({
      locale,
      dir: dirOf(locale),
      t: translator(locale),
      pick: (fa, en) => pick(locale, fa, en),
      num: (v) => faNum(v, locale),
      money: (a) => formatMoney(a, locale),
    }),
    [locale],
  );
  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useLocale(): LocaleValue {
  const ctx = useContext(LocaleContext);
  if (!ctx) throw new Error("useLocale must be used inside LocaleProvider");
  return ctx;
}
