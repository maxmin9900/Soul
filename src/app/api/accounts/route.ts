import {randomInt,randomBytes} from "node:crypto";
import {getSession,verifyPassword,hashPassword} from "@/server/auth";
import {syncHandoff} from "@/server/handoff";
import {allowed} from "@/server/avalai";
import {db} from "@/server/db";
import {canManage,seal,strong} from "@/lib/accounts";
import {isValidEmail} from "@/lib/validation";

const reply=(status:number,data:object={})=>Response.json(data,{status,headers:{"Cache-Control":"no-store"}});
export async function POST(request:Request){
  const h=request.headers, origin=h.get("origin"), host=h.get("host");
  if(!origin || !host || !URL.canParse(origin) || ![new URL(origin).host,new URL(origin).hostname].includes(host)
    || h.get("x-soul-accounts")!=="1" || (h.has("sec-fetch-site") && h.get("sec-fetch-site")!=="same-origin")) return reply(403);
  const size=Number(h.get("content-length"));
  if(!Number.isSafeInteger(size)||size<=0||size>4096||h.get("content-type")!=="application/json") return reply(400);
  const user=await getSession();
  if(!user) return reply(401);
  const input=await request.json().catch(()=>null);
  if(!input || typeof input.password!=="string" || input.password.length>256 ||
    typeof input.id!=="string" || !input.id || input.id.length>120) return reply(400);
  const {action,id,password,next}=input;
  if(!allowed("account:"+user.userId,12)) return reply(429);
  const actor=await db.user.findUnique({where:{id:user.userId,isActive:true}});
  if(!actor || !verifyPassword(password,actor.passwordHash)) return reply(403);
  try{
    return await db.$transaction(async tx=>{
      const active=await tx.user.findUnique({where:{id:actor.id,passwordHash:actor.passwordHash,isActive:true,role:actor.role}});
      if(!active) return reply(403);
      let result:object={};
      let target=id;
      if(action==="password"){
        if(id!==actor.id || typeof next!=="string" || !strong(next) || password===next) return reply(400);
        await tx.user.update({where:{id},data:{passwordHash:hashPassword(next)}});
        await tx.session.deleteMany({where:{userId:id}});
      }else if(action==="issue"){
        if(!["HR_MANAGER","CEO"].includes(actor.role) || input.checked!==true || typeof input.ticket!=="string") return reply(403);
        const link=await tx.onboardingLink.findUnique({where:{id},include:{employee:{select:{user:{select:{role:true,isActive:true}}}}}});
        if(!link?.phone || link.employeeId===actor.employeeId || !link.otpCode?.startsWith("pending.") ||
          link.otpCode!==input.ticket || link.phone!==input.phone || link.phoneVerified) return reply(409);
        const account=link.employee.user;
        if(account?.isActive===false) return reply(403);
        const code=String(randomInt(1000000)).padStart(6,"0");
        const expires=new Date(Date.now()+300000);
        await tx.onboardingLink.update({where:{id,otpCode:link.otpCode,otpExpiresAt:{gt:new Date()},phone:link.phone},
          data:{otpCode:seal(id,link.phone,code),otpExpiresAt:expires,otpAttempts:0}});
        result={code,expires};
      }else if(action==="create"){
        if(!canManage(actor.role,"EMPLOYEE") || id===actor.employeeId) return reply(403);
        const person=await tx.employee.findUnique({where:{id,status:"ACTIVE",user:null}});
        if(!person || !isValidEmail(person.email) || input.email!==person.email) return reply(409);
        const initial=randomBytes(18).toString("base64url");
        const account=await tx.user.create({data:{employeeId:id,name:person.name,nameEn:person.nameEn,
          email:person.email.trim().toLowerCase(),role:"EMPLOYEE",passwordHash:hashPassword(initial)}});
        await syncHandoff(tx,id);
        target=account.id;
        result={initial};
      }else if(["disable","enable","revoke"].includes(action)){
        const account=await tx.user.findUnique({where:{id},include:{employee:{select:{status:true}}}});
        if(!account || id===actor.id || !canManage(actor.role,account.role)) return reply(403);
        if(action==="enable" && account.employee?.status!=="ACTIVE") return reply(409);
        if(action!=="revoke") await tx.user.update({where:{id,isActive:action==="disable"},data:{isActive:action==="enable"}});
        await tx.session.deleteMany({where:{userId:id}});
        if(account.employeeId && action!=="revoke") await syncHandoff(tx,account.employeeId);
      }else return reply(400);
      await tx.auditLog.create({data:{actorId:actor.id,action:"account."+action,entityType:action==="issue"?"OnboardingLink":"User",entityId:target}});
      return reply(200,result);
    },{isolationLevel:"Serializable"});
  }catch(e){
    return reply(["P2025","P2002","P2034"].includes((e as {code:string}).code??"")?409:500);
  }
}
