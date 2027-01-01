import "server-only";
import { requiredJD as JD_REQUIRED, missingJD } from "@/lib/validation";
import { db } from "../db";
import { departmentScope, type SessionUser } from "@/lib/permissions";
import { parseJson } from "@/lib/utils";

export const STAGE_COUNT = 5;

export interface ApprovalRow {
  id: string;
  role: string;
  order: number;
  status: "PENDING" | "APPROVED" | "REJECTED";
  actorName: string | null;
  note: string | null;
  decidedAt: string | null;
}

export interface CandidateRow {
  id: string;
  name: string;
  nameEn: string;
  email: string;
  phone: string | null;
  source: string;
  aiScore: number;
  aiMatch: number;
  skills: string[];
  strengths: string[];
  risks: string[];
  resumeSummary: string | null;
  resumeSummaryEn: string | null;
  resumeText: string | null;
  experience: string | null;
  education: string | null;
  status: string;
  hidden: boolean;
  events: { id: string; title: string; titleEn: string; detail:string|null; actor: string | null; createdAt: string }[];
  tasks: { id: string; title: string; done: boolean }[];
}

export interface InterviewRow {
  updatedAt:string;
  id: string;
  candidateId: string;
  candidateName: string;
  candidateNameEn: string;
  stageName: string;
  type: string;
  interviewerId: string|null;
  interviewer: string;
  date: string;
  startTime: string;
  endTime: string | null;
  location: string | null;
  meetingLink: string | null;
  status: string;
  notifiedAt: string | null;
  result: string | null;
  score: number | null;
  strengths: string | null;
  weaknesses: string | null;
  notes: string | null;
}

export interface JDRow {
  id: string;
  jobTitle: string | null;
  employmentType: string | null;
  gender: string | null;
  ageMin: number | null;
  ageMax: number | null;
  city: string | null;
  address: string | null;
  salaryMin: number | null;
  salaryMax: number | null;
  workLevel: string | null;
  experienceYears: number | null;
  fieldOfStudy: string | null;
  minDegree: string | null;
  description: string | null;
  workDays: string | null;
  workHours: string | null;
  startDeadline: string | null;
  militaryStatus: string | null;
  skills: string[];
  status: string;
  channels: string[];
  publishedAt: string | null;
  /** Which of the required fields are still blank — drives the Next Action line. */
  missing: string[];
  completion: number;
}

export interface RequestRow {
  id: string;
  code: string;
  positionId: string;
  positionTitle: string;
  positionTitleEn: string;
  departmentName: string;
  departmentNameEn: string;
  departmentId: string | null;
  teamName: string | null;
  teamNameEn: string | null;
  employmentLevel: string | null;
  employmentType: string | null;
  reason: string;
  salaryRange: string | null;
  priority: string;
  stage: number;
  status: string;
  requestedByName: string;
  requestedByNameEn: string;
  hiringOwnerId: string | null;
  hiringOwnerName: string | null;
  hiringOwnerNameEn: string | null;
  requestDate: string;
  cancelReason: string | null;
  approvals: ApprovalRow[];
  jd: JDRow | null;
  candidates: CandidateRow[];
  interviews: InterviewRow[];
  offer: {
    id: string;
    candidateId: string;
    candidateName: string;
    candidateNameEn: string;
    salary: number;
    probationSalary: number;
    probationMonths: number;
    benefits: string | null;
    startDate: string;
    contractMonths: number;
    contractType: string;
    status: string;
  } | null;
  activities: { id: string; type: string; message: string; messageEn: string; actor: string | null; createdAt: string }[];
}

export interface TalentBoard {
  requests: RequestRow[];
  stats: { active: number; pendingApproval: number; candidates: number; completed: number };
  approvalRoles: string[];
  connectors: { key: string; name: string; nameEn: string; status: string; category: string }[];
  interviewers: { id: string; name: string; nameEn: string }[];
}

/** Required JD fields — publishing is blocked until all of them are filled (Stage 02, Rule-02). */

