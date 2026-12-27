import { isValidBirthDate, isValidNationalId, toLatinDigits } from "./validation";

export const slots = ["cardFront", "cardBack", "birthCertificate"] as const;
export type ScanSlot = typeof slots[number];
export type ScanVerdict =
  | { kind: "uploaded" | "confirmed" | "readable"; receipt: string; rotation?:number; fields?: IdentityFields }
  | { kind: "wrongDocument"; looksLike: ScanSlot | null }
  | { kind: "uncertain" | "expired" | "oversize" | "unreadable" | "unavailable" | "mismatch" | "busy" }
;

export function identifyDocument(text: string) {
  const words = toLatinDigits(text).normalize("NFKC").replace(/[يى]/g,"ی").replace(/ك/g,"ک").replace(/[\s\u200c\u200fـ:،./-]/g,"");
  const has = (parts: string[]) => parts.some(part => words.includes(part));
  const count = (parts: string[]) => parts.filter(part => words.includes(part)).length;
  let kind: ScanSlot | null = null;
  if (!has(["صورتحساب","فاکتور","قرارداداجاره","گواهینامهرانندگی","رسیدپرداخت"])) {
    if ((has(["ناممادر"]) && has(["محلصدور"]) && has(["نامپدر"]) && has(["محلتولد"])) || (has(["شناسنامه","سندسجلی","شمارهسندولادت"]) &&
        count(["نامپدر","ناممادر","محلتولد","تاریختولد","محلصدور","ثبتاحوال","شمارهملی","شمارهشناسنامه"]) >= 2))
      kind = "birthCertificate";
    else if (has(["شمارهملی","کدملی","کارتملی","کارتهوشمندملی"]) &&
        count(["جمهوریاسلامی","نامخانوادگی","تاریختولد","نامپدر","اعتبارتا","پایاناعتبار"]) >= 2)
      kind = "cardFront";
    else if (!has(["نامخانوادگی","شناسنامه","تاریختولد","نامپدر"]) && has(["ثبتاحوال","سازمانثبت","وزارتکشور"]) &&
        count(["کدپستی","تاریخصدور","نشانی","محلصدور","پیداکردن","پستی","صندوقپست","شمارهسریال","سریالکارت","یافتن","درصورتپیدا","ادارهپست","تاریخانقضا","کارترا"]) >= 1)
      kind = "cardBack";
  }
  const id=readIdToken(text);
  return { kind, id };
}

export type IdentityFields = {firstName?:string; lastName?:string; birthDate?:string; nationalId?:string};

export function normalizedName(value:string){
  return value.normalize("NFKC").replace(/[يى]/g,"ی").replace(/ك/g,"ک").replace(/[\s\u200cـَُِّ]/g,"");
}

export function documentDate(value:string) {
  const m=toLatinDigits(value).replace(/\s/g,"").match(/^(\d{4})[./-](\d{1,2})[./-](\d{1,2})$/);
  if(!m) return;
  const [y,month,day]=m.slice(1).map(Number);
  const iso=(d:Date)=>d.toISOString().slice(0,10);
  if(y>1800){
    const d=iso(new Date(Date.UTC(y,month-1,day)));
    if(isValidBirthDate(d) && d.split("-").map(Number).join()===[y,month,day].join()) return d;
  } else if(y>=1300 && y<=1450 && month>=1 && month<=12 && day>=1 && day<=31){
    const fmt=new Intl.DateTimeFormat("en-US-u-ca-persian",{year:"numeric",month:"numeric",day:"numeric",timeZone:"UTC"});
    const offset=(month-1)*30+Math.min(month-1,6)+day-1;
    for(let start=19;start<=22;start++){
      const d=new Date(Date.UTC(y+621,2,start+offset));
      if(fmt.format(d).split(" ")[0]===month+"/"+day+"/"+y && isValidBirthDate(iso(d))) return iso(d);
    }
  }
}

