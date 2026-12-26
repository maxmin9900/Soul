"use server";
import {reasons} from "@/lib/people";
import { attachment } from "../files";

import { revalidatePath } from "next/cache";
import { randomBytes } from "crypto";
import { validInt, validDate, isValidPhone, isValidEmail, toLatinDigits } from "@/lib/validation";
import { db } from "../db";
import { audit, requireSession } from "../auth";
import { assertCan } from "@/lib/permissions";
import { syncHandoff } from "../handoff";
import { provisionOnboarding } from "../onboarding";
import { toCsv } from "@/lib/utils";

export type ActionResult<T = undefined> = { ok: true; data?: T } | { ok: false; error: string };
const OK = { ok: true } as const;
function fail(error: string): { ok: false; error: string } {
  return { ok: false, error };
}

function refresh() {
  revalidatePath("/onboarding");
  revalidatePath("/hr");
  revalidatePath("/org");
  revalidatePath("/me");
  revalidatePath("/reports");
}

/* ═══════════════ Onboarding ═══════════════ */

/**
 * Builds the checklist from the Access Provisioning Template that matches the
 * employee's position, falling back to their department (HR Ops, Rule-02).
 */
export async function createOnboardingRecord(employeeId: string): Promise<ActionResult> {
  const user = await requireSession();
  assertCan(user.role, "hr.onboarding.manage");

  const error = await db.$transaction(tx => provisionOnboarding(tx, employeeId));
  if (error) return fail(error);
  await audit(user.userId, "onboarding.create", "Employee", employeeId);
  refresh();
  return OK;
}

/** Equipment handover is only recorded once the employee signs for it (Rule-03). */
export async function checkOnboardingItem(itemId: string, signature?: string): Promise<ActionResult> {
  const user = await requireSession();
  assertCan(user.role, "hr.onboarding.manage");

  const outcome = await db.$transaction(async tx => {
    const parent = await tx.onboardingItem.findUnique({ where: { id: itemId } });
    if (!parent) return fail("NOT_FOUND");
    const [state] = await tx.$queryRaw<{ status: string }[]>`SELECT status FROM "OnboardingRecord" WHERE id=${parent.recordId} FOR UPDATE`;
    if (!state) return fail("ALREADY_APPROVED");
    const item = await tx.onboardingItem.findUnique({ where: { id: itemId }, include: { record: true } });
    if (!item) return fail("NOT_FOUND");
    if (item.type === "EQUIPMENT" && !item.checked && !signature?.trim()) return fail("SIGNATURE_REQUIRED");
  
    const next = !item.checked;
    await tx.onboardingItem.update({
      where: { id: itemId },
      data: {
        checked: next,
        checkedAt: next ? new Date() : null,
        signature: next && item.type === "EQUIPMENT" ? signature!.trim() : null,
        signedAt: next && item.type === "EQUIPMENT" ? new Date() : null,
      },
    });
  
    // Rule-05: closing the last item stamps the Time-to-Productive measurement.
    const remaining = await tx.onboardingItem.count({ where: { recordId: item.recordId, checked: false } });
    await tx.onboardingRecord.update({
      where: { id: item.recordId },
      data: { status: remaining === 0 ? "COMPLETED" : "IN_PROGRESS", completedAt: remaining === 0 ? new Date() : null },
    });
  
    await syncHandoff(tx,item.record.employeeId);
    return OK;
  });
  if (!outcome.ok) return outcome;
  refresh();
  return OK;
}

/* ═══════════════ Access provisioning templates ═══════════════ */

