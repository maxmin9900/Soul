import { getSession } from "@/server/auth";
import {localRun} from "@/server/ai/meter";
import { allowed, complete } from "@/server/avalai";
import { growthBoard, saveReview } from "@/server/growth";
import { skills } from "@/lib/growth";
import { getLocale } from "@/i18n/server";

const reply=(status:number,body:object={})=>Response.json(body,{status,headers:{"Cache-Control":"no-store"}});
export async function POST(request:Request) {
  const h=request.headers, origin=h.get("origin"), host=h.get("host");
  if(!origin || !host || !URL.canParse(origin) || ![new URL(origin).host,new URL(origin).hostname].includes(host)
    || h.get("x-soul-growth")!=="1" || (h.has("sec-fetch-site") && h.get("sec-fetch-site")!=="same-origin")) return reply(403);
  const size=Number(h.get("content-length"));
  if(!Number.isSafeInteger(size)||size<=0||size>32000||h.get("content-type")!=="application/json") return reply(400);
  const user=await getSession();
  if(!user) return reply(401);
  const input=await request.json().catch(()=>null);
  if(!input || typeof input.id!=="string" || !input.id || input.id.length>120 || typeof input.stage!=="string") return reply(400);
  if(input.action==="suggest"){
    if(!skills.includes(input.skill)) return reply(400);
    const {detail}=await growthBoard(user,input.id);
    if(!detail?.edit || detail.stage!=="REVIEW") return reply(403);
    if(!allowed("growth:"+user.userId,6)) return reply(429);
    try {
      // Only a fixed skill label and language leave the server.
      const lang=await getLocale();
      const draft=await complete("Write a concise 4-week practice plan in "+(lang==="fa"?"Persian":"English")+
        ". Give one measurable action per week and a success criterion. Plain text, under 900 characters. No personal judgments.",input.skill,"growth",user.userId);
      if(draft.length>1500) return reply(503);
      return reply(200,{draft});
    } catch {
      await localRun("growth",user.userId);
      const fa=await getLocale()==="fa";
      const draft=fa?`الگوی محلی · ${input.skill} — هفته اول یک نمونه پایه ثبت کنید. هفته دوم دو تمرین عملی انجام دهید. هفته سوم بازخورد مدیر را اعمال کنید. هفته چهارم دو نمونه قبل و بعد را مقایسه کنید. معیار موفقیت، تأیید دو نمونه بر اساس معیار توافق‌شده است.`:
        `Local template · ${input.skill}. Week 1 record a baseline. Week 2 complete two tasks. Week 3 apply feedback. Week 4 compare before and after. Success requires two examples meeting the agreed criteria.`;
      return reply(200,{draft});
    }
  }
  if(input.action!=="save" || !input.data || typeof input.data!=="object" || Array.isArray(input.data)) return reply(400);
  try{
    const result=await saveReview(user,input.id,input.stage,input.data);
    return reply(result.status,result);
  }catch(err){
    const code=(err as {code?:string})?.code;
    return reply(code==="P2002"||code==="P2034"?409:500);
  }
}
