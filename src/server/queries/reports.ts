import "server-only";
import { db } from "../db";
import { departmentScope, type SessionUser } from "@/lib/permissions";
import { daysBetween, pct } from "@/lib/utils";

export interface ReportFilters {
  departmentId?: string;
  range?: "ALL" | "30" | "90" | "YEAR";
}

export interface ReportsData {
  filters: { departments: { id: string; name: string; nameEn: string }[] };
  org: {
    departments: number;
    headcount: number;
    positions: { total: number; filled: number; hiring: number; vacant: number };
    vacancyRate: number;
    managerRatio: string;
    spanOfControl: number;
    byDepartment: { name: string; nameEn: string; color: string; headcount: number; positions: number }[];
    structureChanges: { action: string; at: string }[];
  };
  talent: {
    requests: number;
    funnel: { stage: string; stageEn: string; count: number }[];
    timeToHireDays: number | null;
    timeToFillDays: number | null;
    candidates: number;
    avgAiScore: number;
    bySource: { source: string; count: number; avgScore: number }[];
    conversion: { from: string; rate: number }[];
    rejectionRate: number;
    offerAcceptance: number;
    pipelineNow: { stage: number; count: number }[];
    bottleneck: { stage: number; days: number } | null;
    byDepartment: { name: string; nameEn: string; hires: number; open: number }[];
  };
  people: {
    active: number;
    offboarding: number;
    settled: number;
    newHires: number;
    turnover: number;
    avgTenureDays: number | null;
    contractsExpiring: { name: string; nameEn: string; endDate: string }[];
    onboarding: { inProgress: number; completed: number; completionRate: number; avgDays: number | null; avgTimeToProductive: number | null };
    offboardingStats: { total: number; resignation: number; hrDirect: number; assetReturn: number; accessRevocation: number };
  };
  payroll: {
    total: number;
    average: number;
    outstanding: number;
    bonus: number;
    deductions: number;
    byDepartment: { name: string; nameEn: string; total: number; headcount: number }[];
    distribution: { band: string; count: number }[];
    trend: { period: string; total: number; headcount: number }[];
  };
  ess: {
    profileCompletion: number;
    missingDocuments: { name: string; nameEn: string; missing: string[] }[];
    announcementReadRate: number;
    workReports: number;
    employeesReporting: number;
  };
}

function rangeStart(range?: string) {
  const now = Date.now();
  if (range === "30") return new Date(now - 30 * 86400000);
  if (range === "90") return new Date(now - 90 * 86400000);
  if (range === "YEAR") return new Date(new Date().getFullYear(), 0, 1);
  return null;
}

