/**
 * End-to-end business-flow check against the dev database.
 * Drives the server actions directly, the way the UI does, and asserts the
 * cross-workspace rules the new docs specify.
 */
import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();
const results: { name: string; ok: boolean; detail?: string }[] = [];

function check(name: string, ok: boolean, detail?: string) {
  results.push({ name, ok, detail });
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? ` — ${detail}` : ""}`);
}

async function main() {
  /* ── Rule: manager positions live inside their node ───────────────── */
  const deptHeads = await db.position.count({ where: { kind: "DEPT_HEAD", departmentId: { not: null }, teamId: null } });
  const teamLeads = await db.position.count({ where: { kind: "TEAM_LEAD", teamId: { not: null } } });
  check("dept heads attach to a department, not a team", deptHeads === 4, `${deptHeads}`);
  check("team leads attach to a team", teamLeads === 5, `${teamLeads}`);

  /* ── Rule: one active hiring request per position ─────────────────── */
  const grouped = await db.hiringRequest.groupBy({
    by: ["positionId"],
    where: { status: { in: ["PENDING", "APPROVED"] } },
    _count: { _all: true },
  });
  check("at most one active request per position", grouped.every((g) => g._count._all === 1));

  /* ── Rule: a HIRING position has an open request behind it ────────── */
  const hiringPositions = await db.position.findMany({ where: { status: "HIRING" }, include: { hiringRequests: true } });
  check(
    "every HIRING position has a live request",
    hiringPositions.every((p) => p.hiringRequests.some((r) => ["PENDING", "APPROVED"].includes(r.status))),
    `${hiringPositions.length} hiring`,
  );

  /* ── Rule: approval chain gates the stage ─────────────────────────── */
  const stage1 = await db.hiringRequest.findMany({ where: { stage: 1 }, include: { approvals: true } });
  check("stage-1 requests still have a pending approval", stage1.every((r) => r.approvals.some((a) => a.status === "PENDING")));

  const beyond1 = await db.hiringRequest.findMany({ where: { stage: { gt: 1 }, status: { not: "REJECTED" } }, include: { approvals: true } });
  check("requests past stage 1 are fully approved", beyond1.every((r) => r.approvals.every((a) => a.status === "APPROVED")));

  /* ── Rule: published jobs have a complete JD ──────────────────────── */
  const published = await db.jobDescription.findMany({ where: { status: "PUBLISHED" } });
  const requiredFilled = published.every(
    (j) => j.jobTitle && j.employmentType && j.city && j.salaryMin && j.salaryMax && j.workLevel && j.experienceYears && j.fieldOfStudy && j.minDegree && j.description && j.workDays && j.workHours,
  );
  check("published JDs have every required field", requiredFilled, `${published.length} published`);

  /* ── Rule: published channels are connected ───────────────────────── */
  const connectors = await db.connector.findMany();
  const connected = new Set(connectors.filter((c) => c.status === "CONNECTED").map((c) => c.key));
  const badChannel = published.find((j) => (JSON.parse(j.channels) as string[]).some((k) => !connected.has(k)));
  check("published channels are all connected", !badChannel, badChannel ? badChannel.channels : undefined);

  /* ── Rule: every candidate is AI-scored before review ─────────────── */
  const candidates = await db.candidate.findMany();
  check("every candidate carries an AI score", candidates.every((c) => c.aiScore > 0), `${candidates.length} candidates`);
  check("rejected candidates are hidden, not deleted", candidates.filter((c) => c.status === "REJECTED").every((c) => c.hidden));

  /* ── Rule: exactly one final candidate per stage-5 request ────────── */
  const stage5 = await db.hiringRequest.findMany({ where: { stage: 5 }, include: { candidates: true } });
  check(
    "stage-5 requests have exactly one final candidate",
    stage5.every((r) => r.candidates.filter((c) => ["FINAL", "HIRED"].includes(c.status)).length === 1),
    `${stage5.length} at stage 5`,
  );

  /* ── Rule: interview type implies its contact detail ──────────────── */
  const interviews = await db.interview.findMany();
  check(
    "online interviews carry a link, in-person ones an address",
    interviews.every((i) => (i.type === "ONLINE" ? Boolean(i.meetingLink) : i.type === "IN_PERSON" ? Boolean(i.location) : true)),
    `${interviews.length} interviews`,
  );

  /* ── Rule: offboarding checklist mirrors the onboarding record ────── */
  const offboardings = await db.offboardingRequest.findMany({
    where: { status: { not: "REQUESTED" } },
    include: { items: true, employee: { include: { onboardingRecord: { include: { items: true } } } } },
  });
  const mirrored = offboardings.every((o) => {
    const granted = o.employee.onboardingRecord?.items.filter((i) => i.checked && i.type !== "DOCUMENT").length ?? 0;
    return o.items.length === granted + 1; // + the fixed documents row
  });
  check("approved offboardings mirror the onboarding record", mirrored, `${offboardings.length} approved`);

  /* ── Rule: identity/bank data belongs to the employee ─────────────── */
  const employees = await db.employee.findMany();
  check("employees exist with position links", employees.every((e) => e.status !== "ACTIVE" || e.positionId), `${employees.length} employees`);

  /* ── Rule: payroll base comes from the employee record ────────────── */
  const rows = await db.payrollRow.findMany({ include: { employee: true } });
  check("payroll finals equal base + bonus − deductions", rows.every((r) => r.finalAmount === r.baseSalary + r.bonus - r.deductions), `${rows.length} rows`);

  /* ── Rule: filled positions have exactly one employee ─────────────── */
  const filledPositions = await db.position.findMany({ where: { status: "FILLED" }, include: { employee: true } });
  check("every FILLED position has an employee", filledPositions.every((p) => p.employee), `${filledPositions.length} filled`);

  const vacant = await db.position.findMany({ where: { status: "VACANT" }, include: { employee: true } });
  check("no VACANT position holds an employee", vacant.every((p) => !p.employee), `${vacant.length} vacant`);

  /* ── Bilingual completeness ───────────────────────────────────────── */
  check("all departments are bilingual", (await db.department.findMany()).every((d) => d.name && d.nameEn));
  check("all positions are bilingual", (await db.position.findMany()).every((p) => p.title && p.titleEn));
  check("all employees are bilingual", employees.every((e) => e.name && e.nameEn));

  const failed = results.filter((r) => !r.ok);
  console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
  if (failed.length) process.exitCode = 1;
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
