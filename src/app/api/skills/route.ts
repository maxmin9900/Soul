import {getSession} from "@/server/auth";
import {saveSkill} from "@/server/competencies";
import {allowed} from "@/server/avalai";

function reply(status:number){
  return Response.json({ok:status===200},{status,headers:{"Cache-Control":"no-store"}});
}
export async function POST(request:Request){
  const h=request.headers,origin=h.get("origin"),host=h.get("host");
  if(!origin||!host||!URL.canParse(origin)||![new URL(origin).host,new URL(origin).hostname].includes(host)
    ||h.get("x-soul-skills")!=="1"||(h.has("sec-fetch-site")&&h.get("sec-fetch-site")!=="same-origin")) return reply(403);
  const size=Number(h.get("content-length"));
  if(!Number.isSafeInteger(size)||size<=0||size>16000||h.get("content-type")!=="application/json") return reply(400);
  const user=await getSession();
  if(!user) return reply(401);
  if(!allowed("skills:"+user.userId,60)) return reply(429);
  const body=await request.json().catch(()=>null);
  if(!body||typeof body!=="object"||Array.isArray(body)) return reply(400);
  try{return reply(await saveSkill(user,body));}
  catch(e){return reply(["P2002","P2003","P2025","P2034"].includes((e as {code?:string}).code??"")?409:500);}
}
