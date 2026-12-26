import type {Role} from "./permissions";
import {validDay} from "./growth";
export const managers=(role:Role)=>["CEO","HR_MANAGER","DEPARTMENT_MANAGER"].includes(role);
export const reasons=[
 ["CAREER","رشد شغلی","Career development"],["PAY","جبران خدمات","Compensation"],
 ["PERSONAL","شخصی","Personal"],["CONTRACT","پایان قرارداد","Contract ended"],
 ["STRUCTURE","تغییر ساختار","Restructuring"],["OTHER","سایر","Other"],
] as const;
export const dayMs=86400000;
export const shift=(d:string,n:number)=>new Date(Date.parse(d)+n*dayMs).toISOString().slice(0,10);
export const days=(a:string,b:string)=>Math.round((Date.parse(b)-Date.parse(a))/dayMs);
export function periods(from:string,to:string,today:string){
  if(!validDay(from,"1901-01-01")||!validDay(to,from)||to>today||days(from,to)>365) return null;
  return [{from,to},{from:shift(from,-days(from,to)-1),to:shift(from,-1)}];
}
export const ratio=(n:number,total:number)=>total>0?Math.round(1000*n/total)/10:null;
export const average=(values:number[])=>values.length?Math.round(values.reduce((a,b)=>a+b,0)*10/values.length)/10:null;
export function workforce<T extends {start:string|null;exit:string|null}>(staff:T[],from:string,to:string,today:string){
  const at=(date:string)=>staff.filter(p=>(p.start?p.start<=date:date===today)&&(!p.exit||p.exit>date));
  const opening=at(shift(from,-1)),closing=at(to);
  const joins=staff.filter(p=>p.start&&p.start>=from&&p.start<=to);
  const exits=staff.filter(p=>p.exit&&p.exit>=from&&p.exit<=to);
  const retained=opening.filter(p=>!p.exit||p.exit>to);
  const unknown=staff.some(p=>!p.start&&(!p.exit||p.exit>=from));
  return {opening,closing,joins,exits,retained,unknown,
    growth:unknown?null:ratio(closing.length-opening.length,opening.length),
    turnover:unknown?null:ratio(exits.length,(opening.length+closing.length)/2),
    retention:unknown?null:ratio(retained.length,opening.length)};
}
export type Metric={key:string;label:string;value:number|null;unit:string;rows:string[];note:string};
export function signals(now:Metric[],before:Metric[]){
 const out:string[]=[];
 for(const [key,sign] of [["turnover",1],["conversion",-1],["onboardRate",-1],["learningRate",-1],["reviewRate",-1],["timeHire",1]] as const){
  const a=now.find(m=>m.key===key)?.value,b=before.find(m=>m.key===key)?.value;
  if(a!=null&&b!=null&&(a-b)*sign>=5)out.push(key);
 }
 for(const k of ["overdue","reviewLate","onboardLate"])if((now.find(m=>m.key===k)?.value??0)>0)out.push(k);
 return out;
}

// Permit numbered list markers, but never treat invented figures as report evidence.
export function adviceText(raw:string){
 const parsed:unknown=JSON.parse(raw.trim().replace(/^```(?:json)?\s*|\s*```$/gi,""));
 if(!Array.isArray(parsed)||parsed.length!==2||parsed.some(s=>typeof s!=="string"))throw Error("Invalid action list");
 const items=parsed.map((s:string)=>s.trim().replace(/^(?:[-*•]|[12۱۲١٢][.)،:ـ-])\s*/u,"").trim());
 if(items.some(s=>s.length<12||s.length>460||/[0-9۰-۹٠-٩]|https?:|www\.|[\r\n]/i.test(s))||items[0]===items[1])throw Error("Invalid action");
 return items.map(s=>"• "+s).join("\n");
}
