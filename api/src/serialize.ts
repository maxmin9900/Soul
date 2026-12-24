/**
 * Wire shapes. Every bilingual column is exposed as `{ fa, en }` so a caller
 * can render either language without a second lookup.
 */

export interface Bilingual {
  fa: string;
  en: string;
}

export const bi = (fa: string | null | undefined, en: string | null | undefined): Bilingual => ({
  fa: fa ?? "",
  en: en ?? fa ?? "",
});

const iso = (d: Date | null | undefined) => d?.toISOString() ?? null;

function json<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

/* ── Organization ─────────────────────────────────────────────── */

export interface PositionRow {
  id: string;
  title: string;
  titleEn: string;
  kind: string;
  status: string;
  jobDescription: string | null;
  note: string | null;
  teamId: string | null;
  departmentId: string | null;
  employee?: { id: string; name: string; nameEn: string; email: string } | null;
}

export function serializePosition(p: PositionRow) {
  return {
    id: p.id,
    title: bi(p.title, p.titleEn),
    kind: p.kind,
    status: p.status,
    jobDescription: p.jobDescription,
    note: p.note,
    teamId: p.teamId,
    departmentId: p.departmentId,
    employee: p.employee
      ? { id: p.employee.id, name: bi(p.employee.name, p.employee.nameEn), email: p.employee.email }
      : null,
  };
}

export interface TeamRow {
  id: string;
  name: string;
  nameEn: string;
  departmentId: string;
  leadNote: string | null;
  positions?: PositionRow[];
}

export function serializeTeam(t: TeamRow) {
  const positions = t.positions ?? [];
  return {
    id: t.id,
    name: bi(t.name, t.nameEn),
    departmentId: t.departmentId,
    // The lead position lives inside the team node, not beside it.
    lead: positions.filter((p) => p.kind === "TEAM_LEAD").map(serializePosition)[0] ?? null,
    positions: positions.filter((p) => p.kind === "MEMBER").map(serializePosition),
  };
}

export interface DepartmentRow {
  id: string;
  name: string;
  nameEn: string;
  color: string;
  positions?: PositionRow[];
  teams?: TeamRow[];
}

export function serializeDepartment(d: DepartmentRow) {
  return {
    id: d.id,
    name: bi(d.name, d.nameEn),
    color: d.color,
    // Likewise the department head is part of the department node.
    head: (d.positions ?? []).filter((p) => p.kind === "DEPT_HEAD").map(serializePosition)[0] ?? null,
    teams: (d.teams ?? []).map(serializeTeam),
  };
}

/* ── People ───────────────────────────────────────────────────── */

export interface EmployeeRow {
  id: string;
  name: string;
  nameEn: string;
  email: string;
  phone: string | null;
  personnelNo: string | null;
  status: string;
  startDate: Date | null;
  contractType: string;
  contractDuration: string | null;
  positionId: string | null;
  position?: {
    title: string;
    titleEn: string;
    department: { name: string; nameEn: string } | null;
    team: { name: string; nameEn: string; department: { name: string; nameEn: string } } | null;
  } | null;
}

export function serializeEmployee(e: EmployeeRow) {
  const dept = e.position?.department ?? e.position?.team?.department ?? null;
  return {
    id: e.id,
    name: bi(e.name, e.nameEn),
    email: e.email,
    phone: e.phone,
    personnelNo: e.personnelNo,
    status: e.status,
    startDate: iso(e.startDate),
    contractType: e.contractType,
    contractDuration: e.contractDuration,
    position: e.position ? { id: e.positionId, title: bi(e.position.title, e.position.titleEn) } : null,
    department: dept ? bi(dept.name, dept.nameEn) : null,
    team: e.position?.team ? bi(e.position.team.name, e.position.team.nameEn) : null,
  };
}

/* ── Talent ───────────────────────────────────────────────────── */

export interface CandidateRow {
  id: string;
  requestId: string;
  name: string;
  nameEn: string;
  email: string;
  phone: string | null;
  source: string;
  aiScore: number;
  aiMatch: number;
  skills: string;
  aiStrengths: string | null;
  aiRisks: string | null;
  resumeSummary: string | null;
  resumeSummaryEn: string | null;
  experience: string | null;
  education: string | null;
  status: string;
  hidden: boolean;
  createdAt: Date;
}

