import "server-only";
import { db } from "../db";
import { departmentScope } from "@/lib/permissions";
import type { SessionUser } from "@/lib/permissions";

export interface OrgPosition {
  id: string;
  title: string;
  titleEn: string;
  kind: "CEO" | "DEPT_HEAD" | "TEAM_LEAD" | "MEMBER";
  status: "VACANT" | "HIRING" | "FILLED";
  jobDescription: string | null;
  note: string | null;
  employee: { id: string; name: string; nameEn: string; avatar: string; email: string } | null;
  /** Where the seat sits, so the detail panel can say so without the tree. */
  departmentName: string | null;
  departmentNameEn: string | null;
  teamName: string | null;
  teamNameEn: string | null;
  /** The open hiring request on this position, if any — drives the Cancel action. */
  activeRequest: { id: string; code: string; stage: number } | null;
}

export interface OrgTeam {
  id: string;
  name: string;
  nameEn: string;
  lead: OrgPosition | null;
  positions: OrgPosition[];
}

export interface OrgDepartment {
  id: string;
  name: string;
  nameEn: string;
  color: string;
  head: OrgPosition | null;
  teams: OrgTeam[];
  stats: { total: number; filled: number; hiring: number; vacant: number };
}

/** A person with no seat, offered when assigning someone to a position. */
export interface AssignableEmployee {
  id: string;
  name: string;
  nameEn: string;
  email: string;
  phone: string | null;
  avatar: string;
  personnelNo: string | null;
  lastPositionTitle: string | null;
  startDate: string | null;
  salary: number;
  contractType: string;
  nationalId: string | null;
  bankAccount: string | null;
  sheba: string | null;
}

export interface OrgTree {
  ceo: OrgPosition | null;
  departments: OrgDepartment[];
  stats: { total: number; filled: number; hiring: number; vacant: number };
  scopedToDepartment: boolean;
}

const ACTIVE_REQUEST_STATUSES = ["PENDING", "APPROVED"];

function shape(p: {
  id: string;
  title: string;
  titleEn: string;
  kind: string;
  status: string;
  jobDescription: string | null;
  note: string | null;
  employee: { id: string; name: string; nameEn: string; avatar: string; email: string } | null;
  hiringRequests: { id: string; code: string; stage: number }[];
  department?: { name: string; nameEn: string } | null;
  team?: { name: string; nameEn: string; department: { name: string; nameEn: string } } | null;
}): OrgPosition {
  return {
    id: p.id,
    title: p.title,
    titleEn: p.titleEn,
    kind: p.kind as OrgPosition["kind"],
    status: p.status as OrgPosition["status"],
    departmentName: p.department?.name ?? p.team?.department.name ?? null,
    departmentNameEn: p.department?.nameEn ?? p.team?.department.nameEn ?? null,
    teamName: p.team?.name ?? null,
    teamNameEn: p.team?.nameEn ?? null,
    jobDescription: p.jobDescription,
    note: p.note,
    employee: p.employee,
    activeRequest: p.hiringRequests[0] ?? null,
  };
}

const positionSelect = {
  id: true,
  title: true,
  titleEn: true,
  kind: true,
  status: true,
  jobDescription: true,
  note: true,
  sortOrder: true,
  employee: { select: { id: true, name: true, nameEn: true, avatar: true, email: true } },
  department: { select: { name: true, nameEn: true } },
  team: { select: { name: true, nameEn: true, department: { select: { name: true, nameEn: true } } } },
  hiringRequests: {
    where: { status: { in: ACTIVE_REQUEST_STATUSES } },
    select: { id: true, code: true, stage: true },
    take: 1,
  },
} as const;

/**
 * The whole chart for CEO/HR; a department manager sees only their own
 * department (Organization PRD, Rule-05).
 */
