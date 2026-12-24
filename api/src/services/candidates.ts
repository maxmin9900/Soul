import type { Prisma } from "@prisma/client";
import { assertDepartmentScope } from "../scope";
import { db } from "../db";
import { conflict, notFound, unprocessable } from "../errors";
import { audit } from "../audit";
import type { Principal } from "../auth/principal";

/**
 * Keyword-overlap scoring against the published job description. The web app
 * uses Claude when a key is configured; the API stays deterministic so an
 * inbound portal request never depends on an outbound AI call.
 */
export interface Scored {
  summary: string;
  summaryEn: string;
  score: number;
  match: number;
  skills: string[];
  strengths: string[];
  risks: string[];
  experience: string | null;
  education: string | null;
}

function clamp(n: number) {
  return Math.max(0, Math.min(100, Math.round(n)));
}

export function scoreResume(
  resumeText: string,
  jd: { skills: string[]; experienceYears: number | null; jobTitle: string | null },
  name: string,
): Scored {
  const text = resumeText.toLowerCase();
  const required = jd.skills.map((s) => s.toLowerCase());
  const hit = required.filter((s) => text.includes(s));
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
    summary: `${name} — ${years ? `${years} سال سابقه؛ ` : ""}تطابق ${match}٪ با ${jd.jobTitle ?? "شرح شغل"}.`,
    summaryEn: `${name} — ${years ? `${years} years of experience; ` : ""}${match}% match against ${jd.jobTitle ?? "the job description"}.`,
    score,
    match,
    skills: hit.slice(0, 8),
    strengths,
    risks,
    experience: years ? `${years} سال` : null,
    education: /ارشد|master/i.test(resumeText) ? "کارشناسی ارشد" : /کارشناسی|bachelor/i.test(resumeText) ? "کارشناسی" : null,
  };
}

export interface IntakeInput {
  requestId?: string;
  positionId?: string;
  name: string;
  nameEn?: string;
  email: string;
  phone?: string;
  source?: string;
  resumeText: string;
}

/**
 * The door a job portal knocks on. Résumés are only accepted against a
 * published job (Talent PRD, Stage 02 Rule-04/05) and are scored before any
 * human sees them (Stage 03, Rule-01).
 */
export async function intakeCandidate(me: Principal, input: IntakeInput) {
  const request = input.requestId
    ? await db.hiringRequest.findUnique({ where: { id: input.requestId }, include: { jobDescription: true } })
    : input.positionId
      ? await db.hiringRequest.findFirst({
          where: { positionId: input.positionId, status: { in: ["PENDING", "APPROVED"] } },
          orderBy: { createdAt: "desc" },
          include: { jobDescription: true },
        })
      : null;

  if (!request) throw notFound("No open hiring request for that position.");
  assertDepartmentScope(me, request.departmentId);
  if (request.status !== "APPROVED" || request.stage !== 3 || request.jobDescription?.status !== "PUBLISHED") {
    throw conflict("This job is not published, so it cannot accept résumés yet.");
  }

  const duplicate = await db.candidate.findFirst({
    where: { requestId: request.id, email: input.email.toLowerCase() },
    select: { id: true },
  });
  // Rule-04: one candidate enters a given position's pipeline once.
  if (duplicate) throw conflict("This candidate has already applied to that position.");

  if (input.resumeText.trim().length < 30) throw unprocessable("resumeText is too short to evaluate.");

  let skills: string[] = [];
  try {
    skills = JSON.parse(request.jobDescription.skills ?? "[]") as string[];
  } catch {
    skills = [];
  }

  const context = {
    skills,
    experienceYears: request.jobDescription.experienceYears,
    jobTitle: request.jobDescription.jobTitle,
  };
  let scored = scoreResume(input.resumeText, context, input.name);
  if (process.env.AI_SERVICE_URL) {
    try {
      const res = await fetch(process.env.AI_SERVICE_URL + "/resume", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ resumeText: input.resumeText, name: input.name,
          jd: { ...context, jobTitle: request.positionTitle, department: request.departmentName, description: request.jobDescription.description } }),
        signal: AbortSignal.timeout(35000),
      });
      if (res.ok) scored = await res.json() as Scored;
    } catch { console.warn("[ai] using local scoring"); }
  }

  const data: Prisma.CandidateCreateInput = {
    request: { connect: { id: request.id } },
    name: input.name.trim(),
    nameEn: (input.nameEn ?? input.name).trim(),
    email: input.email.trim().toLowerCase(),
    phone: input.phone?.trim() ?? null,
    source: input.source ?? "api",
    resumeText: input.resumeText,
    resumeSummary: scored.summary,
    resumeSummaryEn: scored.summaryEn,
    aiScore: scored.score,
    aiMatch: scored.match,
    aiStrengths: JSON.stringify(scored.strengths),
    aiRisks: JSON.stringify(scored.risks),
    skills: JSON.stringify(scored.skills),
    experience: scored.experience,
    education: scored.education,
    status: "RANKED",
    events: {
      create: {
        type: "AI_SCREENING",
        title: `ارزیابی خودکار — ${scored.score}٪`,
        titleEn: `Automated screening — ${scored.score}%`,
        actor: me.label,
      },
    },
  };

  const candidate = await db.candidate.create({ data });

  await db.activity.create({
    data: {
      requestId: request.id,
      type: "CANDIDATE_RECEIVED",
      message: `رزومه ${candidate.name} از ${candidate.source} دریافت و ارزیابی شد`,
      messageEn: `Résumé from ${candidate.nameEn} received via ${candidate.source} and scored`,
      actor: me.label,
    },
  });
  await audit(me, "candidate.intake", "Candidate", candidate.id, { source: candidate.source, requestId: request.id });

  return candidate;
}

/** Select or reject a candidate — the same decision the Stage 03 hub makes. */
export async function decideCandidate(me: Principal, candidateId: string, decision: "SELECT" | "REJECT") {
  const candidate = await db.candidate.findUnique({ where: { id: candidateId }, include: { request: true } });
  if (!candidate) throw notFound("No such candidate.");

  assertDepartmentScope(me, candidate.request.departmentId);
  if (candidate.request.status !== "APPROVED" || candidate.request.stage !== 3) throw conflict("Screening is closed.");
  const next =
    decision === "SELECT"
      ? { status: "SELECTED", hidden: false, fa: "برای مرحله مصاحبه انتخاب شد", en: "Selected for interviews" }
      : { status: "REJECTED", hidden: true, fa: "رد شد", en: "Rejected" };

  const updated = await db.candidate.update({
    where: { id: candidateId },
    data: {
      status: next.status,
      hidden: next.hidden,
      events: { create: { type: decision, title: next.fa, titleEn: next.en, actor: me.label } },
    },
  });
  await audit(me, "candidate.decide", "Candidate", candidateId, { decision });
  return updated;
}