export async function saveTemplate(input: {
  id?: string;
  name: string;
  departmentId: string;
  systems: string[];
  equipment: string[];
}): Promise<ActionResult> {
  const user = await requireSession();
  assertCan(user.role, "hr.template.manage");
  if (!input.name.trim()) return fail("MISSING_FIELDS");

  const items = [
    ...input.systems.filter(Boolean).map((label) => ({ type: "SYSTEM", label, labelEn: label })),
    ...input.equipment.filter(Boolean).map((label) => ({ type: "EQUIPMENT", label, labelEn: label })),
  ];

  if (input.id) {
    await db.templateItem.deleteMany({ where: { templateId: input.id } });
    await db.accessProvisioningTemplate.update({
      where: { id: input.id },
      data: { name: input.name.trim(), departmentId: input.departmentId || null, items: { create: items } },
    });
  } else {
    await db.accessProvisioningTemplate.create({
      data: { name: input.name.trim(), departmentId: input.departmentId || null, items: { create: items } },
    });
  }
  await audit(user.userId, "template.save", "AccessProvisioningTemplate", input.id ?? null);
  refresh();
  return OK;
}

export async function deleteTemplate(id: string): Promise<ActionResult> {
  const user = await requireSession();
  assertCan(user.role, "hr.template.manage");
  await db.accessProvisioningTemplate.delete({ where: { id } });
  refresh();
  return OK;
}

/* ═══════════════ Offboarding ═══════════════ */

export async function startOffboarding(employeeId: string, source: "RESIGNATION" | "HR_DIRECT", notes: string): Promise<ActionResult> {
  const user = await requireSession();
  assertCan(user.role, "hr.offboarding.manage");

  const existing = await db.offboardingRequest.findUnique({ where: { employeeId } });
  if (existing) return fail("ALREADY_OFFBOARDING");

  // Rule-11: entering offboarding removes them from the active employee list.
  // The request itself is what tracks that, so the lifecycle status is left
  // alone until settlement actually detaches them.
  await db.offboardingRequest.create({
    data: { employeeId, source, status: "REQUESTED", notes: notes || null },
  });
  await audit(user.userId, "offboarding.start", "Employee", employeeId, { source });
  refresh();
  return OK;
}

/**
 * Approving an exit builds the return checklist from the employee's actual
 * onboarding record — system by system, item by item — plus the fixed
 * documents row (HR Ops, Rule-02/03).
 */
export async function approveOffboarding(requestId: string, reason=""): Promise<ActionResult> {
  const user = await requireSession();
  assertCan(user.role, "hr.offboarding.manage");

  const request = await db.offboardingRequest.findUnique({
    where: { id: requestId },
    include: { employee: { include: { onboardingRecord: { include: { items: true } } } }, items: true },
  });
  if (!request) return fail("NOT_FOUND");
  if (request.status !== "REQUESTED") return fail("ALREADY_APPROVED");

  const record = request.employee.onboardingRecord;
  const granted = record?.items.filter((i) => i.type === "SYSTEM" && i.checked) ?? [];
  const handed = record?.items.filter((i) => i.type === "EQUIPMENT" && i.checked) ?? [];

  await db.offboardingRequest.update({
    where: { id: requestId, status: "REQUESTED" },
    data: {
      status: "APPROVED",
      approvedDate: new Date(),
      exitReason:reasons.some(([id])=>reason===id)?reason:null,
      items: {
        create: [
          ...granted.map((i) => ({ type: "SYSTEM", label: `قطع دسترسی: ${i.label}`, labelEn: `Revoke access: ${i.labelEn}` })),
          ...handed.map((i) => ({ type: "EQUIPMENT", label: `بازپس‌گیری: ${i.label}`, labelEn: `Return: ${i.labelEn}` })),
          { type: "DOCUMENT", label: "تسویه اسناد اداری و مدارک", labelEn: "Settle administrative documents" },
        ],
      },
    },
  });
  await audit(user.userId, "offboarding.approve", "OffboardingRequest", requestId);
  refresh();
  return OK;
}