export async function getReports(user: SessionUser, filters: ReportFilters): Promise<ReportsData> {
  const scope = departmentScope(user);
  const departmentId = scope ?? filters.departmentId ?? undefined;
  const since = rangeStart(filters.range);

  const deptWhere = departmentId ? { id: departmentId } : {};
  const employeeDeptWhere = departmentId
    ? { OR: [{ position: { departmentId } }, { position: { team: { departmentId } } }] }
    : {};

  const [departments, positions, employees, requests, offers, onboardings, offboardings, payrollPeriods, announcements, reads, workReports, audits] =
    await Promise.all([
      db.department.findMany({ where: deptWhere, orderBy: { sortOrder: "asc" }, include: { teams: { include: { positions: true } }, positions: true } }),
      db.position.findMany({
        where: departmentId ? { OR: [{ departmentId }, { team: { departmentId } }] } : {},
        include: { employee: { select: { id: true } } },
      }),
      db.employee.findMany({ where: employeeDeptWhere, include: { position: { include: { department: true, team: { include: { department: true } } } } } }),
      db.hiringRequest.findMany({
        where: { ...(departmentId ? { departmentId } : {}), ...(since ? { requestDate: { gte: since } } : {}) },
        include: { candidates: true, offer: true, jobDescription: true },
      }),
      db.offer.findMany({}),
      db.onboardingRecord.findMany({ include: { items: true } }),
      db.offboardingRequest.findMany({ include: { items: true } }),
      db.payrollPeriod.findMany({ orderBy: [{ year: "asc" }, { month: "asc" }], include: { rows: { include: { employee: { include: { position: { include: { department: true, team: { include: { department: true } } } } } } } } } }),
      db.announcement.count(),
      db.announcementRead.count(),
      db.workReport.findMany({ where: since ? { createdAt: { gte: since } } : {} }),
      db.auditLog.findMany({
        where: { entityType: { in: ["Department", "Team", "Position"] }, ...(since ? { createdAt: { gte: since } } : {}) },
        orderBy: { createdAt: "desc" },
        take: 20,
      }),
    ]);

  /* ── Organization ─────────────────────────────── */
  const filled = positions.filter((p) => p.status === "FILLED").length;
  const hiring = positions.filter((p) => p.status === "HIRING").length;
  const vacant = positions.filter((p) => p.status === "VACANT").length;
  const managers = positions.filter((p) => p.kind !== "MEMBER").length;
  const members = positions.filter((p) => p.kind === "MEMBER").length;

  const org: ReportsData["org"] = {
    departments: departments.length,
    headcount: employees.filter((e) => e.status === "ACTIVE").length,
    positions: { total: positions.length, filled, hiring, vacant },
    vacancyRate: pct(vacant, positions.length),
    managerRatio: managers ? `1 : ${Math.round(members / managers)}` : "—",
    spanOfControl: managers ? Math.round((members / managers) * 10) / 10 : 0,
    byDepartment: departments.map((d) => {
      const all = [...d.positions, ...d.teams.flatMap((tm) => tm.positions)];
      return {
        name: d.name,
        nameEn: d.nameEn,
        color: d.color,
        headcount: all.filter((p) => p.status === "FILLED").length,
        positions: all.length,
      };
    }),
    structureChanges: audits.map((a) => ({ action: a.action, at: a.createdAt.toISOString() })),
  };

  /* ── Talent ───────────────────────────────────── */
  const closed = requests.filter((r) => r.status === "CLOSED" && r.closedAt);
  const timeToHire = closed.length
    ? Math.round(closed.reduce((s, r) => s + daysBetween(r.requestDate, r.closedAt!), 0) / closed.length)
    : null;

  const allCandidates = requests.flatMap((r) => r.candidates);
  const reachedInterview = allCandidates.filter((c) => ["IN_INTERVIEW", "FINAL", "HIRED"].includes(c.status)).length;
  const reachedOffer = allCandidates.filter((c) => ["FINAL", "HIRED"].includes(c.status)).length;
  const rejected = allCandidates.filter((c) => c.status === "REJECTED").length;
  const selected = allCandidates.filter((c) => c.status !== "NEW").length;

  const sources = new Map<string, { count: number; score: number }>();
  for (const c of allCandidates) {
    const entry = sources.get(c.source) ?? { count: 0, score: 0 };
    entry.count += 1;
    entry.score += c.aiScore;
    sources.set(c.source, entry);
  }

  // Where requests are sitting right now, and which stage they linger in.
  const pipelineNow = [1, 2, 3, 4, 5].map((stage) => ({
    stage,
    count: requests.filter((r) => r.stage === stage && ["PENDING", "APPROVED"].includes(r.status)).length,
  }));
  const dwell = pipelineNow
    .map(({ stage }) => {
      const inStage = requests.filter((r) => r.stage === stage && ["PENDING", "APPROVED"].includes(r.status));
      if (inStage.length === 0) return { stage, days: 0 };
      return { stage, days: Math.round(inStage.reduce((s, r) => s + daysBetween(r.requestDate, new Date()), 0) / inStage.length) };
    })
    .sort((a, b) => b.days - a.days);

  const talent: ReportsData["talent"] = {
    requests: requests.length,
    funnel: [
      { stage: "درخواست", stageEn: "Requests", count: requests.length },
      { stage: "آگهی منتشرشده", stageEn: "Published", count: requests.filter((r) => r.jobDescription?.status === "PUBLISHED").length },
      { stage: "متقاضی", stageEn: "Candidates", count: allCandidates.length },
      { stage: "مصاحبه", stageEn: "Interviewed", count: reachedInterview },
      { stage: "پیشنهاد", stageEn: "Offers", count: reachedOffer },
      { stage: "استخدام", stageEn: "Hired", count: allCandidates.filter((c) => c.status === "HIRED").length },
    ],
    timeToHireDays: timeToHire,
    timeToFillDays: timeToHire,
    candidates: allCandidates.length,
    avgAiScore: allCandidates.length ? Math.round(allCandidates.reduce((s, c) => s + c.aiScore, 0) / allCandidates.length) : 0,
    bySource: [...sources.entries()].map(([source, v]) => ({ source, count: v.count, avgScore: Math.round(v.score / v.count) })),
    conversion: [
      { from: "screening→interview", rate: pct(reachedInterview, allCandidates.length) },
      { from: "interview→offer", rate: pct(reachedOffer, reachedInterview) },
    ],
    rejectionRate: pct(rejected, selected || allCandidates.length),
    offerAcceptance: pct(offers.filter((o) => o.status === "SIGNED").length, offers.length),
    pipelineNow,
    bottleneck: dwell[0]?.days ? dwell[0] : null,
    byDepartment: departments.map((d) => ({
      name: d.name,
      nameEn: d.nameEn,
      hires: requests.filter((r) => r.departmentId === d.id && r.status === "CLOSED").length,
      open: requests.filter((r) => r.departmentId === d.id && ["PENDING", "APPROVED"].includes(r.status)).length,
    })),
  };

  /* ── People ───────────────────────────────────── */
  const activeEmployees = employees.filter((e) => e.status === "ACTIVE");
  const newHires = employees.filter((e) => e.startDate && (!since || e.startDate >= since)).length;
  const exits = offboardings.filter((o) => !since || o.requestDate >= since);
  const tenures = activeEmployees.filter((e) => e.startDate).map((e) => daysBetween(e.startDate!, new Date()));
  const completedOnboarding = onboardings.filter((o) => o.status === "COMPLETED");
  const allOffItems = offboardings.flatMap((o) => o.items);

  const people: ReportsData["people"] = {
    active: activeEmployees.length,
    offboarding: offboardings.filter((o) => o.status !== "SETTLEMENT").length,
    settled: offboardings.filter((o) => o.status === "SETTLEMENT").length,
    newHires,
    turnover: pct(exits.length, activeEmployees.length + exits.length),
    avgTenureDays: tenures.length ? Math.round(tenures.reduce((a, b) => a + b, 0) / tenures.length) : null,
    contractsExpiring: employees
      .filter((e) => e.contractEndDate && e.contractEndDate.getTime() < Date.now() + 60 * 86400000 && e.status === "ACTIVE")
      .map((e) => ({ name: e.name, nameEn: e.nameEn, endDate: e.contractEndDate!.toISOString() })),
    onboarding: {
      inProgress: onboardings.filter((o) => o.status === "IN_PROGRESS").length,
      completed: completedOnboarding.length,
      completionRate: pct(completedOnboarding.length, onboardings.length),
      avgDays: completedOnboarding.length
        ? Math.round(completedOnboarding.reduce((s, o) => s + daysBetween(o.startedAt, o.completedAt!), 0) / completedOnboarding.length)
        : null,
      avgTimeToProductive: completedOnboarding.length
        ? Math.round(completedOnboarding.reduce((s, o) => s + daysBetween(o.startedAt, o.completedAt!), 0) / completedOnboarding.length)
        : null,
    },
    offboardingStats: {
      total: offboardings.length,
      resignation: offboardings.filter((o) => o.source === "RESIGNATION").length,
      hrDirect: offboardings.filter((o) => o.source === "HR_DIRECT").length,
      assetReturn: pct(allOffItems.filter((i) => i.type === "EQUIPMENT" && i.checked).length, allOffItems.filter((i) => i.type === "EQUIPMENT").length),
      accessRevocation: pct(allOffItems.filter((i) => i.type === "SYSTEM" && i.checked).length, allOffItems.filter((i) => i.type === "SYSTEM").length),
    },
  };

  /* ── Payroll ──────────────────────────────────── */
  const latest = payrollPeriods[payrollPeriods.length - 1];
  const latestRows = latest?.rows ?? [];
  const byDept = new Map<string, { name: string; nameEn: string; total: number; headcount: number }>();
  for (const row of latestRows) {
    const d = row.employee.position?.department ?? row.employee.position?.team?.department ?? null;
    const key = d?.id ?? "—";
    const entry = byDept.get(key) ?? { name: d?.name ?? "—", nameEn: d?.nameEn ?? "—", total: 0, headcount: 0 };
    entry.total += row.finalAmount;
    entry.headcount += 1;
    byDept.set(key, entry);
  }

  const bands = [
    { band: "< 60M", min: 0, max: 60_000_000 },
    { band: "60–90M", min: 60_000_000, max: 90_000_000 },
    { band: "90–130M", min: 90_000_000, max: 130_000_000 },
    { band: "> 130M", min: 130_000_000, max: Number.MAX_SAFE_INTEGER },
  ];

  const payroll: ReportsData["payroll"] = {
    total: latestRows.reduce((s, r) => s + r.finalAmount, 0),
    average: latestRows.length ? Math.round(latestRows.reduce((s, r) => s + r.finalAmount, 0) / latestRows.length) : 0,
    outstanding: latestRows.filter((r) => r.status !== "PAID").reduce((s, r) => s + r.finalAmount, 0),
    bonus: latestRows.reduce((s, r) => s + r.bonus, 0),
    deductions: latestRows.reduce((s, r) => s + r.deductions, 0),
    byDepartment: [...byDept.values()].sort((a, b) => b.total - a.total),
    distribution: bands.map((b) => ({ band: b.band, count: latestRows.filter((r) => r.baseSalary >= b.min && r.baseSalary < b.max).length })),
    trend: payrollPeriods.map((p) => ({
      period: p.label,
      total: p.rows.reduce((s, r) => s + r.finalAmount, 0),
      headcount: p.rows.length,
    })),
  };

  /* ── Self-service engagement ──────────────────── */
  const complete = employees.filter((e) => e.nationalId && e.phone && e.bankAccount && e.sheba);
  const ess: ReportsData["ess"] = {
    profileCompletion: pct(complete.length, employees.length),
    missingDocuments: employees
      .filter((e) => !(e.nationalId && e.phone && e.bankAccount && e.sheba))
      .slice(0, 12)
      .map((e) => ({
        name: e.name,
        nameEn: e.nameEn,
        missing: [
          !e.nationalId ? "nationalId" : null,
          !e.phone ? "phone" : null,
          !e.bankAccount ? "bankAccount" : null,
          !e.sheba ? "sheba" : null,
        ].filter((x): x is string => Boolean(x)),
      })),
    announcementReadRate: announcements && employees.length ? pct(reads, announcements * employees.length) : 0,
    workReports: workReports.length,
    employeesReporting: new Set(workReports.map((w) => w.employeeId)).size,
  };

  return {
    filters: { departments: departments.map((d) => ({ id: d.id, name: d.name, nameEn: d.nameEn })) },
    org,
    talent,
    people,
    payroll,
    ess,
  };
}
