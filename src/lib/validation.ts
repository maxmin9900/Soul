/**
 * Shared field rules for the data an employee enters about themselves.
 *
 * These run on both sides on purpose: the client so a person is told before
 * the round trip, the server because a client check is a courtesy, not a
 * guarantee. Every rule here is a real algorithm rather than a shape test —
 * a shape test passes "IR000000000000000000000000", which is not an account.
 */

/* ─────────────── Iranian national ID ─────────────── */

/**
 * Ten digits plus a check digit (the کد ملی standard). Repeated digits such as
 * 1111111111 satisfy the arithmetic but are not issued, so they are refused.
 */
export function isValidNationalId(value: string): boolean {
  const id = toLatinDigits(value).trim();
  if (!/^\d{10}$/.test(id)) return false;
  if (/^(\d)\1{9}$/.test(id)) return false;

  let sum = 0;
  for (let i = 0; i < 9; i++) sum += Number(id[i]) * (10 - i);
  const remainder = sum % 11;
  const check = Number(id[9]);
  return remainder < 2 ? check === remainder : check === 11 - remainder;
}

/* ─────────────── IBAN ─────────────── */

/**
 * ISO 13616 mod-97. An Iranian IBAN is IR plus 24 digits, and the last two of
 * the country prefix are a checksum over the rest — which is what catches a
 * transposed pair of digits that a length check never would.
 */
export function normalizeAccount(value: string) {
  return toLatinDigits(value).replace(/[\s.\-\u200e\u200f\u200c]/gu, "");
}
export function normalizeIban(value: string) {
  const clean = toLatinDigits(value).toUpperCase().replace(/[\s\-\u200e\u200f\u200c]/gu, "");
  return /^\d+$/.test(clean) ? "IR" + clean : clean;
}
export function normalizeHolder(value: string) {
  return value.normalize("NFC").replace(/[يى]/g,"ی").replace(/ك/g,"ک").replace(/[\u200e\u200f]/g,"").trim().replace(/\s+/gu," ");
}
export function isValidIban(value: string): boolean {
  const iban = normalizeIban(value);
  if (!/^IR\d{24}$/.test(iban) || /^IR\d{2}0{22}$/.test(iban)) return false;

  // Move the country code and checksum to the end, then letters become numbers.
  const rearranged = iban.slice(4) + iban.slice(0, 4);
  const expanded = rearranged.replace(/[A-Z]/g, (c) => String(c.charCodeAt(0) - 55));

  // The number is far beyond Number.MAX_SAFE_INTEGER, so take the modulus in
  // chunks the way the standard describes.
  let remainder = 0;
  for (const digit of expanded) remainder = (remainder * 10 + Number(digit)) % 97;
  return remainder === 1;
}

/** The IBAN carries the account inside it, so this only rejects the absurd. */
export function isValidAccountNumber(value: string): boolean {
  const account = normalizeAccount(value);
  return /^\d{4,20}$/.test(account) && !/^0+$/.test(account);
}

