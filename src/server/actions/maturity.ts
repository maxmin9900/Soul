"use server";

import { revalidatePath } from "next/cache";
import { validDate } from "@/lib/validation";
import { db } from "../db";
import { audit, requireSession } from "../auth";
import { DIMENSIONS, PROCESSES, levelOf, overallScore, type Dimension } from "@/lib/maturity";
import { getMaturity } from "../queries/maturity";

export type ActionResult = { ok: true } | { ok: false; error: string };
const OK = { ok: true } as const;
function fail(error: string): { ok: false; error: string } {
  return { ok: false, error };
}

/** Only the CEO and the HR manager own the assessment (Workspace Rule-03). */
async function requireOwner() {
  const user = await requireSession();
  if (user.role !== "CEO" && user.role !== "HR_MANAGER") return null;
  return user;
}

function refresh() {
  revalidatePath("/reports");
}

/**
 * Epic 01, Rule-02 — the one thing in this workspace that is keyed in rather
 * than read from somewhere else, because "does anyone actually run this?" is a
 * judgement, not a system event.
 */
export async function saveProcessEvidence(input: {
  process: string;
  policyExists: boolean;
  documented: boolean;
  executed: boolean;
  ownerName: string;
  frequency: string;
  lastExecution: string;
  coverage: number;
  compliance: number;
  effectiveness: number;
}): Promise<ActionResult> {
  const user = await requireOwner();
  if (!user) return fail("FORBIDDEN");
  if (!(PROCESSES as readonly string[]).includes(input.process)) return fail("UNKNOWN_PROCESS");

  if (input.lastExecution && !validDate(input.lastExecution)) return fail("MISSING_FIELDS");
  const data = {
    policyExists: input.policyExists,
    documented: input.documented,
    executed: input.executed,
    ownerName: input.ownerName.trim() || null,
    frequency: input.frequency.trim() || null,
    lastExecution: input.lastExecution ? new Date(input.lastExecution) : null,
    coverage: clampPercent(input.coverage),
    compliance: clampPercent(input.compliance),
    effectiveness: clampPercent(input.effectiveness),
    updatedByName: user.name,
  };

  await db.processEvidence.upsert({
    where: { process: input.process },
    create: { process: input.process, ...data },
    update: data,
  });
  await audit(user.userId, "maturity.evidence.save", "ProcessEvidence", input.process);
  refresh();
  return OK;
}

/**
 * Epic 05, Rule-01/02 — an action always comes off a gap, and always carries an
 * owner and a deadline. The dimension's score at this moment is kept as the
 * baseline so the next assessment can say whether it moved (Rule-04).
 */
export async function createMaturityAction(input: {
  dimension: string;
  recommendation: string;
  action: string;
  ownerName: string;
  deadline: string;
}): Promise<ActionResult> {
  const user = await requireOwner();
  if (!user) return fail("FORBIDDEN");
  if (!(DIMENSIONS as readonly string[]).includes(input.dimension)) return fail("UNKNOWN_DIMENSION");
  if (!input.recommendation.trim() || !input.action.trim()) return fail("MISSING_FIELDS");
  if (!input.ownerName.trim() || !validDate(input.deadline)) return fail("OWNER_AND_DEADLINE_REQUIRED");

  const board = await getMaturity(user);
  const baseline = board.dimensions.find((d) => d.dimension === input.dimension)?.score ?? 0;

  await db.maturityAction.create({
    data: {
      dimension: input.dimension,
      recommendation: input.recommendation.trim(),
      action: input.action.trim(),
      ownerName: input.ownerName.trim(),
      deadline: new Date(input.deadline),
      baselineScore: baseline,
      createdByName: user.name,
    },
  });
  await audit(user.userId, "maturity.action.create", "MaturityAction", null, { dimension: input.dimension });
  refresh();
  return OK;
}

/** Epic 05, Rule-03 — Not started → In progress → Done. */
export async function setActionStatus(id: string, status: "NOT_STARTED" | "IN_PROGRESS" | "DONE"): Promise<ActionResult> {
  const user = await requireOwner();
  if (!user) return fail("FORBIDDEN");

  await db.maturityAction.update({
    where: { id },
    data: { status, completedAt: status === "DONE" ? new Date() : null },
  });
  refresh();
  return OK;
}

export async function deleteMaturityAction(id: string): Promise<ActionResult> {
  const user = await requireOwner();
  if (!user) return fail("FORBIDDEN");
  await db.maturityAction.delete({ where: { id } });
  refresh();
  return OK;
}

/**
 * Freezes today's numbers. Every open action is pinned to the snapshot, which
 * is what makes "did the score improve?" answerable next time (Rule-04).
 */
export async function takeAssessment(): Promise<ActionResult> {
  const user = await requireOwner();
  if (!user) return fail("FORBIDDEN");

  const board = await getMaturity(user);
  const scores = {} as Record<Dimension, number>;
  for (const d of board.dimensions) scores[d.dimension] = d.score;
  const score = overallScore(scores);

  const snapshot = await db.maturityAssessment.create({
    data: {
      overallScore: score,
      overallLevel: levelOf(score),
      targetLevel: board.overall.targetLevel,
      scores: JSON.stringify(scores),
      takenByName: user.name,
    },
  });
  await db.maturityAction.updateMany({
    where: { assessmentId: null },
    data: { assessmentId: snapshot.id },
  });
  await audit(user.userId, "maturity.assessment.take", "MaturityAssessment", snapshot.id);
  refresh();
  return OK;
}

function clampPercent(n: number) {
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(100, Math.round(n)));
}
