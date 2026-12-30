"use server";

import { revalidatePath } from "next/cache";
import { validSalaryRange } from "@/lib/validation";
import { nextRequestCode } from "../request-code";
import { db } from "../db";
import { audit, requireSession } from "../auth";
import { assertCan, departmentScope, type SessionUser } from "@/lib/permissions";

export type ActionResult = { ok: true; message?: string } | { ok: false; error: string };

const OK: ActionResult = { ok: true };
function fail(error: string): ActionResult {
  return { ok: false, error };
}

function refresh() {
  revalidatePath("/", "layout");
  revalidatePath("/me");
  revalidatePath("/org");
  revalidatePath("/talent");
  revalidatePath("/reports");
}

/** A department manager may only touch their own department's subtree. */
async function assertDepartmentAccess(user: SessionUser, departmentId: string | null | undefined) {
  const scope = departmentScope(user);
  if (!scope) return;
  if (!departmentId || departmentId !== scope) throw new Error("FORBIDDEN");
}

async function departmentOfTeam(teamId: string) {
  const team = await db.team.findUnique({ where: { id: teamId }, select: { departmentId: true } });
  return team?.departmentId ?? null;
}

async function departmentOfPosition(positionId: string) {
  const pos = await db.position.findUnique({
    where: { id: positionId },
    select: { departmentId: true, team: { select: { departmentId: true } } },
  });
  return pos?.departmentId ?? pos?.team?.departmentId ?? null;
}

/* ═══════════════ Department ═══════════════ */

export async function createDepartment(input: { name: string; nameEn: string; color?: string; headTitle: string; headTitleEn: string }): Promise<ActionResult> {
  const user = await requireSession();
  assertCan(user.role, "org.department.manage");
  if (!input.name.trim() || !input.nameEn.trim()) return fail("NAME_REQUIRED");

  const count = await db.department.count();
  const dept = await db.department.create({
    data: {
      name: input.name.trim(),
      nameEn: input.nameEn.trim(),
      color: input.color || "#2563EB",
      sortOrder: count,
      // Every department node carries its head position inside it.
      positions: {
        create: {
          title: input.headTitle.trim() || `مدیر ${input.name.trim()}`,
          titleEn: input.headTitleEn.trim() || `${input.nameEn.trim()} Director`,
          kind: "DEPT_HEAD",
          status: "VACANT",
        },
      },
    },
  });
  await audit(user.userId, "department.create", "Department", dept.id, { name: dept.name });
  refresh();
  return OK;
}

export async function updateDepartment(id: string, input: { name: string; nameEn: string; color?: string }): Promise<ActionResult> {
  const user = await requireSession();
  assertCan(user.role, "org.department.manage");
  await assertDepartmentAccess(user, id);
  await db.department.update({ where: { id }, data: { name: input.name.trim(), nameEn: input.nameEn.trim(), color: input.color } });
  await audit(user.userId, "department.update", "Department", id);
  refresh();
  return OK;
}

export async function deleteDepartment(id: string): Promise<ActionResult> {
  const user = await requireSession();
  assertCan(user.role, "org.department.manage");
  // Rule-03: a department with active teams cannot be removed.
  const teams = await db.team.count({ where: { departmentId: id } });
  if (teams > 0) return fail("DEPT_HAS_TEAMS");
  const head = await db.position.findFirst({ where: { departmentId: id, kind: "DEPT_HEAD" }, select: { id: true, status: true, employee: { select: { id: true } } } });
  if (head?.employee) return fail("POSITION_HAS_EMPLOYEE");
  await db.department.delete({ where: { id } });
  await audit(user.userId, "department.delete", "Department", id);
  refresh();
  return OK;
}

/* ═══════════════ Team ═══════════════ */

export async function createTeam(input: { departmentId: string; name: string; nameEn: string; leadTitle: string; leadTitleEn: string }): Promise<ActionResult> {
  const user = await requireSession();
  assertCan(user.role, "org.team.manage");
  await assertDepartmentAccess(user, input.departmentId);
  if (!input.name.trim() || !input.nameEn.trim()) return fail("NAME_REQUIRED");

  const count = await db.team.count({ where: { departmentId: input.departmentId } });
  const team = await db.team.create({
    data: {
      departmentId: input.departmentId,
      name: input.name.trim(),
      nameEn: input.nameEn.trim(),
      sortOrder: count,
      leadNote: input.leadTitle.trim() || null,
      // The lead position lives inside the team node.
      positions: {
        create: {
          title: input.leadTitle.trim() || `سرپرست ${input.name.trim()}`,
          titleEn: input.leadTitleEn.trim() || `${input.nameEn.trim()} Lead`,
          kind: "TEAM_LEAD",
          status: "VACANT",
        },
      },
    },
  });
  await audit(user.userId, "team.create", "Team", team.id, { name: team.name });
  refresh();
  return OK;
}