export async function checkOffboardingItem(itemId: string): Promise<ActionResult> {
  const user = await requireSession();
  assertCan(user.role, "hr.offboarding.manage");
  const outcome = await db.$transaction(async tx => {
    const parent = await tx.offboardingItem.findUnique({ where: { id: itemId } });
    if (!parent) return fail("NOT_FOUND");
    const [state] = await tx.$queryRaw<{ status: string }[]>`SELECT status FROM "OffboardingRequest" WHERE id=${parent.requestId} FOR UPDATE`;
    if (!state || state.status !== "APPROVED") return fail("ALREADY_APPROVED");
    const item = await tx.offboardingItem.findUnique({ where: { id: itemId } });
    if (!item) return fail("NOT_FOUND");
  
    await tx.offboardingItem.update({
      where: { id: itemId },
      data: { checked: !item.checked, checkedAt: !item.checked ? new Date() : null },
    });
  
    // Rule-03/05: settlement opens only once every item is ticked.
    const remaining = await tx.offboardingItem.count({ where: { requestId: item.requestId, checked: false } });
    if (remaining === 0) {
      const before=await tx.offboardingRequest.findUniqueOrThrow({where:{id:item.requestId},select:{
        employee:{select:{position:{select:{teamId:true,departmentId:true,team:{select:{departmentId:true}}}}}}
      }});
      const pos=before.employee.position;
      const req = await tx.offboardingRequest.update({
        where: { id: item.requestId },
        data: { status: "SETTLEMENT", exitDate: new Date(), exitTeamId:pos?.teamId??null, exitDepartmentId:pos?.team?.departmentId??pos?.departmentId??null },
      });
      const leaving = await tx.employee.findUnique({ where: { id: req.employeeId }, select: { positionId: true } });
      await tx.employee.update({ where: { id: req.employeeId }, data: { status: "INACTIVE", positionId: null } });
      if (leaving?.positionId) {
        await tx.position.update({ where: { id: leaving.positionId }, data: { status: "VACANT" } });
      }
    }
    return OK;
  });
  if (!outcome.ok) return outcome;
  refresh();
  return OK;
}

/* ═══════════════ Employee management ═══════════════ */

export async function addEmployee(input: {
  name: string;
  nameEn: string;
  email: string;
  phone: string;
  positionId: string;
  startDate: string;
  contractType: string;
  contractMonths: number;
  salary: number;
  personnelNo: string;
}): Promise<ActionResult<string>> {
  const user = await requireSession();
  assertCan(user.role, "hr.employee.manage");
  if (!input.name.trim() || !input.email.trim() || !input.positionId) return fail("MISSING_FIELDS");

  if (!isValidEmail(input.email) || !isValidPhone(input.phone) || !validInt(input.salary, 1)
      || !validInt(input.contractMonths, 1) || !validDate(input.startDate)) return fail("INVALID_INPUT");
  const taken = await db.employee.findUnique({ where: { email: input.email.trim().toLowerCase() } });
  if (taken) return fail("EMPLOYEE_EXISTS");

  // Rule-01/03: an employee must attach to a real position from the org chart.
  const position = await db.position.findUnique({ where: { id: input.positionId }, include: { employee: true } });
  if (!position) return fail("NOT_FOUND");
  if (position.employee) return fail("POSITION_TAKEN");

  const employee = await db.$transaction(async tx => {
    const employee = await tx.employee.create({
      data: {
        name: input.name.trim(),
        nameEn: input.nameEn.trim() || input.name.trim(),
        email: input.email.trim().toLowerCase(),
        phone: toLatinDigits(input.phone.trim()) || null,
        avatar: "",
        personnelNo: input.personnelNo || null,
        positionId: input.positionId,
        startDate: input.startDate ? new Date(input.startDate) : new Date(),
        contractType: input.contractType || "FULL_TIME",
        contractDuration: `${input.contractMonths} ماه`,
        contractEndDate: input.contractMonths
          ? new Date(Date.now() + input.contractMonths * 30 * 86400000)
          : null,
        salary: input.salary || 0,
        // The person still has to complete their own identity and bank details.
        status: "PENDING",
      },
    });
    await tx.position.update({ where: { id: input.positionId }, data: { status: "FILLED" } });
  
    await provisionOnboarding(tx, employee.id);
    return employee;
  });
  await audit(user.userId, "employee.create", "Employee", employee.id);
  refresh();
  return { ok: true, data: employee.id };
}

