import { getSession } from "@/server/auth";
import { allowed } from "@/server/avalai";
import { ask } from "@/server/assistant";

export async function POST(request: Request) {
  const user = await getSession();
  if (!user) return new Response(null,{status:401});
  if (!request.headers.get("content-type")?.startsWith("application/json") ||
      Number(request.headers.get("content-length")) > 9000) return new Response(null,{status:400});
  const data = await request.json().catch(()=>null);
  const question = typeof data?.question === "string" ? data.question.trim() : "";
  const previous = typeof data?.previous === "string" ? data.previous.trim() : "";
  if (!question || question.length>600 || previous.length>600) return new Response(null,{status:400});
  if (!allowed("assistant:"+user.userId,15)) return new Response(null,{status:429});
  const sensitive = /(?:[۰-۹٠-٩0-9][ -]?){9,}|(?:aa-|sk-)[a-zA-Z0-9_-]{12,}|\S+@\S+\.\S+/i;
  if (sensitive.test(question+" "+previous)) return new Response(null,{status:422});
  return Response.json(await ask(user,question,previous,data.locale==="en"),{headers:{"Cache-Control":"private, no-store"}});
}