export async function updateTeam(id: string, input: { name: string; nameEn: string }): Promise<ActionResult> {
  const user = await requireSession();
  assertCan(user.role, "org.team.manage");
  await assertDepartmentAccess(user, await departmentOfTeam(id));
  await db.team.update({ where: { id }, data: { name: input.name.trim(), nameEn: input.nameEn.trim() } });
  await audit(user.userId, "team.update", "Team", id);
  refresh();
  return OK;
}

export async function deleteTeam(id: string): Promise<ActionResult> {
  const user = await requireSession();
  assertCan(user.role, "org.team.manage");
  await assertDepartmentAccess(user, await departmentOfTeam(id));
  // Rule-04: a team with active member positions cannot be removed.
  const members = await db.position.count({ where: { teamId: id, kind: "MEMBER" } });
  if (members > 0) return fail("TEAM_HAS_POSITIONS");
  const lead = await db.position.findFirst({ where: { teamId: id, kind: "TEAM_LEAD" }, select: { employee: { select: { id: true } } } });
  if (lead?.employee) return fail("POSITION_HAS_EMPLOYEE");
  await db.team.delete({ where: { id } });
  await audit(user.userId, "team.delete", "Team", id);
  refresh();
  return OK;
}

/* ═══════════════ Position ═══════════════ */

export async function createPosition(input: { teamId: string; title: string; titleEn: string; jobDescription?: string; note?: string }): Promise<ActionResult> {
  const user = await requireSession();
  assertCan(user.role, "org.position.manage");
  await assertDepartmentAccess(user, await departmentOfTeam(input.teamId));
  if (!input.title.trim() || !input.titleEn.trim()) return fail("NAME_REQUIRED");

  const count = await db.position.count({ where: { teamId: input.teamId, kind: "MEMBER" } });
  const pos = await db.position.create({
    data: {
      teamId: input.teamId,
      title: input.title.trim(),
      titleEn: input.titleEn.trim(),
      kind: "MEMBER",
      status: "VACANT",
      sortOrder: count,
      jobDescription: input.jobDescription?.trim() || null,
      note: input.note?.trim() || null,
    },
  });
  await audit(user.userId, "position.create", "Position", pos.id, { title: pos.title });
  refresh();
  return OK;
}

export async function updatePosition(id: string, input: { title: string; titleEn: string; jobDescription?: string; note?: string }): Promise<ActionResult> {
  const user = await requireSession();
  assertCan(user.role, "org.position.manage");
  await assertDepartmentAccess(user, await departmentOfPosition(id));
  await db.position.update({
    where: { id },
    data: {
      title: input.title.trim(),
      titleEn: input.titleEn.trim(),
      jobDescription: input.jobDescription?.trim() || null,
      note: input.note?.trim() || null,
    },
  });
  await audit(user.userId, "position.update", "Position", id);
  refresh();
  return OK;
}

export async function deletePosition(id: string): Promise<ActionResult> {
  const user = await requireSession();
  assertCan(user.role, "org.position.manage");
  await assertDepartmentAccess(user, await departmentOfPosition(id));
  const pos = await db.position.findUnique({ where: { id }, select: { kind: true, employee: { select: { id: true } } } });
  if (!pos) return fail("NOT_FOUND");
  // A manager position is part of its node; it is removed with the node.
  if (pos.kind !== "MEMBER") return fail("MANAGER_POSITION");
  if (pos.employee) return fail("POSITION_HAS_EMPLOYEE");
  await db.position.delete({ where: { id } });
  await audit(user.userId, "position.delete", "Position", id);
  refresh();
  return OK;
}

/* ═══════════════ Position operations → Talent Acquisition ═══════════════ */

