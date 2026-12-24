/**
 * The HR maturity assessment engine.
 *
 * ⚠ Everything here is a placeholder until the official 34000 standard and its
 * scoring structure are confirmed. The document is explicit about this
 * (Workspace Rule-01): the dimension list, the weights, the level thresholds
 * and the evidence-to-score formula below are our own working model, not the
 * standard's, so every number this produces is labelled as a draft in the UI.
 * When the official edition lands, this file is the only place that changes.
 */

export const DIMENSIONS = [
  "STRATEGY",
  "STRUCTURE",
  "RECRUITMENT",
  "ONBOARDING",
  "PERFORMANCE",
  "LEARNING",
  "COMPENSATION",
  "RETENTION",
  "HR_ANALYTICS",
] as const;

export type Dimension = (typeof DIMENSIONS)[number];

export const PROCESSES = [
  "RECRUITMENT",
  "ONBOARDING",
  "PERFORMANCE",
  "LEARNING",
  "CAREER",
  "COMPENSATION",
  "ENGAGEMENT",
  "RETENTION",
  "EXIT",
] as const;

export type ProcessKey = (typeof PROCESSES)[number];

/** Which HR processes feed each dimension (Epic 02, Rule-02). */
const DIMENSION_PROCESSES: Record<Dimension, ProcessKey[]> = {
  STRATEGY: ["PERFORMANCE", "ENGAGEMENT"],
  STRUCTURE: ["CAREER"],
  RECRUITMENT: ["RECRUITMENT"],
  ONBOARDING: ["ONBOARDING"],
  PERFORMANCE: ["PERFORMANCE"],
  LEARNING: ["LEARNING"],
  COMPENSATION: ["COMPENSATION"],
  RETENTION: ["RETENTION", "EXIT"],
  HR_ANALYTICS: [],
};

export interface EvidenceInput {
  process: string;
  policyExists: boolean;
  documented: boolean;
  executed: boolean;
  ownerName: string | null;
  frequency: string | null;
  lastExecution: Date | string | null;
  coverage: number;
  compliance: number;
  effectiveness: number;
}

/** One measured outcome, already computed by the KPI reporting layer. */
export interface KpiInput {
  key: string;
  dimension: Dimension;
  /** Normalised to 0..100, where 100 is good. */
  score: number;
  /** What to show the reader — already formatted. */
  display: string;
  label: string;
  labelEn: string;
}

/**
 * Evidence half of a dimension's score, 0..100.
 *
 * Four yes/no facts carry 10 points each — a process nobody owns and nobody
 * runs cannot be mature however good the numbers look — and the three
 * percentages carry the remaining 60.
 */
export function evidenceScore(e: EvidenceInput): number {
  const flags =
    (e.policyExists ? 10 : 0) +
    (e.documented ? 10 : 0) +
    (e.executed ? 10 : 0) +
    (e.ownerName?.trim() ? 10 : 0);
  const measured = (clamp(e.coverage) + clamp(e.compliance) + clamp(e.effectiveness)) * 0.2;
  return Math.round(flags + measured);
}

/** Evidence and KPIs weigh equally where both exist (Epic 02, Rule-02). */
export function dimensionScore(dimension: Dimension, evidence: EvidenceInput[], kpis: KpiInput[]): number {
  const wanted = DIMENSION_PROCESSES[dimension];
  const rows = evidence.filter((e) => wanted.includes(e.process as ProcessKey));
  const own = kpis.filter((k) => k.dimension === dimension);

  const ev = rows.length ? average(rows.map(evidenceScore)) : null;
  const kp = own.length ? average(own.map((k) => clamp(k.score))) : null;

  if (ev === null && kp === null) return 0;
  if (ev === null) return Math.round(kp!);
  if (kp === null) return Math.round(ev);
  return Math.round(ev * 0.5 + kp * 0.5);
}

/** Ten levels, so each is ten points of the overall score (Epic 02, Rule-03). */
export function levelOf(score: number): number {
  return Math.max(1, Math.min(10, Math.floor(clamp(score) / 10) + 1));
}

/** The next level up, unless the organization is already at the top. */
export function defaultTarget(level: number): number {
  return Math.min(10, level + 1);
}

/** Points still needed to cross into the target level. */
export function gapToLevel(score: number, targetLevel: number): number {
  const threshold = (targetLevel - 1) * 10;
  return Math.max(0, threshold - clamp(score));
}

export function overallScore(scores: Record<Dimension, number>): number {
  return Math.round(average(DIMENSIONS.map((d) => scores[d] ?? 0)));
}

