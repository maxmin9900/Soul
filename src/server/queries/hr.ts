import "server-only";
import { db } from "../db";
import { departmentScope, type SessionUser } from "@/lib/permissions";
import { daysBetween } from "@/lib/utils";

export interface EmployeeRow {
  id: string;
  name: string;
  nameEn: string;
  email: string;
  phone: string | null;
  avatar: string;
  personnelNo: string | null;
  nationalId: string | null;
  bankAccount: string | null;
  sheba: string | null;
  positionId: string | null;
  positionTitle: string | null;
  positionTitleEn: string | null;
  departmentName: string | null;
  departmentNameEn: string | null;
  teamName: string | null;
  teamNameEn: string | null;
  startDate: string | null;
  contractType: string;
  contractDuration: string | null;
  contractEndDate: string | null;
  salary: number;
  probationSalary: number;
  probationMonths: number;
  benefits: string | null;
  status: string;
  hasOnboarding: boolean;
  onboardingComplete: boolean;
  documents: { id: string; title: string; fileName: string | null; kind: string; createdAt: string }[];
  workReports: { content: string | null; fileName: string | null; id: string; title: string; periodLabel: string | null; createdAt: string }[];
  systems: string[];
  equipment: string[];
  payments: { period: string; finalAmount: number; status: string }[];
}

export interface OnboardingRow {
  id: string;
  employeeId: string;
  employeeName: string;
  employeeNameEn: string;
  positionTitle: string | null;
  departmentName: string | null;
  status: string;
  startedAt: string;
  completedAt: string | null;
  /** Time to Productive: start of onboarding → last item checked. */
  daysToProductive: number | null;
  items: { id: string; type: string; label: string; labelEn: string; description: string | null; checked: boolean; signature: string | null; signedAt: string | null }[];
}

export interface OffboardingRow {
  id: string;
  employeeId: string;
  employeeName: string;
  employeeNameEn: string;
  positionTitle: string | null;
  departmentName: string | null;
  source: string;
  status: string;
  requestDate: string;
  approvedDate: string | null;
  exitDate: string | null;
  notes: string | null;
  items: { id: string; type: string; label: string; labelEn: string; checked: boolean }[];
}

export interface TemplateRow {
  id: string;
  name: string;
  departmentId: string | null;
  departmentName: string | null;
  positionId: string | null;
  positionTitle: string | null;
  items: { id: string; type: string; label: string; labelEn: string; description: string | null }[];
}

export interface PayrollRowView {
  id: string;
  employeeId: string;
  employeeName: string;
  employeeNameEn: string;
  departmentName: string | null;
  positionTitle: string | null;
  baseSalary: number;
  bonus: number;
  deductions: number;
  finalAmount: number;
  status: string;
  notes: string | null;
}

export interface HrBoard {
  employees: EmployeeRow[];
  onboarding: OnboardingRow[];
  offboarding: OffboardingRow[];
  templates: TemplateRow[];
  periods: { id: string; label: string; year: number; month: number; status: string }[];
  activePeriodId: string | null;
  payroll: PayrollRowView[];
  payrollTotals: { total: number; paid: number; outstanding: number };
  departments: { id: string; name: string; nameEn: string }[];
  vacancies: {
    id: string;
    name: string;
    nameEn: string;
    teams: { id: string; name: string; nameEn: string; positions: { id: string; title: string; titleEn: string }[] }[];
    headPositions: { id: string; title: string; titleEn: string }[];
  }[];
  canManage: boolean;
}

function positionContext(p: {
  title: string;
  titleEn: string;
  department: { name: string; nameEn: string } | null;
  team: { name: string; nameEn: string; department: { name: string; nameEn: string } } | null;
} | null) {
  if (!p) return { positionTitle: null, positionTitleEn: null, departmentName: null, departmentNameEn: null, teamName: null, teamNameEn: null };
  const dept = p.department ?? p.team?.department ?? null;
  return {
    positionTitle: p.title,
    positionTitleEn: p.titleEn,
    departmentName: dept?.name ?? null,
    departmentNameEn: dept?.nameEn ?? null,
    teamName: p.team?.name ?? null,
    teamNameEn: p.team?.nameEn ?? null,
  };
}