/** The configured approval chain, snapshotted onto each new request. */
async function approvalChain() {
  const config = await db.approvalConfiguration.findFirst({ orderBy: { updatedAt: "desc" } });
  const roles: string[] = config ? JSON.parse(config.roles) : ["CEO", "FINANCE_MANAGER"];
  return roles.length ? roles : ["CEO"];
}

async function positionContext(positionId: string) {
  return db.position.findUnique({
    where: { id: positionId },
    include: {
      department: true,
      team: { include: { department: true } },
      employee: { select: { id: true, name: true, nameEn: true } },
    },
  });
}

async function createRequestForPosition(
  user: SessionUser,
  positionId: string,
  reason: "NEW_POSITION" | "REPLACEMENT",
  input: { salaryRange?: string; priority?: string; level?: string },
): Promise<ActionResult> {
  const pos = await positionContext(positionId);
  if (!pos) return fail("NOT_FOUND");

  const department = pos.department ?? pos.team?.department ?? null;
  await assertDepartmentAccess(user, department?.id);

  // Rule-01: one active request per position.
  const existing = await db.hiringRequest.findFirst({
    where: { positionId, status: { in: ["PENDING", "APPROVED"] } },
    select: { id: true },
  });
  if (existing) return fail("REQUEST_ALREADY_ACTIVE");

  if (input.salaryRange && !validSalaryRange(input.salaryRange)) return fail("INVALID_INPUT");
  const roles = await approvalChain();
  const code = await nextRequestCode();

  const request = await db.hiringRequest.create({
    data: {
      code,
      positionId,
      positionTitle: pos.title,
      positionTitleEn: pos.titleEn,
      departmentName: department?.name ?? "—",
      departmentNameEn: department?.nameEn ?? "—",
      departmentId: department?.id ?? null,
      teamName: pos.team?.name ?? null,
      teamNameEn: pos.team?.nameEn ?? null,
      employmentLevel: input.level ?? null,
      employmentType: "FULL_TIME",
      reason,
      salaryRange: input.salaryRange?.trim() || null,
      priority: input.priority ?? "MEDIUM",
      stage: 1,
      status: "PENDING",
      requestedById: user.userId,
      requestedByName: user.name,
      requestedByNameEn: user.nameEn,
      approvals: { create: roles.map((role, order) => ({ role, order, status: "PENDING" })) },
      activities: {
        create: {
          type: "CREATED",
          message: "درخواست از فضای کاری سازمان ایجاد شد",
          messageEn: "Request created from the Organization workspace",
          actor: user.name,
        },
      },
    },
  });

  // Start Hiring flips a vacant position to HIRING; a replacement keeps the
  // seat FILLED until the newcomer actually starts (Org PRD, Epic 04).
  if (reason === "NEW_POSITION") {
    await db.position.update({ where: { id: positionId }, data: { status: "HIRING" } });
  }

  await audit(user.userId, "hiringRequest.create", "HiringRequest", request.id, { code, reason });
  refresh();
  return { ok: true, message: code };
}

export async function startHiring(positionId: string, input: { salaryRange?: string; priority?: string; level?: string }): Promise<ActionResult> {
  const user = await requireSession();
  assertCan(user.role, "org.startHiring");
  const pos = await db.position.findUnique({ where: { id: positionId }, select: { status: true } });
  if (!pos) return fail("NOT_FOUND");
  // Rule-01: "Start Hiring" only applies to a vacant seat.
  if (pos.status !== "VACANT") return fail("POSITION_NOT_VACANT");
  return createRequestForPosition(user, positionId, "NEW_POSITION", input);
}

export async function requestReplacement(positionId: string, input: { salaryRange?: string; priority?: string; level?: string }): Promise<ActionResult> {
  const user = await requireSession();
  assertCan(user.role, "org.replacement");
  const pos = await db.position.findUnique({ where: { id: positionId }, select: { status: true } });
  if (!pos) return fail("NOT_FOUND");
  // Rule-02: replacement only applies to a filled seat.
  if (pos.status !== "FILLED") return fail("POSITION_NOT_FILLED");
  return createRequestForPosition(user, positionId, "REPLACEMENT", input);
}

/**
 * Cancelling from the Organization side locks the matching Talent card rather
 * than deleting it (Org PRD, Rule-06) and returns the seat to VACANT.
 */
