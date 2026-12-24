import {createHmac,randomBytes,timingSafeEqual} from "node:crypto";

export function canManage(role:string,target:string){
  return role==="CEO" ? ["HR_MANAGER","DEPARTMENT_MANAGER","FINANCE_MANAGER","EMPLOYEE"].includes(target)
    : role==="HR_MANAGER" && target==="EMPLOYEE";
}
export function strong(value:string){
  return value.trim().length>=12 && value.length<=128 && /\p{L}/u.test(value) && /\p{N}/u.test(value);
}
function digest(id:string,phone:string,code:string,salt:string){
  const key=process.env.SESSION_SECRET;
  if(!key || key==="change-me") throw Error("SESSION_SECRET required");
  return createHmac("sha256",key).update(JSON.stringify([id,phone,code,salt])).digest();
}
export function seal(id:string,phone:string,code:string){
  const salt=randomBytes(16).toString("hex");
  return salt+"."+digest(id,phone,code,salt).toString("hex");
}
export function matches(id:string,phone:string,code:string,stored:string){
  if(!/^\d{6}$/.test(code)||!/^\w{32}\.[a-f0-9]{64}$/.test(stored)) return false;
  const [salt,hash]=stored.split(".");
  return timingSafeEqual(digest(id,phone,code,salt),Buffer.from(hash,"hex"));
}
