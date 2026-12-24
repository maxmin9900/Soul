import "server-only";
import {cookies} from "next/headers";
import {createHmac,timingSafeEqual} from "node:crypto";

type Link={id:string,confirmedAt:Date|null,phoneVerified:boolean};
const key="soul_welcome";
function proof(link:Link,expires:string){
  return createHmac("sha256",process.env.SESSION_SECRET!)
    .update(JSON.stringify(["welcome",link.id,link.confirmedAt,expires])).digest("hex");
}
export async function grantWelcome(link:Link){
  const expires=String(Date.now()+3600000);
  (await cookies()).set(key,expires+"."+proof(link,expires),{
    path:"/",maxAge:3600,sameSite:"lax",httpOnly:true,secure:process.env.COOKIE_SECURE==="true",
  });
}
export async function hasWelcome(link:Link){
  const value=(await cookies()).get(key)?.value;
  if(!link.phoneVerified || !link.confirmedAt || !value || !/^\d{13}\.[a-f0-9]{64}$/.test(value)) return false;
  const [expires,mac]=value.split(".");
  return Number(expires)>Date.now() && timingSafeEqual(Buffer.from(proof(link,expires)),Buffer.from(mac));
}
