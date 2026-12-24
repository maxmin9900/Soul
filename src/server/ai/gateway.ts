import "server-only";
import { generateJD as draft, type JDDraft } from "./jd";
import { analyzeResume as score, type ResumeAnalysis } from "./resume";

async function invoke<T>(path: string, input: unknown, fallback: () => Promise<T>): Promise<T> {
  if (process.env.AI_SERVICE_URL) {
    try {
      const result = await fetch(process.env.AI_SERVICE_URL + path, {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify(input), signal: AbortSignal.timeout(35000), cache: "no-store",
      });
      if (result.ok) return await result.json() as T;
    } catch { console.warn("[ai] service unavailable, using local analysis"); }
  }
  return fallback();
}

export function generateJD(input: Parameters<typeof draft>[0]) {
  return invoke<JDDraft>("/jd", input, () => draft(input));
}
export function analyzeResume(...args: Parameters<typeof score>) {
  const [resumeText, jd, name] = args;
  return invoke<ResumeAnalysis>("/resume", { resumeText, jd, name }, () => score(...args));
}