export async function getHrBoard(user: SessionUser, periodId?: string): Promise<HrBoard> {
  const scope = departmentScope(user);
  const scopeFilter = scope
    ? { OR: [{ position: { departmentId: scope } }, { position: { team: { departmentId: scope } } }] }
    : {};

  const positionInclude = {
    department: { select: { name: true, nameEn: true } },
    team: { select: { name: true, nameEn: true, department: { select: { name: true, nameEn: true } } } },
  } as const;

  const [employeeRows, onboardingRows, offboardingRows, templateRows, periods, departments, vacancyRows] = await Promise.all([
    db.employee.findMany({
      where: scopeFilter,
      orderBy: [{ status: "asc" }, { name: "asc" }],
      include: {
        position: { include: positionInclude },
        onboardingRecord: { include: { items: true } },
        documents: { orderBy: { createdAt: "desc" } },
        workReports: { orderBy: { createdAt: "desc" } },
        payrollRows: { include: { period: true }, orderBy: [{ period: { year: "desc" } }, { period: { month: "desc" } }], take: 12 },
      },
    }),
    db.onboardingRecord.findMany({
      orderBy: { startedAt: "desc" },
      include: { items: { orderBy: { id: "asc" } }, employee: { include: { position: { include: positionInclude } } } },
    }),
    db.offboardingRequest.findMany({
      orderBy: { requestDate: "desc" },
      include: { items: true, employee: { include: { position: { include: positionInclude } } } },
    }),
    db.accessProvisioningTemplate.findMany({
      orderBy: { createdAt: "asc" },
      include: { items: true, department: { select: { name: true } }, position: { select: { title: true } } },
    }),
    db.payrollPeriod.findMany({ orderBy: [{ year: "desc" }, { month: "desc" }] }),
    db.department.findMany({ orderBy: { sortOrder: "asc" }, select: { id: true, name: true, nameEn: true } }),
    db.department.findMany({
      orderBy: { sortOrder: "asc" },
      include: {
        positions: { where: { kind: "DEPT_HEAD", status: { not: "FILLED" } }, select: { id: true, title: true, titleEn: true } },
        teams: {
          orderBy: { sortOrder: "asc" },
          include: { positions: { where: { status: { not: "FILLED" } }, select: { id: true, title: true, titleEn: true } } },
        },
      },
    }),
  ]);

  const activePeriodId = periodId ?? periods.find((p) => p.status === "OPEN")?.id ?? periods[0]?.id ?? null;
  const payrollRows = activePeriodId
    ? await db.payrollRow.findMany({
        where: { periodId: activePeriodId, employee: scopeFilter },
        include: { employee: { include: { position: { include: positionInclude } } } },
        orderBy: { employee: { name: "asc" } },
      })
    : [];

  const employees: EmployeeRow[] = employeeRows.map((e) => {
    const ctx = positionContext(e.position);
    const record = e.onboardingRecord;
    return {
      id: e.id,
      name: e.name,
      nameEn: e.nameEn,
      email: e.email,
      phone: e.phone,
      avatar: e.avatar,
      personnelNo: e.personnelNo,
      nationalId: e.nationalId,
      bankAccount: e.bankAccount,
      sheba: e.sheba,
      positionId: e.positionId,
      ...ctx,
      startDate: e.startDate?.toISOString() ?? null,
      contractType: e.contractType,
      contractDuration: e.contractDuration,
      contractEndDate: e.contractEndDate?.toISOString() ?? null,
      salary: e.salary,
      probationSalary: e.probationSalary,
      probationMonths: e.probationMonths,
      benefits: e.benefits,
      status: e.status,
      hasOnboarding: Boolean(record),
      onboardingComplete: record?.status === "COMPLETED",
      documents: e.documents.map((d) => ({ id: d.id, title: d.title, fileName: d.fileName, kind: d.kind, createdAt: d.createdAt.toISOString() })),
      workReports: e.workReports.map((w) => ({ content: w.content, fileName: w.fileName, id: w.id, title: w.title, periodLabel: w.periodLabel, createdAt: w.createdAt.toISOString() })),
      systems: record?.items.filter((i) => i.type === "SYSTEM" && i.checked).map((i) => i.label) ?? [],
      equipment: record?.items.filter((i) => i.type === "EQUIPMENT" && i.checked).map((i) => i.label) ?? [],
      payments: e.payrollRows.map((r) => ({ period: r.period.label, finalAmount: r.finalAmount, status: r.status })),
    };
  });

  const onboarding: OnboardingRow[] = onboardingRows
    .filter((r) => !scope || employees.some((e) => e.id === r.employeeId))
    .map((r) => {
      const ctx = positionContext(r.employee.position);
      const lastChecked = r.items.filter((i) => i.checked && i.checkedAt).map((i) => i.checkedAt!.getTime()).sort((a, b) => b - a)[0];
      return {
        id: r.id,
        employeeId: r.employeeId,
        employeeName: r.employee.name,
        employeeNameEn: r.employee.nameEn,
        positionTitle: ctx.positionTitle,
        departmentName: ctx.departmentName,
        status: r.status,
        startedAt: r.startedAt.toISOString(),
        completedAt: r.completedAt?.toISOString() ?? null,
        daysToProductive: r.completedAt
          ? daysBetween(r.startedAt, r.completedAt)
          : lastChecked
            ? daysBetween(r.startedAt, new Date(lastChecked))
            : null,
        items: r.items.map((i) => ({
          id: i.id,
          type: i.type,
          label: i.label,
          labelEn: i.labelEn,
          description: i.description,
          checked: i.checked,
          signature: i.signature,
          signedAt: i.signedAt?.toISOString() ?? null,
        })),
      };
    });

  const offboarding: OffboardingRow[] = offboardingRows
    .filter((r) => !scope || employees.some((e) => e.id === r.employeeId))
    .map((r) => {
      const ctx = positionContext(r.employee.position);
      return {
        id: r.id,
        employeeId: r.employeeId,
        employeeName: r.employee.name,
        employeeNameEn: r.employee.nameEn,
        positionTitle: ctx.positionTitle,
        departmentName: ctx.departmentName,
        source: r.source,
        status: r.status,
        requestDate: r.requestDate.toISOString(),
        approvedDate: r.approvedDate?.toISOString() ?? null,
        exitDate: r.exitDate?.toISOString() ?? null,
        notes: r.notes,
        items: r.items.map((i) => ({ id: i.id, type: i.type, label: i.label, labelEn: i.labelEn, checked: i.checked })),
      };
    });

  const payroll: PayrollRowView[] = payrollRows.map((r) => {
    const ctx = positionContext(r.employee.position);
    return {
      id: r.id,
      employeeId: r.employeeId,
      employeeName: r.employee.name,
      employeeNameEn: r.employee.nameEn,
      departmentName: ctx.departmentName,
      positionTitle: ctx.positionTitle,
      baseSalary: r.baseSalary,
      bonus: r.bonus,
      deductions: r.deductions,
      finalAmount: r.finalAmount,
      status: r.status,
      notes: r.notes,
    };
  });

  return {
    employees,
    onboarding,
    offboarding,
    templates: templateRows.map((tpl) => ({
      id: tpl.id,
      name: tpl.name,
      departmentId: tpl.departmentId,
      departmentName: tpl.department?.name ?? null,
      positionId: tpl.positionId,
      positionTitle: tpl.position?.title ?? null,
      items: tpl.items.map((i) => ({ id: i.id, type: i.type, label: i.label, labelEn: i.labelEn, description: i.description })),
    })),
    periods: periods.map((p) => ({ id: p.id, label: p.label, year: p.year, month: p.month, status: p.status })),
    activePeriodId,
    payroll,
    payrollTotals: {
      total: payroll.reduce((s, r) => s + r.finalAmount, 0),
      paid: payroll.filter((r) => r.status === "PAID").reduce((s, r) => s + r.finalAmount, 0),
      outstanding: payroll.filter((r) => r.status !== "PAID").reduce((s, r) => s + r.finalAmount, 0),
    },
    departments,
    vacancies: vacancyRows.map((d) => ({
      id: d.id,
      name: d.name,
      nameEn: d.nameEn,
      headPositions: d.positions,
      teams: d.teams.map((tm) => ({ id: tm.id, name: tm.name, nameEn: tm.nameEn, positions: tm.positions })),
    })),
    canManage: user.role === "HR_MANAGER" || user.role === "CEO",
  };
}