export async function getOrgTree(user: SessionUser): Promise<OrgTree> {
  const scope = departmentScope(user);

  const [ceoRow, departments] = await Promise.all([
    db.position.findFirst({ where: { kind: "CEO" }, select: positionSelect }),
    db.department.findMany({
      where: scope ? { id: scope } : undefined,
      orderBy: { sortOrder: "asc" },
      include: {
        positions: { where: { kind: "DEPT_HEAD" }, select: positionSelect },
        teams: {
          orderBy: { sortOrder: "asc" },
          include: { positions: { orderBy: [{ kind: "asc" }, { sortOrder: "asc" }], select: positionSelect } },
        },
      },
    }),
  ]);

  const stats = { total: 0, filled: 0, hiring: 0, vacant: 0 };
  const count = (target: typeof stats, p: OrgPosition) => {
    target.total += 1;
    if (p.status === "FILLED") target.filled += 1;
    else if (p.status === "HIRING") target.hiring += 1;
    else target.vacant += 1;
  };

  const ceo = ceoRow ? shape(ceoRow) : null;
  if (ceo && !scope) count(stats, ceo);

  const shaped: OrgDepartment[] = departments.map((d) => {
    const deptStats = { total: 0, filled: 0, hiring: 0, vacant: 0 };
    const head = d.positions[0] ? shape(d.positions[0]) : null;
    if (head) {
      count(deptStats, head);
      count(stats, head);
    }

    const teams: OrgTeam[] = d.teams.map((t) => {
      const leadRow = t.positions.find((p) => p.kind === "TEAM_LEAD");
      const lead = leadRow ? shape(leadRow) : null;
      if (lead) {
        count(deptStats, lead);
        count(stats, lead);
      }
      const positions = t.positions
        .filter((p) => p.kind === "MEMBER")
        .map(shape)
        .map((p) => {
          count(deptStats, p);
          count(stats, p);
          return p;
        });
      return { id: t.id, name: t.name, nameEn: t.nameEn, lead, positions };
    });

    return { id: d.id, name: d.name, nameEn: d.nameEn, color: d.color, head, teams, stats: deptStats };
  });

  return { ceo, departments: shaped, stats, scopedToDepartment: Boolean(scope) };
}

/**
 * Employees who currently hold no position. Only these may be attached to a
 * seat (Position Operations, Rule-09) and no new profile is created for them.
 */
export async function getAssignableEmployees(): Promise<AssignableEmployee[]> {
  const rows = await db.employee.findMany({
    where: { status: "INACTIVE", positionId: null },
    orderBy: { name: "asc" },
    include: { offboardingRequest: { select: { status: true } } },
  });
  // Someone part-way through an exit is not available for a new seat.
  return rows
    .filter((e) => !e.offboardingRequest || e.offboardingRequest.status === "SETTLEMENT")
    .map((e) => ({
      id: e.id,
      name: e.name,
      nameEn: e.nameEn,
      email: e.email,
      phone: e.phone,
      avatar: e.avatar,
      personnelNo: e.personnelNo,
      lastPositionTitle: null,
      startDate: e.startDate?.toISOString() ?? null,
      salary: e.salary,
      contractType: e.contractType,
      nationalId: e.nationalId,
      bankAccount: e.bankAccount,
      sheba: e.sheba,
    }));
}

/** Department → team → vacant positions, for the "add employee" cascade in HR Ops. */
export async function getVacantPositionTree() {
  const departments = await db.department.findMany({
    orderBy: { sortOrder: "asc" },
    include: {
      positions: { where: { kind: "DEPT_HEAD", status: { not: "FILLED" } }, select: { id: true, title: true, titleEn: true, status: true } },
      teams: {
        orderBy: { sortOrder: "asc" },
        include: { positions: { where: { status: { not: "FILLED" } }, select: { id: true, title: true, titleEn: true, status: true, kind: true } } },
      },
    },
  });
  return departments.map((d) => ({
    id: d.id,
    name: d.name,
    nameEn: d.nameEn,
    headPositions: d.positions,
    teams: d.teams.map((t) => ({ id: t.id, name: t.name, nameEn: t.nameEn, positions: t.positions })),
  }));
}