export async function cancelHiring(positionId: string, reason: string): Promise<ActionResult> {
  const user = await requireSession();
  assertCan(user.role, "org.cancelHiring");
  await assertDepartmentAccess(user, await departmentOfPosition(positionId));

  const request = await db.hiringRequest.findFirst({
    where: { positionId, status: { in: ["PENDING", "APPROVED"] } },
    orderBy: { createdAt: "desc" },
  });
  if (!request) return fail("NO_ACTIVE_REQUEST");

  await db.hiringRequest.update({
    where: { id: request.id },
    data: {
      status: "LOCKED",
      cancelReason: reason.trim() || "لغو شده از مدیریت",
      activities: {
        create: {
          type: "CANCELLED",
          message: `درخواست لغو شد — ${reason.trim() || "لغو شده از مدیریت"}`,
          messageEn: `Request cancelled — ${reason.trim() || "Cancelled by management"}`,
          actor: user.name,
        },
      },
    },
  });

  // A cancelled replacement leaves the incumbent in place; a cancelled new hire empties the seat.
  const pos = await db.position.findUnique({ where: { id: positionId }, select: { employee: { select: { id: true } } } });
  await db.position.update({ where: { id: positionId }, data: { status: pos?.employee ? "FILLED" : "VACANT" } });

  await audit(user.userId, "hiringRequest.cancel", "HiringRequest", request.id, { reason });
  refresh();
  return OK;
}

/**
 * Termination from the chart detaches the person from the seat: the position
 * returns to VACANT and the employee becomes INACTIVE, which makes them
 * available to be assigned elsewhere (Position Operations, Flow 05). Starting
 * the actual exit process is a separate, HR-only action.
 */
export async function terminateFromPosition(positionId: string): Promise<ActionResult> {
  const user = await requireSession();
  assertCan(user.role, "org.terminate");
  await assertDepartmentAccess(user, await departmentOfPosition(positionId));

  const pos = await db.position.findUnique({ where: { id: positionId }, include: { employee: true } });
  if (!pos?.employee) return fail("NO_EMPLOYEE");

  await db.$transaction([
    db.employee.update({ where: { id: pos.employee.id }, data: { status: "INACTIVE", positionId: null } }),
    db.position.update({ where: { id: positionId }, data: { status: "VACANT" } }),
  ]);

  await audit(user.userId, "position.terminate", "Position", positionId, { employeeId: pos.employee.id });
  refresh();
  revalidatePath("/hr");
  return OK;
}

/**
 * Assigns an existing employee to a vacant seat. Only INACTIVE people qualify
 * (Rule-09) and no new profile is ever created here (Rule-10/14) — the record
 * that already exists in HR Operations is simply connected to the position.
 */
export async function assignEmployeeToPosition(positionId: string, employeeId: string): Promise<ActionResult> {
  const user = await requireSession();
  assertCan(user.role, "org.position.manage");
  await assertDepartmentAccess(user, await departmentOfPosition(positionId));

  const [position, employee] = await Promise.all([
    db.position.findUnique({ where: { id: positionId }, include: { employee: true } }),
    db.employee.findUnique({ where: { id: employeeId } }),
  ]);
  if (!position || !employee) return fail("NOT_FOUND");
  if (position.employee) return fail("POSITION_TAKEN");
  if (employee.status !== "INACTIVE") return fail("EMPLOYEE_NOT_INACTIVE");

  await db.$transaction([
    db.employee.update({ where: { id: employeeId }, data: { positionId, status: "ACTIVE" } }),
    db.position.update({ where: { id: positionId }, data: { status: "FILLED" } }),
  ]);

  // An open request for this seat is finished by the assignment.
  const open = await db.hiringRequest.findFirst({
    where: { positionId, status: { in: ["PENDING", "APPROVED"] } },
    select: { id: true },
  });
  if (open) {
    await db.hiringRequest.update({
      where: { id: open.id },
      data: {
        status: "CLOSED",
        closedAt: new Date(),
        activities: {
          create: {
            type: "CLOSED",
            message: `${employee.name} به این جایگاه تخصیص یافت`,
            messageEn: `${employee.nameEn} was assigned to this position`,
            actor: user.name,
          },
        },
      },
    });
  }

  await audit(user.userId, "position.assignEmployee", "Position", positionId, { employeeId });
  refresh();
  revalidatePath("/hr");
  return OK;
}
