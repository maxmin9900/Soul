import "server-only";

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

export async function complete(system: string, input: string, image?: Buffer): Promise<string> {
  const key = process.env.AVALAI_API_KEY;
  if (!key) throw new Error("NOT_CONFIGURED");
  const content = image ? [
    { type: "text", text: input },
    { type: "image_url", image_url: { url: "data:image/jpeg;base64," + image.toString("base64") } },
  ] : input;
  const response = await fetch("https://api.avalai.ir/v1/chat/completions", {
    method: "POST", cache: "no-store", redirect: "error", signal: AbortSignal.timeout(35000),
    headers: { "Content-Type": "application/json", Authorization: "Bearer " + key },
    body: JSON.stringify({ model: process.env.AVALAI_MODEL || "gpt-6-luna",
      messages: [{ role: "system", content: system }, { role: "user", content }], max_completion_tokens: image ? 700 : 1100 }),
  });
  if (!response.ok) throw new Error("PROVIDER_UNAVAILABLE");
  const answer = (await response.json()).choices?.[0]?.message?.content;
  if (typeof answer !== "string" || !answer.trim()) throw new Error("EMPTY");
  return answer.trim();
}