export async function updateEmployee(id: string, input: { phone?: string; salary?: number; benefits?: string; contractDuration?: string; personnelNo?: string }): Promise<ActionResult> {
  const user = await requireSession();
  assertCan(user.role, "hr.employee.manage");
  if ((input.phone && !isValidPhone(input.phone)) || (input.salary !== undefined && !validInt(input.salary, 1))) return fail("INVALID_INPUT");
  // Rule-02: identity and bank fields are owned by the employee, never edited here.
  await db.employee.update({
    where: { id },
    data: {
      phone: input.phone === undefined ? undefined : toLatinDigits(input.phone.trim()) || null,
      salary: input.salary,
      benefits: input.benefits,
      contractDuration: input.contractDuration,
      personnelNo: input.personnelNo,
    },
  });
  await audit(user.userId, "employee.update", "Employee", id);
  refresh();
  return OK;
}

/** Issues the unique, single-use link the employee uses to complete their profile. */
export async function sendProfileLink(employeeId: string): Promise<ActionResult<string>> {
  const user = await requireSession();
  assertCan(user.role, "hr.employee.manage");
  const employee = await db.employee.findUnique({ where: { id: employeeId } });
  if (!employee) return fail("NOT_FOUND");

  const token = randomBytes(24).toString("hex");
  await db.onboardingLink.create({
    data: { token, employeeId, positionId: employee.positionId, status: "NEW", phone: employee.phone },
  });
  await audit(user.userId, "employee.sendLink", "Employee", employeeId);
  refresh();
  return { ok: true, data: `/welcome/${token}` };
}

/* ═══════════════ Payroll ═══════════════ */

export async function updatePayrollRow(rowId: string, input: { bonus: number; deductions: number; status: string; notes: string }): Promise<ActionResult> {
  const user = await requireSession();
  assertCan(user.role, "hr.payroll.manage");
  const row = await db.payrollRow.findUnique({ where: { id: rowId } });
  if (!row) return fail("NOT_FOUND");

  const finalAmount = row.baseSalary + (input.bonus || 0) - (input.deductions || 0);
  if (!validInt(input.bonus) || !validInt(input.deductions) || !validInt(finalAmount)) return fail("INVALID_INPUT");
  await db.payrollRow.update({
    where: { id: rowId },
    data: {
      bonus: input.bonus || 0,
      deductions: input.deductions || 0,
      finalAmount,
      status: input.status,
      notes: input.notes || null,
      paidAt: input.status === "PAID" ? new Date() : null,
    },
  });
  await audit(user.userId, "payroll.update", "PayrollRow", rowId);
  refresh();
  return OK;
}

/** Opens the next monthly period, seeding one row per active employee (Rule-02). */
export async function openPayrollPeriod(): Promise<ActionResult> {
  const user = await requireSession();
  assertCan(user.role, "hr.payroll.manage");

  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth() + 1;
  const existing = await db.payrollPeriod.findUnique({ where: { year_month: { year, month } } });
  if (existing) return fail("PERIOD_EXISTS");

  const employees = await db.employee.findMany({ where: { status: "ACTIVE" } });
  await db.payrollPeriod.create({
    data: {
      year,
      month,
      label: new Intl.DateTimeFormat("fa-IR", { year: "numeric", month: "long" }).format(now),
      status: "OPEN",
      rows: {
        create: employees.map((e) => ({
          employeeId: e.id,
          baseSalary: e.salary,
          bonus: 0,
          deductions: 0,
          finalAmount: e.salary,
          status: "PENDING",
        })),
      },
    },
  });
  refresh();
  return OK;
}

