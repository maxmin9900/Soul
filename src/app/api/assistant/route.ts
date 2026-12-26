import { getSession } from "@/server/auth";
import { allowed } from "@/server/avalai";
import { sensitive } from "@/lib/ai-core";
import { ask } from "@/server/assistant";

export async function POST(request: Request) {
  const h=request.headers,origin=h.get("origin"),host=h.get("host");
  if(!origin||!host||!URL.canParse(origin)||![new URL(origin).host,new URL(origin).hostname].includes(host)
    ||h.get("x-soul-assistant")!=="1"||(h.has("sec-fetch-site")&&h.get("sec-fetch-site")!=="same-origin")) return new Response(null,{status:403});
  const user = await getSession();
  if (!user) return new Response(null,{status:401});
  if (!request.headers.get("content-type")?.startsWith("application/json") ||
      Number(request.headers.get("content-length")) > 9000) return new Response(null,{status:400});
  const data = await request.json().catch(()=>null);
  const question = typeof data?.question === "string" ? data.question.trim() : "";
  const previous = typeof data?.previous === "string" ? data.previous.trim() : "";
  if (!question || question.length>600 || previous.length>600) return new Response(null,{status:400});
  if (!allowed("assistant:"+user.userId,15)) return new Response(null,{status:429});
  if (sensitive.test(question+" "+previous)) return new Response(null,{status:422});
  return Response.json(await ask(user,question,previous,data.locale==="en"),{headers:{"Cache-Control":"private, no-store"}});
}