function shapeJD(jd: {
  id: string; jobTitle: string | null; employmentType: string | null; gender: string | null;
  ageMin: number | null; ageMax: number | null; city: string | null; address: string | null;
  salaryMin: number | null; salaryMax: number | null; workLevel: string | null;
  experienceYears: number | null; fieldOfStudy: string | null; minDegree: string | null;
  description: string | null; workDays: string | null; workHours: string | null;
  startDeadline: Date | null; militaryStatus: string | null; skills: string | null;
  status: string; channels: string; publishedAt: Date | null;
}): JDRow {
  const row: JDRow = {
    id: jd.id,
    jobTitle: jd.jobTitle,
    employmentType: jd.employmentType,
    gender: jd.gender,
    ageMin: jd.ageMin,
    ageMax: jd.ageMax,
    city: jd.city,
    address: jd.address,
    salaryMin: jd.salaryMin,
    salaryMax: jd.salaryMax,
    workLevel: jd.workLevel,
    experienceYears: jd.experienceYears,
    fieldOfStudy: jd.fieldOfStudy,
    minDegree: jd.minDegree,
    description: jd.description,
    workDays: jd.workDays,
    workHours: jd.workHours,
    startDeadline: jd.startDeadline?.toISOString() ?? null,
    militaryStatus: jd.militaryStatus,
    skills: parseJson<string[]>(jd.skills, []),
    status: jd.status,
    channels: parseJson<string[]>(jd.channels, []),
    publishedAt: jd.publishedAt?.toISOString() ?? null,
    missing: [],
    completion: 0,
  };
  const missing = missingJD(row);
  row.missing = missing;
  row.completion = Math.round(((JD_REQUIRED.length - missing.length) / JD_REQUIRED.length) * 100);
  return row;
}

