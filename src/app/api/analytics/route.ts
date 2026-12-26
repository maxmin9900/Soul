import {getSession} from "@/server/auth";
import {people} from "@/server/people";
import {adviceText,managers} from "@/lib/people";
import {allowed,complete} from "@/server/avalai";
import {localRun} from "@/server/ai/meter";
import {chatLanguage} from "@/lib/conversation";
import {sensitive} from "@/lib/ai-core";

const reply=(status:number,data:object={})=>Response.json(data,{status,headers:{"Cache-Control":"private, no-store"}});
export async function POST(req:Request){
  const h=req.headers,origin=h.get("origin"),host=h.get("host");
  if(!origin||!host||!URL.canParse(origin)||![new URL(origin).host,new URL(origin).hostname].includes(host)
    ||h.get("x-soul-analytics")!=="1"||(h.has("sec-fetch-site")&&h.get("sec-fetch-site")!=="same-origin"))return reply(403);
  const user=await getSession();
  if(!user||!managers(user.role)||user.userId!==h.get("x-soul-account"))return reply(403);
  if(!h.get("content-type")?.startsWith("application/json")||Number(h.get("content-length"))>2000)return reply(400);
  if(!allowed("analytics:"+user.userId,6))return reply(429);
  const input=await req.json().catch(()=>null);
  if(!input?.filters||typeof input.filters!=="object"||Array.isArray(input.filters))return reply(400);
  const fa=input.locale==="fa",board=await people(user,input.filters,fa);
  if(!board)return reply(403);
  const cues=board.metrics.filter(m=>board.warnings.includes(m.key)).map(m=>m.key);
  if(board.unknown)cues.push("missingStartDates");
  if(!cues.length)cues.push("check data quality before interpreting stable or missing trends");
  try{
    const raw=await complete("Give two practical HR management actions in "+(fa?"Persian":"English")+
      ". Use only the supplied rule signals. turnover means increased turnover; timeHire means slower hiring; rates and conversion mean decreases; Late or overdue means unfinished. No numbers, names, links, invented causes or individual decisions. Output ONLY a valid JSON array of exactly two short strings, one unnumbered, single-sentence recommendation each. No markdown.",
      JSON.stringify(cues),"analytics",user.userId);
    const answer=adviceText(raw);
    if(answer.length>1000||sensitive.test(answer)||/https?:|www\.|[0-9۰-۹٠-٩]/i.test(answer)||chatLanguage(answer,fa?"fa":"en")!==(fa?"fa":"en"))throw Error();
    return reply(200,{answer,mode:"model"});
  }catch{
    await localRun("analytics",user.userId);
    return reply(200,{mode:"local"});
  }
}