/** Excel-compatible export — mandatory until a finance product exists (Rule-04). */
export async function exportPayrollCsv(periodId: string): Promise<ActionResult<string>> {
  const user = await requireSession();
  assertCan(user.role, "hr.payroll.manage");

  const rows = await db.payrollRow.findMany({
    where: { periodId },
    include: { employee: { include: { position: { include: { department: true, team: { include: { department: true } } } } } } },
    orderBy: { employee: { name: "asc" } },
  });

  const headers = ["personnelNo", "name", "department", "position", "baseSalary", "bonus", "deductions", "finalAmount", "status"];
  const csv = toCsv(
    rows.map((r) => ({
      personnelNo: r.employee.personnelNo ?? "",
      name: r.employee.name,
      department: r.employee.position?.department?.name ?? r.employee.position?.team?.department.name ?? "",
      position: r.employee.position?.title ?? "",
      baseSalary: r.baseSalary,
      bonus: r.bonus,
      deductions: r.deductions,
      finalAmount: r.finalAmount,
      status: r.status,
    })),
    headers,
  );
  await audit(user.userId, "payroll.export", "PayrollPeriod", periodId);
  return { ok: true, data: csv };
}

/* ═══════════════ Employee documents ═══════════════ */

export async function addEmployeeDocument(employeeId: string, title: string, fileName: string, file: Blob): Promise<ActionResult> {
  const user = await requireSession();
  assertCan(user.role, "hr.employee.manage");
  if (!title.trim()) return fail("MISSING_FIELDS");
  const upload = await attachment(file, fileName);
  if (!upload) return fail("BAD_ATTACHMENT");
  await db.employeeDocument.create({ data: { employeeId, title: title.trim(), ...upload } });
  refresh();
  return OK;
}

/** Approving a resignation continues the exit flow automatically (Rule-01). */
export async function approveResignation(employeeId: string): Promise<ActionResult> {
  const user = await requireSession();
  assertCan(user.role, "hr.offboarding.manage");
  const request = await db.offboardingRequest.findUnique({ where: { employeeId } });
  if (!request) return fail("NOT_FOUND");
  return approveOffboarding(request.id);
}

/* ═══════════════ Employee notifications ═══════════════ */

/**
 * Sends an announcement from Employee Management to the people it names. The
 * default audience is the whole organization; a narrower one is an explicit
 * list of departments (Employee Management, Rule-13/14). Delivery lands in
 * Self-Service → Inbox → Notifications & Onboarding.
 */
export async function createEmployeeNotification(input: {
  audience: "ALL" | "DEPARTMENT";
  departmentIds: string[];
  title: string;
  titleEn: string;
  body: string;
  bodyEn: string;
  fileName?: string;
  file?: Blob;
}): Promise<ActionResult> {
  const user = await requireSession();
  // The CEO and HR Director are the two roles allowed to broadcast (Rule-12).
  if (user.role !== "CEO" && user.role !== "HR_MANAGER") return fail("FORBIDDEN");
  if (!input.title.trim() || !input.body.trim()) return fail("MISSING_FIELDS");
  if (input.audience === "DEPARTMENT" && input.departmentIds.length === 0) return fail("NO_DEPARTMENT");

  const upload = await attachment(input.file, input.fileName);
  if (upload === null) return fail("BAD_ATTACHMENT");
  const announcement = await db.announcement.create({
    data: {
      title: input.title.trim(),
      titleEn: input.titleEn.trim() || input.title.trim(),
      body: input.body.trim(),
      bodyEn: input.bodyEn.trim() || null,
      scope: input.audience,
      authorName: user.name,
      ...upload,
      departments:
        input.audience === "DEPARTMENT"
          ? { create: input.departmentIds.map((departmentId) => ({ departmentId })) }
          : undefined,
    },
  });

  await audit(user.userId, "announcement.create", "Announcement", announcement.id, {
    audience: input.audience,
    departments: input.departmentIds.length,
  });
  revalidatePath("/me");
  revalidatePath("/hr");
  revalidatePath("/settings");
  return OK;
}