/**
 * The dimensions furthest behind the rest (Epic 03, Rule-02): distance from
 * each dimension's score to the average of them all, largest first.
 */
export function topGaps(scores: Record<Dimension, number>, limit = 3) {
  const mean = overallScore(scores);
  return DIMENSIONS.map((dimension) => ({
    dimension,
    score: scores[dimension] ?? 0,
    behind: Math.max(0, mean - (scores[dimension] ?? 0)),
  }))
    .filter((g) => g.behind > 0)
    .sort((a, b) => b.behind - a.behind)
    .slice(0, limit);
}

/**
 * The language half of Epic 05: one sentence naming the single biggest
 * bottleneck, built from the numbers rather than asserted.
 */
export function insight(scores: Record<Dimension, number>, locale: "fa" | "en"): string | null {
  const gaps = topGaps(scores, 2);
  if (gaps.length === 0) return null;
  const [worst] = gaps;
  const name = dimensionName(worst.dimension, locale);
  const runnerUp = gaps[1] ? dimensionName(gaps[1].dimension, locale) : null;
  const mean = overallScore(scores);

  if (locale === "fa") {
    const behind = faNumber(worst.behind);
    return runnerUp
      ? `بزرگ‌ترین گلوگاه منابع انسانی سازمان، ${name} است — ${behind} واحد پایین‌تر از میانگین ${faNumber(mean)}٪؛ پس از آن ${runnerUp}.`
      : `بزرگ‌ترین گلوگاه منابع انسانی سازمان، ${name} است — ${behind} واحد پایین‌تر از میانگین ${faNumber(mean)}٪.`;
  }
  return runnerUp
    ? `The organization's biggest HR bottleneck is ${name} — ${worst.behind} points below the ${mean}% average, followed by ${runnerUp}.`
    : `The organization's biggest HR bottleneck is ${name} — ${worst.behind} points below the ${mean}% average.`;
}

/* ─────────────── Labels ─────────────── */

const DIMENSION_LABELS: Record<Dimension, { fa: string; en: string }> = {
  STRATEGY: { fa: "راهبرد", en: "Strategy" },
  STRUCTURE: { fa: "ساختار", en: "Structure" },
  RECRUITMENT: { fa: "جذب", en: "Recruitment" },
  ONBOARDING: { fa: "آنبوردینگ", en: "Onboarding" },
  PERFORMANCE: { fa: "عملکرد", en: "Performance" },
  LEARNING: { fa: "یادگیری", en: "Learning" },
  COMPENSATION: { fa: "جبران خدمات", en: "Compensation" },
  RETENTION: { fa: "نگهداشت", en: "Retention" },
  HR_ANALYTICS: { fa: "تحلیل منابع انسانی", en: "HR Analytics" },
};

const PROCESS_LABELS: Record<ProcessKey, { fa: string; en: string }> = {
  RECRUITMENT: { fa: "جذب", en: "Recruitment" },
  ONBOARDING: { fa: "آنبوردینگ", en: "Onboarding" },
  PERFORMANCE: { fa: "مدیریت عملکرد", en: "Performance" },
  LEARNING: { fa: "یادگیری و توسعه", en: "Learning" },
  CAREER: { fa: "مسیر شغلی", en: "Career" },
  COMPENSATION: { fa: "جبران خدمات", en: "Compensation" },
  ENGAGEMENT: { fa: "تعلق سازمانی", en: "Engagement" },
  RETENTION: { fa: "نگهداشت", en: "Retention" },
  EXIT: { fa: "خروج", en: "Exit" },
};

export function dimensionName(d: Dimension, locale: "fa" | "en") {
  return locale === "fa" ? DIMENSION_LABELS[d].fa : DIMENSION_LABELS[d].en;
}

export function processName(p: ProcessKey | string, locale: "fa" | "en") {
  const row = PROCESS_LABELS[p as ProcessKey];
  if (!row) return p;
  return locale === "fa" ? row.fa : row.en;
}

/** Which processes a dimension draws on — used by the drill-down. */
export function processesOf(d: Dimension): ProcessKey[] {
  return DIMENSION_PROCESSES[d];
}

/* ─────────────── Helpers ─────────────── */

function clamp(n: number) {
  return Math.max(0, Math.min(100, Number.isFinite(n) ? n : 0));
}

function average(values: number[]) {
  if (values.length === 0) return 0;
  return values.reduce((a, b) => a + b, 0) / values.length;
}

function faNumber(n: number) {
  return String(n).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[Number(d)]);
}
