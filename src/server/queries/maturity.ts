import "server-only";
import { db } from "../db";
import type { SessionUser } from "@/lib/permissions";
import {
  DIMENSIONS,
  PROCESSES,
  dimensionScore,
  defaultTarget,
  evidenceScore,
  gapToLevel,
  insight,
  levelOf,
  overallScore,
  processesOf,
  topGaps,
  type Dimension,
  type EvidenceInput,
  type KpiInput,
} from "@/lib/maturity";
import { getReports, type ReportFilters } from "./reports";

export interface EvidenceRow extends EvidenceInput {
  id: string | null;
  lastExecution: string | null;
  updatedByName: string | null;
  score: number;
  recorded: boolean;
}

export interface ActionRow {
  id: string;
  dimension: Dimension;
  recommendation: string;
  action: string;
  ownerName: string;
  deadline: string;
  status: string;
  baselineScore: number;
  currentScore: number;
  /** Points the dimension has moved since the action was raised (Rule-04). */
  movement: number;
  completedAt: string | null;
  createdAt: string;
}

export interface MaturityBoard {
  /** Nothing here is official until the standard is confirmed (Rule-01). */
  draft: true;
  overall: { score: number; level: number; targetLevel: number; pointsToTarget: number };
  dimensions: { dimension: Dimension; score: number; level: number; kpis: KpiInput[]; processes: string[] }[];
  gaps: { dimension: Dimension; score: number; behind: number }[];
  insightFa: string | null;
  insightEn: string | null;
  evidence: EvidenceRow[];
  evidenceCoverage: { recorded: number; total: number };
  actions: ActionRow[];
  lastAssessment: { takenAt: string; overallScore: number; overallLevel: number } | null;
  previousScores: Partial<Record<Dimension, number>> | null;
  canManage: boolean;
}

/**
 * The organization/employee/outcome half of the model is read straight out of
 * the other workspaces, with no one keying anything in (Epic 01, Rule-01).
 * Process evidence is the exception, and comes from its own form.
 */
export async function getMaturity(user: SessionUser, filters: ReportFilters = {}): Promise<MaturityBoard> {
  const [reports, evidenceRows, actionRows, assessments] = await Promise.all([
    getReports(user, filters),
    db.processEvidence.findMany(),
    db.maturityAction.findMany({ orderBy: [{ status: "asc" }, { deadline: "asc" }] }),
    db.maturityAssessment.findMany({ orderBy: { takenAt: "desc" }, take: 1 }),
  ]);

  const kpis = buildKpis(reports);

  const byProcess = new Map(evidenceRows.map((e) => [e.process, e]));
  const evidence: EvidenceRow[] = PROCESSES.map((process) => {
    const row = byProcess.get(process);
    const base: EvidenceInput = {
      process,
      policyExists: row?.policyExists ?? false,
      documented: row?.documented ?? false,
      executed: row?.executed ?? false,
      ownerName: row?.ownerName ?? null,
      frequency: row?.frequency ?? null,
      lastExecution: row?.lastExecution ?? null,
      coverage: row?.coverage ?? 0,
      compliance: row?.compliance ?? 0,
      effectiveness: row?.effectiveness ?? 0,
    };
    return {
      ...base,
      id: row?.id ?? null,
      lastExecution: row?.lastExecution ? row.lastExecution.toISOString() : null,
      updatedByName: row?.updatedByName ?? null,
      score: row ? evidenceScore(base) : 0,
      recorded: Boolean(row),
    };
  });

  const scores = {} as Record<Dimension, number>;
  for (const d of DIMENSIONS) scores[d] = dimensionScore(d, evidence, kpis);

  const score = overallScore(scores);
  const level = levelOf(score);
  const targetLevel = defaultTarget(level);

  const previous = assessments[0] ? safeScores(assessments[0].scores) : null;

  return {
    draft: true,
    overall: { score, level, targetLevel, pointsToTarget: gapToLevel(score, targetLevel) },
    dimensions: DIMENSIONS.map((dimension) => ({
      dimension,
      score: scores[dimension],
      level: levelOf(scores[dimension]),
      kpis: kpis.filter((k) => k.dimension === dimension),
      processes: evidence.filter((e) => (processesOf(dimension) as string[]).includes(e.process)).map((e) => e.process),
    })),
    gaps: topGaps(scores),
    insightFa: insight(scores, "fa"),
    insightEn: insight(scores, "en"),
    evidence,
    evidenceCoverage: { recorded: evidence.filter((e) => e.recorded).length, total: evidence.length },
    actions: actionRows.map((a) => ({
      id: a.id,
      dimension: a.dimension as Dimension,
      recommendation: a.recommendation,
      action: a.action,
      ownerName: a.ownerName,
      deadline: a.deadline.toISOString(),
      status: a.status,
      baselineScore: a.baselineScore,
      currentScore: scores[a.dimension as Dimension] ?? 0,
      movement: (scores[a.dimension as Dimension] ?? 0) - a.baselineScore,
      completedAt: a.completedAt?.toISOString() ?? null,
      createdAt: a.createdAt.toISOString(),
    })),
    lastAssessment: assessments[0]
      ? {
          takenAt: assessments[0].takenAt.toISOString(),
          overallScore: assessments[0].overallScore,
          overallLevel: assessments[0].overallLevel,
        }
      : null,
    previousScores: previous,
    canManage: user.role === "CEO" || user.role === "HR_MANAGER",
  };
}

