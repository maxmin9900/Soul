/**
 * Jalali (Solar Hijri) calendar helpers — pure, no deps.
 * Algorithm: Behrooz Zare / jalaali-js (arithmetic, exact for 1178–3177).
 * Used by payroll periods (year/month are Jalali) and by any month grid.
 */

export interface JDate {
  jy: number;
  jm: number;
  jd: number;
}

const BREAKS = [-61, 9, 38, 199, 426, 686, 756, 818, 1111, 1181, 1210, 1635, 2060, 2097, 2192, 2262, 2324, 2394, 2456, 3178];
const div = (a: number, b: number) => ~~(a / b);
const mod = (a: number, b: number) => a - ~~(a / b) * b;

function jalCal(jy: number, withoutLeap: boolean) {
  const bl = BREAKS.length;
  const gy = jy + 621;
  let leapJ = -14;
  let jp = BREAKS[0];
  let jm = 0;
  let jump = 0;
  if (jy < jp || jy >= BREAKS[bl - 1]) throw new Error(`Invalid Jalali year ${jy}`);
  for (let i = 1; i < bl; i += 1) {
    jm = BREAKS[i];
    jump = jm - jp;
    if (jy < jm) break;
    leapJ = leapJ + div(jump, 33) * 8 + div(mod(jump, 33), 4);
    jp = jm;
  }
  let n = jy - jp;
  leapJ = leapJ + div(n, 33) * 8 + div(mod(n, 33) + 3, 4);
  if (mod(jump, 33) === 4 && jump - n === 4) leapJ += 1;
  const leapG = div(gy, 4) - div((div(gy, 100) + 1) * 3, 4) - 150;
  const march = 20 + leapJ - leapG;
  let leap = -1;
  if (!withoutLeap) {
    if (jump - n < 6) n = n - jump + div(jump + 4, 33) * 33;
    leap = mod(mod(n + 1, 33) - 1, 4);
    if (leap === -1) leap = 4;
  }
  return { leap, gy, march };
}

function g2d(gy: number, gm: number, gd: number) {
  let d = div((gy + div(gm - 8, 6) + 100100) * 1461, 4) + div(153 * mod(gm + 9, 12) + 2, 5) + gd - 34840408;
  d = d - div(div(gy + 100100 + div(gm - 8, 6), 100) * 3, 4) + 752;
  return d;
}

function d2g(jdn: number) {
  let j = 4 * jdn + 139361631;
  j = j + div(div(4 * jdn + 183187720, 146097) * 3, 4) * 4 - 3908;
  const i = div(mod(j, 1461), 4) * 5 + 308;
  const gd = div(mod(i, 153), 5) + 1;
  const gm = mod(div(i, 153), 12) + 1;
  const gy = div(j, 1461) - 100100 + div(8 - gm, 6);
  return { gy, gm, gd };
}

function j2d(jy: number, jm: number, jd: number) {
  const r = jalCal(jy, true);
  return g2d(r.gy, 3, r.march) + (jm - 1) * 31 - div(jm, 7) * (jm - 7) + jd - 1;
}

function d2j(jdn: number): JDate {
  const gy = d2g(jdn).gy;
  let jy = gy - 621;
  const r = jalCal(jy, false);
  const jdn1f = g2d(gy, 3, r.march);
  let k = jdn - jdn1f;
  if (k >= 0) {
    if (k <= 185) return { jy, jm: 1 + div(k, 31), jd: mod(k, 31) + 1 };
    k -= 186;
  } else {
    jy -= 1;
    k += 179;
    if (r.leap === 1) k += 1;
  }
  return { jy, jm: 7 + div(k, 30), jd: mod(k, 30) + 1 };
}

export function isLeapJalaliYear(jy: number) {
  return jalCal(jy, false).leap === 0;
}

export function jalaliMonthLength(jy: number, jm: number) {
  if (jm <= 6) return 31;
  if (jm <= 11) return 30;
  return isLeapJalaliYear(jy) ? 30 : 29;
}

/** Gregorian Date → Jalali (uses the date's UTC calendar day). */
export function toJalali(d: Date): JDate {
  return d2j(g2d(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()));
}

/** Jalali → Date at 00:00 UTC. */
export function fromJalali(jy: number, jm: number, jd: number): Date {
  const { gy, gm, gd } = d2g(j2d(jy, jm, jd));
  return new Date(Date.UTC(gy, gm - 1, gd));
}

export const JALALI_MONTHS = ["فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور", "مهر", "آبان", "آذر", "دی", "بهمن", "اسفند"];
export const JALALI_WEEKDAYS = ["شنبه", "یکشنبه", "دوشنبه", "سه‌شنبه", "چهارشنبه", "پنجشنبه", "جمعه"];

export function jalaliMonthName(jm: number) {
  return JALALI_MONTHS[jm - 1] ?? "";
}

/** "شهریور ۱۴۰۵" */
export function jalaliPeriodLabel(jy: number, jm: number) {
  return `${jalaliMonthName(jm)} ${new Intl.NumberFormat("fa-IR", { useGrouping: false }).format(jy)}`;
}

/** Start (inclusive) and end (exclusive) UTC dates of a Jalali month. */
export function jalaliMonthRange(jy: number, jm: number) {
  const start = fromJalali(jy, jm, 1);
  const end = jm === 12 ? fromJalali(jy + 1, 1, 1) : fromJalali(jy, jm + 1, 1);
  return { start, end };
}

/** Day-of-week index in the Iranian week: 0 = Saturday … 6 = Friday. */
export function iranianWeekday(d: Date) {
  return (d.getUTCDay() + 1) % 7;
}

/** Company work week: Saturday–Wednesday. Thursday and Friday are off. */
export function isWorkingDay(d: Date) {
  return iranianWeekday(d) < 5;
}

/** Truncate to 00:00 UTC — the canonical key for one attendance day. */
export function dayKey(d: Date) {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

/** Tehran (UTC+3:30) calendar day of an instant, as a 00:00 UTC key. */
export function tehranDay(d: Date = new Date()) {
  return dayKey(new Date(d.getTime() + 3.5 * 3600e3));
}

export function addDays(d: Date, n: number) {
  return new Date(d.getTime() + n * 864e5);
}

/** Previous Jalali month (wraps year). */
export function prevJalaliMonth(jy: number, jm: number) {
  return jm === 1 ? { jy: jy - 1, jm: 12 } : { jy, jm: jm - 1 };
}
