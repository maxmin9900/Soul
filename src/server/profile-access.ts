import "server-only";
import { cookies } from "next/headers";
import { createHmac, timingSafeEqual } from "node:crypto";

// A form confirmation for an authenticated account, never proof of phone ownership.
type Link = {id:string; employeeId:string; phone:string|null; phoneVerified:boolean};
const name="soul_profile_access";
const lifetime=3600;
function proof(link:Link,session:string,expires:string) {
  return createHmac("sha256",process.env.SESSION_SECRET!)
    .update(JSON.stringify([name,session,link.employeeId,link.id,link.phone,expires])).digest("hex");
}
export async function grantProfile(link:Link) {
  const jar=await cookies();
  const session=jar.get("soul_session")?.value;
  if(!session) throw Error("Missing login session");
  const expires=String(Date.now()+lifetime*1000);
  jar.set(name,expires+"."+proof(link,session,expires),{
    path:"/",maxAge:lifetime,sameSite:"lax",httpOnly:true,secure:process.env.COOKIE_SECURE==="true",
  });
}
export async function profileAllowed(link:Link,token?:string) {
  // wizardLink already checks the independent welcome cookie for invitations.
  if(token) return link.phoneVerified;
  const jar=await cookies();
  const session=jar.get("soul_session")?.value;
  const value=jar.get(name)?.value;
  if(!session||!value||!/^\d{13}\.[a-f0-9]{64}$/.test(value)) return false;
  const [expires,mac]=value.split(".");
  return Number(expires)>Date.now() && timingSafeEqual(Buffer.from(mac),Buffer.from(proof(link,session,expires)));
}
