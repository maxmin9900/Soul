import { isValidNationalId, toLatinDigits } from "./validation";

export const slots = ["cardFront", "cardBack", "birthCertificate"] as const;
export type ScanSlot = typeof slots[number];
export type ScanVerdict =
  | { kind: "confirmed" | "readable"; receipt: string }
  | { kind: "wrongDocument"; looksLike: ScanSlot | null }
  | { kind: "unreadable" | "unavailable" | "mismatch" | "busy" | "missingId" };

export function identifyDocument(text: string) {
  const words = toLatinDigits(text).normalize("NFKC").replace(/[يى]/g,"ی").replace(/ك/g,"ک").replace(/[\s\u200c\u200fـ:،./-]/g,"");
  const has = (parts: string[]) => parts.some(part => words.includes(part));
  const count = (parts: string[]) => parts.filter(part => words.includes(part)).length;
  let kind: ScanSlot | null = null;
  if (!has(["صورتحساب","فاکتور","قرارداداجاره","گواهینامهرانندگی","رسیدپرداخت"])) {
    if (has(["شناسنامه","سندسجلی","شمارهسندولادت"]) &&
        count(["نامپدر","ناممادر","محلتولد","تاریختولد","محلصدور","ثبتاحوال","شمارهملی","شمارهشناسنامه"]) >= 2)
      kind = "birthCertificate";
    else if (has(["شمارهملی","کدملی","کارتملی","کارتهوشمندملی"]) &&
        count(["جمهوریاسلامی","نامخانوادگی","تاریختولد","نامپدر","اعتبارتا","پایاناعتبار"]) >= 2)
      kind = "cardFront";
    else if (!has(["نامخانوادگی","شناسنامه","تاریختولد","نامپدر"]) && has(["ثبتاحوال","سازمانثبت","وزارتکشور"]) &&
        count(["کدپستی","تاریخصدور","نشانی","محلصدور","پیداکردن","پستی","صندوقپست","شمارهسریال","سریالکارت","یافتن","درصورتپیدا","ادارهپست","تاریخانقضا","کارترا"]) >= 1)
      kind = "cardBack";
  }
  const numbers = toLatinDigits(text).replace(/(\d)[ \t‌-]+(?=\d)/g,"$1").match(/(?<!\d)\d{10}(?!\d)/g) ?? [];
  const id = numbers.find(isValidNationalId);
  return { kind, id };
}
