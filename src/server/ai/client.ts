import Anthropic from "@anthropic-ai/sdk";

export const AI_MODEL = process.env.ANTHROPIC_MODEL || "claude-sonnet-4-6";

let client: Anthropic | null = null;

export function aiEnabled() {
  return Boolean(process.env.ANTHROPIC_API_KEY);
}

export function getAI(): Anthropic | null {
  if (!aiEnabled()) return null;
  if (!client) client = new Anthropic({ timeout: 30000, maxRetries: 0, apiKey: process.env.ANTHROPIC_API_KEY });
  return client;
}

/** Ask Claude for a JSON object matching `shapeHint`. Returns null if AI is disabled or parsing fails. */
export async function askJson<T>(system: string, user: string, maxTokens = 1500): Promise<T | null> {
  const ai = getAI();
  if (!ai) return null;
  try {
    const res = await ai.messages.create({
      model: AI_MODEL,
      max_tokens: maxTokens,
      system: `${system}\nپاسخ را فقط به‌صورت JSON معتبر بده، بدون متن اضافه یا code fence.`,
      messages: [{ role: "user", content: user }],
    });
    const text = res.content.filter((c) => c.type === "text").map((c) => (c as { text: string }).text).join("");
    const cleaned = text.trim().replace(/^```(?:json)?/i, "").replace(/```$/, "").trim();
    return JSON.parse(cleaned) as T;
  } catch {
    console.error("[ai] askJson failed");
    return null;
  }
}

export async function askText(system: string, user: string, maxTokens = 800): Promise<string | null> {
  const ai = getAI();
  if (!ai) return null;
  try {
    const res = await ai.messages.create({ model: AI_MODEL, max_tokens: maxTokens, system, messages: [{ role: "user", content: user }] });
    return res.content.filter((c) => c.type === "text").map((c) => (c as { text: string }).text).join("");
  } catch {
    console.error("[ai] askText failed");
    return null;
  }
}