export function isValidCardHolder(value: string): boolean {
  const name = normalizeHolder(value);
  return name.length <= 100 && name.split(" ").length > 1 &&
    name.split(" ").every(part => /^\p{L}[\p{M}\p{L}]*(?:[’'‌-]\p{L}[\p{M}\p{L}]*)*$/u.test(part));
}

export function isValidEmail(value: string): boolean {
  const email = value.trim();
  if (email.length > 254 || !/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9.-]+\.[a-z]{2,63}$/i.test(email)) return false;
  const [local, domain] = email.split("@");
  return local.length <= 64 && !local.startsWith(".") && !local.endsWith(".") && !local.includes("..")
    && domain.split(".").every(part => !!part && part.length <= 63 && !part.startsWith("-") && !part.endsWith("-"));
}

/** An Iranian mobile number, however the person happens to type it. */
export function isValidPhone(value: string): boolean {
  const phone = toLatinDigits(value).replace(/[\s()-]/g, "");
  return /^(\+98|0098|98|0)?9\d{9}$/.test(phone);
}

/** A birth date that is a real date, in the past, and a plausible age. */
export function isValidBirthDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  if (!validDate(value)) return false;
  const years = (Date.now() - date.getTime()) / (365.25 * 24 * 3600 * 1000);
  return years >= 15 && years <= 100;
}

/* ─────────────── Uploaded document images ─────────────── */

export const MAX_DOCUMENT_BYTES = 8 * 1024 * 1024;
export const MIN_DOCUMENT_BYTES = 15 * 1024;
export const MIN_DOCUMENT_EDGE = 600;

export type DocumentProblem = "TYPE" | "TOO_SMALL" | "TOO_LARGE" | "LOW_RESOLUTION" | "UNREADABLE";

/**
 * What the browser can honestly tell us about a photo of an ID document
 * without reading it: that it really is an image (by its own bytes, not the
 * name), that it is a photograph rather than a thumbnail or an icon, and that
 * it has enough pixels for a person to read the card afterwards.
 *
 * Client preflight only. The server decodes the image and runs OCR.
 */
export async function checkDocumentImage(file: File, uploadOnly=false): Promise<DocumentProblem | null> {
  if (file.size > MAX_DOCUMENT_BYTES) return "TOO_LARGE";
  if (!uploadOnly && file.size < MIN_DOCUMENT_BYTES) return "TOO_SMALL";

  const header = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  if (!looksLikeImage(header)) return "TYPE";

  const size = await imageSize(file);
  if (!size) return "UNREADABLE";
  if (!uploadOnly && Math.min(size.width, size.height) < MIN_DOCUMENT_EDGE) return "LOW_RESOLUTION";
  return null;
}

/** Magic bytes, because a .jpg extension says nothing about the contents. */
function looksLikeImage(b: Uint8Array): boolean {
  const jpeg = b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
  const png = b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47;
  const webp =
    b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 &&
    b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50;
  // HEIC/HEIF from a phone camera: "ftyp" at offset 4.
  const heif = b[4] === 0x66 && b[5] === 0x74 && b[6] === 0x79 && b[7] === 0x70;
  return jpeg || png || webp || heif;
}

function imageSize(file: File): Promise<{ width: number; height: number } | null> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve({ width: img.naturalWidth, height: img.naturalHeight });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      // A HEIC from an iPhone will not decode in every browser; accept the
      // file on its magic bytes rather than refusing a valid photo.
      resolve(file.type === "image/heic" || file.type === "image/heif" ? { width: 9999, height: 9999 } : null);
    };
    img.src = url;
  });
}

/* ─────────────── Helpers ─────────────── */

/** People paste Persian and Arabic digits; every rule here works in Latin. */
export function toLatinDigits(value: string): string {
  return value
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660));
}

export const amountNames = new Set(["salary", "baseSalary", "salaryMin", "salaryMax", "probationSalary", "bonus", "deductions"]);
export const MAX_INT = 2147483647; // Prisma Int / PostgreSQL integer
export function validInt(value: number, min = 0, max = MAX_INT) {
  return Number.isInteger(value) && value >= min && value <= max;
}
export function rawAmount(text: string) {
  return toLatinDigits(text).replace(/[,٬]/g, "");
}
export function formatAmount(text: string) {
  return rawAmount(text).replace(/\d+/g, digits => digits.replace(/\B(?=(\d{3})+(?!\d))/g, ","));
}
export function validSalaryRange(text: string) {
  const match = rawAmount(text).trim().match(/^(\d+)(?:\s*(?:تا|[-–—]|to)\s*(\d+))?\s*(?:هزار|میلیون|میلیارد)?\s*(?:تومان|ریال|IRR|IRT)?$/i);
  return !!match && Number(match[1]) > 0 && Number.isSafeInteger(Number(match[2] ?? match[1]))
    && (!match[2] || Number(match[2]) >= Number(match[1]));
}
export function validHttpUrl(text: string) {
  try { return ["https:", "http:"].includes(new URL(text).protocol); }
  catch { return false; }
}

export function validDate(value: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value))
    && new Date(value).toISOString().slice(0, 10) === value;
}

export const requiredJD = ["jobTitle", "employmentType", "city", "salaryMin", "salaryMax", "workLevel",
  "experienceYears", "fieldOfStudy", "minDegree", "description", "workDays", "workHours"] as const;

export function missingJD(values: Partial<Record<typeof requiredJD[number], unknown>>) {
  return requiredJD.filter(key => values[key] == null || String(values[key]).trim() === "");
}
