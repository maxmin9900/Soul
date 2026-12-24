import { dictionary, type Locale, type TKey } from "./dictionary";

export type { Locale, TKey };
export const LOCALE_COOKIE = "soul_locale";
export const DEFAULT_LOCALE: Locale = "fa";

export function isLocale(value: string | undefined | null): value is Locale {
  return value === "fa" || value === "en";
}

export function dirOf(locale: Locale) {
  return locale === "fa" ? "rtl" : "ltr";
}

/** Translator for a locale. Falls back to the key so a missing string is visible, not blank. */
export function translator(locale: Locale) {
  return (key: TKey): string => dictionary[locale][key] ?? dictionary.fa[key] ?? key;
}

/** Choose between the two stored forms of a domain value (department name, job title…). */
export function pick(locale: Locale, fa: string | null | undefined, en: string | null | undefined): string {
  if (locale === "en") return en || fa || "";
  return fa || en || "";
}

const FA_DIGITS = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];

/** Persian uses Eastern Arabic numerals; English keeps Latin ones. */
export function faNum(value: string | number, locale: Locale = "fa"): string {
  const s = String(value);
  if (locale === "en") return s;
  // Persian also uses its own decimal separator, not the Latin period.
  return s.replace(/\d/g, (d) => FA_DIGITS[Number(d)]).replace(/(?<=۰|۱|۲|۳|۴|۵|۶|۷|۸|۹)\.(?=۰|۱|۲|۳|۴|۵|۶|۷|۸|۹)/g, "٫");
}

export function formatMoney(amount: number, locale: Locale): string {
  const grouped = new Intl.NumberFormat("en-US").format(Math.round(amount));
  return locale === "fa" ? `${faNum(grouped)} تومان` : `${grouped} T`;
}
