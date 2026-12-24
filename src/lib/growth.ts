import type { SessionUser } from "./permissions";
export const stages = ["GOAL","REFLECT","REVIEW","PRACTICE","DONE"] as const;
export type Stage = typeof stages[number];
export const skills = ["communication","planning","collaboration","problem solving","documentation"] as const;
export function isReviewer(u:SessionUser, id:string, department:string|null) {
  return u.employeeId !== id && (u.role==="CEO" || u.role==="HR_MANAGER" ||
    (u.role==="DEPARTMENT_MANAGER" && !!department && u.departmentId===department));
}
export function localDay(date=new Date()) {
  return new Intl.DateTimeFormat("sv-SE",{timeZone:"Asia/Tehran"}).format(date);
}
export function validDay(value:string, earliest:string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && value>=earliest &&
    Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0,10)===value;
}
export function fields(stage:Stage) {
  switch(stage) {
    case "GOAL": return ["goal","measure","due"];
    case "REFLECT": return ["reflection"];
    case "REVIEW": return ["feedback","development","followUp"];
    case "PRACTICE": return ["outcome"];
    default: return [];
  }
}
export function invalidFields(stage:Stage, data:Record<string,string>, earliest:string) {
  return fields(stage).filter(key=>{
    const v=data[key];
    return typeof v!=="string" || (key==="due" || key==="followUp" ? !validDay(v,earliest) :
      v.trim().length<5 || v.length>1500 || v.includes("\0"));
  });
}
