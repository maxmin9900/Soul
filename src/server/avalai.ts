import "server-only";
import {reserve,finish,type Feature} from "./ai/meter";
import {sensitive} from "@/lib/ai-core";

const calls = new Map<string, { count: number; until: number }>();
export function allowed(key: string, limit = 12) {
  const now = Date.now();
  if (calls.size > 2000) for (const [k,v] of calls) if (v.until <= now) calls.delete(k);
  let current = calls.get(key);
  if (!current || current.until <= now) {
    current = { count: 0, until: now + 60_000 };
    calls.set(key, current);
  }
  return ++current.count <= limit;
}

export async function complete(system: string, input: string, feature:Feature, actorId:string|null, image?: Buffer): Promise<string> {
  const key = process.env.AVALAI_API_KEY;
  if (!key) throw new Error("NOT_CONFIGURED");
  if(!image && sensitive.test(input)) throw new Error("PRIVATE");
  const max=image?700:1100;
  const ticket=await reserve(feature,actorId,Buffer.byteLength(system+input)+max+128+(image?4096:0));
  if(!ticket) throw new Error("LIMIT");
  let ok=false,usage:unknown;
  try{
  const content = image ? [
    { type: "text", text: input },
    { type: "image_url", image_url: { url: "data:image/jpeg;base64," + image.toString("base64") } },
  ] : input;
  const response = await fetch("https://api.avalai.ir/v1/chat/completions", {
    method: "POST", cache: "no-store", redirect: "error", signal: AbortSignal.timeout(35000),
    headers: { "Content-Type": "application/json", Authorization: "Bearer " + key },
    body: JSON.stringify({ model: ticket.run.model,
      messages: [{ role: "system", content: system }, { role: "user", content }], max_completion_tokens: max }),
  });
  if (!response.ok) throw new Error("PROVIDER_UNAVAILABLE");
  const data=await response.json();
  usage=data.usage;
  const answer = data.choices?.[0]?.message?.content;
  if (typeof answer !== "string" || !answer.trim()) throw new Error("EMPTY");
  ok=true;
  return answer.trim();
  } finally { await finish(ticket,ok,usage); }
}