export function identityFields(raw:Record<string,unknown>):IdentityFields{
  const clean=(v:unknown)=>typeof v==="string"?v.trim().replace(/\s+/g," "):"";
  const name=(v:unknown)=>{
    const n=clean(v);
    return /^[آ-غف-ی‌ ]{2,55}$/u.test(n) && !/[۰-۹٠-٩]/.test(n) && !/شماره|تولد|خانوادگی|نام پدر|جمهوری|اعتبار/.test(n)?n:undefined;
  };
  const nationalId=readIdToken(clean(raw.nationalId));
  return {firstName:name(raw.firstName),lastName:name(raw.lastName),birthDate:documentDate(clean(raw.birthDate)),
    nationalId};
}

export function localEvidence(text:string) {
  const {kind,id}=identifyDocument(text);
  const rows=text.replace(/ي/g,"ی").replace(/ك/g,"ک").split("\n").map(s=>s.trim());
  const field=(pattern:RegExp)=>rows.map(s=>s.match(pattern)?.[1]).find(Boolean);
  const fields=identityFields({
    firstName:field(/^نام(?!\s*(?:خانوادگی|پدر|مادر))[\s:]+(.+)$/),
    lastName:field(/^نام\s*خانوادگی[\s:]+(.+)$/),
    birthDate:field(/تاریخ\s*تولد[\s:]+([۰-۹٠-٩0-9./ -]+)/),
    nationalId:id,
  });
  return {kind,fields:kind==="cardBack"?{} as IdentityFields:fields};
}

export function visionEvidence(raw:Record<string,unknown>){
  const kind=slots.find(s=>s===raw.side);
  const labels=Array.isArray(raw.labels)?raw.labels.filter(v=>typeof v==="string" && /[آ-ی]/.test(v)):[];
  if(!kind || raw.clear!==true || new Set(labels).size<(kind==="cardBack"?1:3))
    return {kind:null,fields:{} as IdentityFields};
  return {kind,fields:kind==="cardBack"?{} as IdentityFields:identityFields(raw)};
}

// Only compare independently classified sides. Never synthesize digits from partial reads.
export function resolveEvidence(items:ReturnType<typeof localEvidence>[]):ReturnType<typeof localEvidence>{
  const kind=items[0]?.kind;
  if(!kind || items.some(item=>item.kind!==kind)) return {kind:null,fields:{}};
  const fields:IdentityFields={};
  for(const key of ["nationalId","firstName","lastName","birthDate"] as const){
    const values=items.map(i=>i.fields[key]).filter((v):v is string=>Boolean(v));
    const majority=values.find(v=>values.filter(w=>v===w).length>values.length/2);
    if(majority) fields[key]=majority;
    else if(values.length) return {kind:null,fields:{}};
  }
  return {kind,fields};
}

export function readIdToken(text:string){
  const clean=toLatinDigits(text.normalize("NFKC"))
    .replace(/[\u061c\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g,"")
    .replace(/(\d)[ \t‐‑–—−ـ-]+(?=\d)/g,"$1");
  const ids=new Set((clean.match(/(?<!\d)\d{10}(?!\d)/g)??[]).filter(isValidNationalId));
  return ids.size===1?[...ids][0]:undefined;
}

// Count distinct printed labels, never the number of repeated OCR passes.
export function bookletLabels(text:string){
  const s=normalizedName(text).replace(/[.:،؛ـ]/g,"");
  if(/فاکتور|گواهینامه|قرارداد|کارتملی|کارتهوشمندملی|گذرنامه|پرداخت/.test(s))return false;
  const heading=/شناسنامه|سندسجلی|سندولادت|شناسنام[ۀه]|شناسنامە/.test(s);
  const registry=/ثبتاحوال|سازمانثبت|ثبتوقایع|حوزهثبت|محلتنظیمسند|محلصدورسند/.test(s);
  const count=[/نامپدر|مشخصاتپدر/,/ناممادر|مشخصاتمادر/,/محلتولد|محلولادت/,/تاریختولد|تاریخولادت/,
    /محلصدور|تاریخصدور/,/نامخانوادگی/,/شمارهملی|کدملی/,/شمارهشناسنامه|شمارهسند/].filter(p=>p.test(s)).length;
  return (heading && count>=2) || (registry && count>=3 && /مادر|ولادت|شمارهسند/.test(s));
}