export function serializeCandidate(c: CandidateRow) {
  return {
    id: c.id,
    requestId: c.requestId,
    name: bi(c.name, c.nameEn),
    email: c.email,
    phone: c.phone,
    source: c.source,
    ai: {
      score: c.aiScore,
      match: c.aiMatch,
      summary: bi(c.resumeSummary, c.resumeSummaryEn),
      strengths: json<string[]>(c.aiStrengths, []),
      risks: json<string[]>(c.aiRisks, []),
    },
    skills: json<string[]>(c.skills, []),
    experience: c.experience,
    education: c.education,
    status: c.status,
    hidden: c.hidden,
    createdAt: iso(c.createdAt),
  };
}

export interface InterviewRow {
  id: string;
  requestId: string;
  candidateId: string;
  stageName: string;
  type: string;
  interviewer: string;
  date: Date;
  startTime: string;
  endTime: string | null;
  location: string | null;
  meetingLink: string | null;
  status: string;
  result: string | null;
  score: number | null;
}

export function serializeInterview(i: InterviewRow) {
  return {
    id: i.id,
    requestId: i.requestId,
    candidateId: i.candidateId,
    stage: i.stageName,
    type: i.type,
    interviewer: i.interviewer,
    date: iso(i.date),
    startTime: i.startTime,
    endTime: i.endTime,
    location: i.location,
    meetingLink: i.meetingLink,
    status: i.status,
    result: i.result,
    score: i.score,
  };
}

export interface JdRow {
  status: string;
  channels: string;
  publishedAt: Date | null;
  description: string | null;
  city: string | null;
  salaryMin: number | null;
  salaryMax: number | null;
  skills: string | null;
  employmentType: string | null;
  workLevel: string | null;
  experienceYears: number | null;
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
  reason: string;
  salaryRange: string | null;
  priority: string;
  stage: number;
  status: string;
  requestedByName: string;
  requestedByNameEn: string;
  requestDate: Date;
  closedAt: Date | null;
  cancelReason: string | null;
  approvals?: { role: string; order: number; status: string; actorName: string | null; decidedAt: Date | null }[];
  jobDescription?: JdRow | null;
  candidates?: CandidateRow[];
  interviews?: InterviewRow[];
  offer?: { salary: number; startDate: Date; contractMonths: number; status: string } | null;
}

export function serializeRequest(r: RequestRow, detailed = false) {
  const base = {
    id: r.id,
    code: r.code,
    positionId: r.positionId,
    position: bi(r.positionTitle, r.positionTitleEn),
    department: bi(r.departmentName, r.departmentNameEn),
    departmentId: r.departmentId,
    team: r.teamName ? bi(r.teamName, r.teamNameEn) : null,
    reason: r.reason,
    salaryRange: r.salaryRange,
    priority: r.priority,
    stage: r.stage,
    status: r.status,
    requestedBy: bi(r.requestedByName, r.requestedByNameEn),
    requestDate: iso(r.requestDate),
    closedAt: iso(r.closedAt),
    cancelReason: r.cancelReason,
  };
  if (!detailed) return base;

  return {
    ...base,
    approvals: (r.approvals ?? []).map((a) => ({
      role: a.role,
      order: a.order,
      status: a.status,
      actor: a.actorName,
      decidedAt: iso(a.decidedAt),
    })),
    jobDescription: r.jobDescription
      ? {
          status: r.jobDescription.status,
          channels: json<string[]>(r.jobDescription.channels, []),
          publishedAt: iso(r.jobDescription.publishedAt),
          description: r.jobDescription.description,
          city: r.jobDescription.city,
          salary: { min: r.jobDescription.salaryMin, max: r.jobDescription.salaryMax },
          employmentType: r.jobDescription.employmentType,
          workLevel: r.jobDescription.workLevel,
          experienceYears: r.jobDescription.experienceYears,
          skills: json<string[]>(r.jobDescription.skills, []),
        }
      : null,
    candidates: (r.candidates ?? []).map(serializeCandidate),
    interviews: (r.interviews ?? []).map(serializeInterview),
    offer: r.offer
      ? { salary: r.offer.salary, startDate: iso(r.offer.startDate), contractMonths: r.offer.contractMonths, status: r.offer.status }
      : null,
  };
}