/* ─────────────── Outcome data (Epic 04 feeding Epic 02) ─────────────── */

type Reports = Awaited<ReturnType<typeof getReports>>;

/**
 * Every KPI here is already computed by the reporting layer; this only maps it
 * onto a dimension and normalises it to 0..100 so the engine can average it.
 * KPIs the system cannot yet measure (training hours, engagement, revenue per
 * employee) are deliberately absent rather than faked.
 */
function buildKpis(r: Reports): KpiInput[] {
  const out: KpiInput[] = [];

  const add = (
    key: string,
    dimension: Dimension,
    score: number,
    display: string,
    label: string,
    labelEn: string,
  ) => out.push({ key, dimension, score, display, label, labelEn });

  /* Recruitment */
  if (r.talent.timeToHireDays !== null) {
    // 60 days scores zero, same-day scores full.
    add(
      "timeToHire",
      "RECRUITMENT",
      100 - Math.min(100, (r.talent.timeToHireDays / 60) * 100),
      `${r.talent.timeToHireDays} d`,
      "زمان تا استخدام",
      "Time to hire",
    );
  }
  add("offerAcceptance", "RECRUITMENT", r.talent.offerAcceptance, `${r.talent.offerAcceptance}%`, "پذیرش پیشنهاد", "Offer acceptance");
  add("aiScreening", "RECRUITMENT", r.talent.avgAiScore, `${r.talent.avgAiScore}%`, "میانگین امتیاز غربالگری", "Average screening score");

  /* Onboarding */
  add(
    "onboardingCompletion",
    "ONBOARDING",
    r.people.onboarding.completionRate,
    `${r.people.onboarding.completionRate}%`,
    "تکمیل آنبوردینگ",
    "Onboarding completion",
  );
  if (r.people.onboarding.avgTimeToProductive !== null) {
    add(
      "timeToProductivity",
      "ONBOARDING",
      100 - Math.min(100, (r.people.onboarding.avgTimeToProductive / 90) * 100),
      `${r.people.onboarding.avgTimeToProductive} d`,
      "زمان تا بهره‌وری",
      "Time to productivity",
    );
  }

  /* Structure */
  add("vacancyRate", "STRUCTURE", 100 - r.org.vacancyRate, `${r.org.vacancyRate}%`, "نرخ جایگاه خالی", "Vacancy rate");
  add(
    "spanOfControl",
    "STRUCTURE",
    // A span of 5–8 reports per manager is the band we treat as healthy.
    spanScore(r.org.spanOfControl),
    String(r.org.spanOfControl),
    "حیطه نظارت",
    "Span of control",
  );

  /* Retention */
  add("turnover", "RETENTION", 100 - Math.min(100, r.people.turnover), `${r.people.turnover}%`, "نرخ خروج", "Turnover rate");
  if (r.people.avgTenureDays !== null) {
    add(
      "tenure",
      "RETENTION",
      Math.min(100, (r.people.avgTenureDays / 1095) * 100),
      `${Math.round(r.people.avgTenureDays / 30)} mo`,
      "میانگین سابقه",
      "Average tenure",
    );
  }

  /* Compensation */
  add(
    "payrollSettled",
    "COMPENSATION",
    r.payroll.total > 0 ? Math.round(((r.payroll.total - r.payroll.outstanding) / r.payroll.total) * 100) : 0,
    `${r.payroll.total > 0 ? Math.round(((r.payroll.total - r.payroll.outstanding) / r.payroll.total) * 100) : 0}%`,
    "تسویه حقوق دوره",
    "Payroll settled",
  );

  /* HR analytics — how complete the system's own record is */
  add("profileCompletion", "HR_ANALYTICS", r.ess.profileCompletion, `${r.ess.profileCompletion}%`, "تکمیل پروفایل کارکنان", "Employee profile completion");
  add("announcementReach", "HR_ANALYTICS", r.ess.announcementReadRate, `${r.ess.announcementReadRate}%`, "نرخ مطالعه اطلاعیه‌ها", "Announcement read rate");

  /* Performance — only the reporting habit is measurable today */
  if (r.people.active > 0) {
    const reporting = Math.min(100, Math.round((r.ess.employeesReporting / r.people.active) * 100));
    add("workReporting", "PERFORMANCE", reporting, `${reporting}%`, "ارسال گزارش کار", "Work reporting rate");
  }

  return out;
}

function spanScore(span: number) {
  if (span <= 0) return 0;
  if (span >= 5 && span <= 8) return 100;
  const distance = span < 5 ? 5 - span : span - 8;
  return Math.max(0, 100 - distance * 15);
}

function safeScores(json: string): Partial<Record<Dimension, number>> | null {
  try {
    const parsed = JSON.parse(json) as Partial<Record<Dimension, number>>;
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch {
    return null;
  }
}
