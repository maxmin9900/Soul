import {getSession,verifyPassword} from "@/server/auth";
import {complete,allowed} from "@/server/avalai";
import {db} from "@/server/db";
import {policy} from "@/lib/ai-core";
import {coach} from "@/server/ai/coach";
const reply=(status:number,value:object={})=>Response.json(value,{status,headers:{"Cache-Control":"private, no-store"}});
export async function POST(request:Request){
  const h=request.headers,origin=h.get("origin"),host=h.get("host");
  if(!origin||!host||!URL.canParse(origin)||![new URL(origin).host,new URL(origin).hostname].includes(host)
    ||h.get("x-soul-ai")!=="1"||(h.has("sec-fetch-site")&&h.get("sec-fetch-site")!=="same-origin")) return reply(403);
  const size=Number(h.get("content-length"));
  if(!Number.isSafeInteger(size)||size<=0||size>4096||h.get("content-type")!=="application/json") return reply(400);
  const user=await getSession();
  if(!user) return reply(401);
  if(!allowed("core:"+user.userId,8)) return reply(429);
  const input=await request.json().catch(()=>null);
  if(!input||typeof input!=="object") return reply(400);
  try{
    if(input.action==="coach"){
      if(![input.id,input.skillId].every(s=>typeof s==="string"&&s&&s.length<120)) return reply(422);
      const result=await coach(user,input.id,input.skillId,input.locale!=="en");
      return result?reply(200,result):reply(403);
    }
    if(input.action==="probe"&&["CEO","HR_MANAGER"].includes(user.role)){
      if(!process.env.AVALAI_API_KEY) return reply(503,{error:"NOT_CONFIGURED"});
      const answer=await complete("Reply with exactly SOUL_OK", "Connectivity test","guide",user.userId);
      return answer.trim()==="SOUL_OK"?reply(200,{verified:true}):reply(502);
    }
    if(input.action!=="settings"||!["CEO","HR_MANAGER"].includes(user.role)) return reply(403);
    const data=policy(input);
    if(!data||typeof input.password!=="string"||input.password.length>256) return reply(422);
    const actor=await db.user.findUnique({where:{id:user.userId,isActive:true,role:user.role}});
    if(!actor||!verifyPassword(input.password,actor.passwordHash)) return reply(403);
    await db.$transaction([
      db.aiPolicy.upsert({where:{id:1},create:{id:1,...data},update:data}),
      db.auditLog.create({data:{actorId:user.userId,entityType:"AiPolicy",entityId:"1",action:"ai.settings",details:JSON.stringify(data)}})
    ]);
    return reply(200);
  }catch{return reply(503);}
}
