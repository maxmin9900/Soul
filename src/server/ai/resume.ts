import { askJson } from "./client";

export interface ResumeAnalysis {
  summary: string;
  summaryEn: string;
  score: number; // 0..100 overall fit
  match: number; // 0..100 skill match against the JD
  skills: string[];
  strengths: string[];
  risks: string[];
  experience: string;
  education: string;
}

export interface JDContext {
  jobTitle: string;
  department: string;
  description?: string | null;
  skills?: string[];
  experienceYears?: number | null;
  minDegree?: string | null;
}

/**
 * Every résumé is scored before a human looks at it (Talent PRD, Stage 03
 * Rule-01). Without an API key we fall back to a deterministic keyword scorer
 * so ranking still behaves sensibly in the demo.
 */
export async function analyzeResume(resumeText: string, jd: JDContext, name?: string): Promise<ResumeAnalysis> {
  const ai = await askJson<ResumeAnalysis>(
    "تو یک کارشناس ارشد جذب هستی که رزومه‌ها را با شرح شغل تطبیق می‌دهی. منصف و دقیق باش و از حدس‌های بی‌پایه پرهیز کن.",
    `شرح شغل:
عنوان: ${jd.jobTitle}
دپارتمان: ${jd.department}
شرح: ${jd.description ?? "—"}
مهارت‌های موردنیاز: ${(jd.skills ?? []).join("، ") || "—"}
حداقل سابقه: ${jd.experienceYears ?? "—"} سال
حداقل مدرک: ${jd.minDegree ?? "—"}

رزومه${name ? ` (${name})` : ""}:
${resumeText.slice(0, 6000)}

خروجی JSON:
{"summary":"۲ جمله فارسی","summaryEn":"2 sentences in English","score":0..100,"match":0..100,"skills":["..."],"strengths":["..."],"risks":["..."],"experience":"مثلاً ۵ سال","education":"..."}`,
    1800,
  );

  if (ai && typeof ai.score === "number") {
    return {
      summary: ai.summary ?? "",
      summaryEn: ai.summaryEn ?? ai.summary ?? "",
      score: clamp(ai.score),
      match: clamp(ai.match ?? ai.score),
      skills: arr(ai.skills),
      strengths: arr(ai.strengths),
      risks: arr(ai.risks),
      experience: ai.experience ?? "—",
      education: ai.education ?? "—",
    };
  }

  return mockAnalyze(resumeText, jd, name);
}

function clamp(n: number) {
  return Math.max(0, Math.min(100, Math.round(n)));
}

function arr(v: unknown): string[] {
  return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string").slice(0, 8) : [];
}

/** Keyword overlap against the JD — transparent and stable, good enough for a demo. */
export function mockAnalyze(resumeText: string, jd: JDContext, name?: string): ResumeAnalysis {
  const text = resumeText.toLowerCase();
  const required = (jd.skills ?? []).map((s) => s.toLowerCase());
  const hit = required.filter((s) => text.includes(s.toLowerCase()));
  const match = required.length ? clamp((hit.length / required.length) * 100) : 60;

  const yearMatch = resumeText.match(/(\d{1,2})\s*(?:سال|years?|yrs?)/i);
  const years = yearMatch ? Number(yearMatch[1]) : 0;
  const needed = jd.experienceYears ?? 3;
  const expScore = needed ? clamp((Math.min(years, needed * 2) / needed) * 60) : 50;

  const score = clamp(match * 0.6 + expScore * 0.4);

  const strengths: string[] = [];
  if (hit.length) strengths.push(`تطابق مهارتی: ${hit.slice(0, 4).join("، ")}`);
  if (years >= needed) strengths.push(`سابقه کافی (${years} سال)`);
  if (!strengths.length) strengths.push("قابل بررسی در مصاحبه اولیه");

  const risks: string[] = [];
  const missing = required.filter((s) => !hit.includes(s));
  if (missing.length) risks.push(`مهارت‌های پوشش‌داده‌نشده: ${missing.slice(0, 3).join("، ")}`);
  if (years && years < needed) risks.push(`سابقه کمتر از حد انتظار (${years} از ${needed} سال)`);

  return {
    summary: `${name ? `${name} — ` : ""}${years ? `${years} سال سابقه؛ ` : ""}تطابق مهارتی ${match}٪ با شرح شغل ${jd.jobTitle}.`,
    summaryEn: `${name ? `${name} — ` : ""}${years ? `${years} years of experience; ` : ""}${match}% skill match against the ${jd.jobTitle} description.`,
    score,
    match,
    skills: hit.slice(0, 8),
    strengths,
    risks,
    experience: years ? `${years} سال` : "—",
    education: /ارشد|master/i.test(resumeText) ? "کارشناسی ارشد" : /کارشناسی|bachelor/i.test(resumeText) ? "کارشناسی" : "—",
  };
}
