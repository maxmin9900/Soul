import {can,type Role,type Permission} from "./permissions";

export const workspaces = [
  ["/","اولویت‌های امروز","Today's priorities",null],
  ["/org","بررسی ظرفیت تیم","Review team capacity","ws.org"],
  ["/talent","پیگیری درخواست‌های جذب","Follow up on hiring requests","ws.talent"],
  ["/hr","رسیدگی به خروج کارکنان","Review employee exits","hr.offboarding.manage"],
  ["/onboarding","اولویت‌های ورود نیروی جدید","Prioritize onboarding","hr.onboarding.manage"],
  ["/me","تکمیل پروندهٔ من","Complete my profile","ws.ess"],
  ["/growth","آمادگی برای جلسهٔ بازخورد","Prepare for feedback",null],
  ["/skills","قدم بعدی یادگیری","Plan my next practice",null],
  ["/reports","بررسی وضعیت عملکرد","Review performance indicators","ws.reports"],
  ["/accounts","امنیت حساب من","Review my account security",null],
  ["/settings","بررسی تنظیمات","Review settings","ws.settings"],
  ["/ai","بررسی کیفیت پاسخ‌ها","Review response quality",null],
] as const satisfies readonly (readonly [string,string,string,Permission|null])[];
export type Area=typeof workspaces[number][0];
export function workspace(path:unknown,role:Role){
  return workspaces.find(([url,,,permission])=>path===url&&(!permission||can(role,permission)));
}
export function areaLabel(path:Area,english:boolean){
  const entry=workspaces.find(([url])=>url===path)!;
  return entry[english?2:1];
}