export async function getTalentBoard(user: SessionUser): Promise<TalentBoard> {
  const scope = departmentScope(user);

  const where = scope ? { departmentId: scope }
    : user.role === "FINANCE_MANAGER" ? { approvals: { some: { role: user.role } } } : undefined;

  const [rows, config, connectors, interviewerRows] = await Promise.all([
    db.hiringRequest.findMany({
      where,
      orderBy: [{ stage: "asc" }, { requestDate: "desc" }],
      include: {
        approvals: { orderBy: { order: "asc" } },
        jobDescription: true,
        candidates: {
          orderBy: [{ aiScore: "desc" }],
          include: {
            events: { orderBy: { createdAt: "asc" } },
            tasks: { orderBy: { createdAt: "asc" } },
          },
        },
        interviews: { orderBy: { date: "asc" }, include: { candidate: { select: { name: true, nameEn: true } } } },
        offer: { include: { candidate: { select: { name: true, nameEn: true } } } },
        activities: { orderBy: { createdAt: "desc" }, take: 40 },
      },
    }),
    db.approvalConfiguration.findFirst({ orderBy: { updatedAt: "desc" } }),
    db.connector.findMany({ where: { category: "JOB_BOARD" }, orderBy: { createdAt: "asc" } }),
    db.employee.findMany({ where: { status: "ACTIVE" }, select: { id: true, name: true, nameEn: true }, orderBy: { name: "asc" } }),
  ]);

  const requests: RequestRow[] = rows.map((r) => ({
    id: r.id,
    code: r.code,
    positionId: r.positionId,
    positionTitle: r.positionTitle,
    positionTitleEn: r.positionTitleEn,
    departmentName: r.departmentName,
    departmentNameEn: r.departmentNameEn,
    departmentId: r.departmentId,
    teamName: r.teamName,
    teamNameEn: r.teamNameEn,
    employmentLevel: r.employmentLevel,
    employmentType: r.employmentType,
    reason: r.reason,
    salaryRange: r.salaryRange,
    priority: r.priority,
    stage: r.stage,
    status: r.status,
    requestedByName: r.requestedByName,
    requestedByNameEn: r.requestedByNameEn,
    hiringOwnerId: r.hiringOwnerId,
    hiringOwnerName: r.hiringOwnerName,
    hiringOwnerNameEn: r.hiringOwnerNameEn,
    requestDate: r.requestDate.toISOString(),
    cancelReason: r.cancelReason,
    approvals: r.approvals.map((a) => ({
      id: a.id,
      role: a.role,
      order: a.order,
      status: a.status as ApprovalRow["status"],
      actorName: a.actorName,
      note: a.note,
      decidedAt: a.decidedAt?.toISOString() ?? null,
    })),
    jd: user.role !== "FINANCE_MANAGER" && r.jobDescription ? shapeJD(r.jobDescription) : null,
    candidates: user.role === "FINANCE_MANAGER" ? [] : r.candidates.map((c) => ({
      id: c.id,
      name: c.name,
      nameEn: c.nameEn,
      email: c.email,
      phone: c.phone,
      source: c.source,
      aiScore: c.aiScore,
      aiMatch: c.aiMatch,
      skills: parseJson<string[]>(c.skills, []),
      strengths: parseJson<string[]>(c.aiStrengths, []).map(text=>text.replace(/^AvalAI · /i,"")),
      risks: parseJson<string[]>(c.aiRisks, []),
      resumeSummary: c.resumeSummary,
      resumeSummaryEn: c.resumeSummaryEn,
      resumeText: c.resumeText,
      experience: c.experience,
      education: c.education,
      status: c.status,
      hidden: c.hidden,
      events: c.events.map((e) => ({ id: e.id, title: e.title, titleEn: e.titleEn, detail:e.detail, actor: e.actor, createdAt: e.createdAt.toISOString() })),
      tasks: c.tasks.map((tk) => ({ id: tk.id, title: tk.title, done: tk.done })),
    })),
    interviews: user.role === "FINANCE_MANAGER" ? [] : r.interviews.map((i) => ({
      id: i.id,
      candidateId: i.candidateId,updatedAt:i.updatedAt.toISOString(),
      candidateName: i.candidate.name,
      candidateNameEn: i.candidate.nameEn,
      stageName: i.stageName,
      type: i.type,
      interviewerId:i.interviewerId, interviewer: i.interviewer,
      date: i.date.toISOString(),
      startTime: i.startTime,
      endTime: i.endTime,
      location: i.location,
      meetingLink: i.meetingLink,
      status: i.status,
      notifiedAt: i.notifiedAt?.toISOString() ?? null,
      result: i.result,
      score: i.score,
      strengths: i.strengths,
      weaknesses: i.weaknesses,
      notes: i.notes,
    })),
    offer: user.role !== "FINANCE_MANAGER" && r.offer
      ? {
          id: r.offer.id,
          candidateId: r.offer.candidateId,
          candidateName: r.offer.candidate.name,
          candidateNameEn: r.offer.candidate.nameEn,
          salary: r.offer.salary,
          probationSalary: r.offer.probationSalary,
          probationMonths: r.offer.probationMonths,
          benefits: r.offer.benefits,
          startDate: r.offer.startDate.toISOString(),
          contractMonths: r.offer.contractMonths,
          contractType: r.offer.contractType,
          status: r.offer.status,
        }
      : null,
    activities: r.activities.filter(a => user.role !== "FINANCE_MANAGER" || ["CREATED", "APPROVED", "REJECTED", "CANCELLED"].includes(a.type)).map((a) => ({
      id: a.id,
      type: a.type,
      message: a.message,
      messageEn: a.messageEn,
      actor: a.actor,
      createdAt: a.createdAt.toISOString(),
    })),
  }));

  const openStatuses = ["PENDING", "APPROVED"];
  return {
    requests,
    stats: {
      active: requests.filter((r) => openStatuses.includes(r.status)).length,
      pendingApproval: requests.filter((r) => r.status === "PENDING" && r.approvals.some((a) => a.status === "PENDING")).length,
      candidates: requests.reduce((sum, r) => sum + r.candidates.filter((c) => !c.hidden).length, 0),
      completed: requests.filter((r) => r.status === "CLOSED").length,
    },
    approvalRoles: config ? parseJson<string[]>(config.roles, []) : ["CEO", "FINANCE_MANAGER"],
    connectors: connectors.map((c) => ({ key: c.key, name: c.name, nameEn: c.nameEn, status: c.status, category: c.category })),
    interviewers: user.role === "FINANCE_MANAGER" ? [] : interviewerRows,
  };
}

/** Vacant/hiring positions available for a manually created request. */
export async function getRequestablePositions() {
  const positions = await db.position.findMany({
    where: { status: { in: ["VACANT", "FILLED"] }, kind: { not: "CEO" } },
    include: { department: true, team: { include: { department: true } } },
    orderBy: { title: "asc" },
  });
  return positions.map((p) => ({
    id: p.id,
    title: p.title,
    titleEn: p.titleEn,
    status: p.status,
    departmentName: p.department?.name ?? p.team?.department.name ?? "—",
    departmentNameEn: p.department?.nameEn ?? p.team?.department.nameEn ?? "—",
  }));
}
