// Role/permission matrix for the six Soul workspaces.
//
// The product defines four operating roles (CEO, HR Director, Department
// Manager, Employee). FINANCE_MANAGER exists only so a CFO can sit in a
// hiring request's approval chain — per the Talent PRD (Rule-09) the CFO never
// works inside the Talent workspace, they only decide on approvals.

export type Role =
  | "CEO"
  | "HR_MANAGER"
  | "DEPARTMENT_MANAGER"
  | "FINANCE_MANAGER"
  | "EMPLOYEE";

export interface SessionUser {
  userId: string;
  name: string;
  nameEn: string;
  email: string;
  role: Role;
  departmentId?: string | null;
  employeeId?: string | null;
}

export type WorkspaceId = "org" | "talent" | "hr" | "ess" | "reports" | "settings";

export type Permission =
  // ── Workspaces ─────────────────────────────────────────────
  | "ws.org"
  | "ws.talent"
  | "ws.hr"
  | "ws.ess"
  | "ws.reports"
  | "ws.settings"
  // ── Organization ───────────────────────────────────────────
  | "org.department.manage" // create / edit / delete departments
  | "org.team.manage"
  | "org.position.manage"
  | "org.viewAll" // whole chart vs. own department only
  | "org.startHiring"
  | "org.replacement"
  | "org.terminate"
  | "org.cancelHiring"
  // ── Talent Acquisition ─────────────────────────────────────
  | "ta.request.createManual" // the "+ New Request" button — CEO/HR only
  | "ta.request.viewAll"
  | "ta.request.cancel"
  | "ta.approvalConfig"
  | "ta.jd.edit"
  | "ta.jd.approve" // final JD approval + channel selection — HR only
  | "ta.candidate.decide" // select / reject
  | "ta.interview.manage"
  | "ta.interview.record"
  | "ta.offer.manage"
  // ── HR Operations ──────────────────────────────────────────
  | "hr.employee.manage"
  | "hr.employee.viewAll"
  | "hr.onboarding.manage"
  | "hr.offboarding.manage"
  | "hr.payroll.manage"
  | "hr.template.manage"
  // ── Reports ────────────────────────────────────────────────
  | "rep.viewAll"
  // ── Settings ───────────────────────────────────────────────
  | "set.manage";

const CEO: Permission[] = [
  "ws.org", "ws.talent", "ws.hr", "ws.ess", "ws.reports", "ws.settings",
  "org.department.manage", "org.team.manage", "org.position.manage", "org.viewAll",
  "org.startHiring", "org.replacement", "org.terminate", "org.cancelHiring",
  "ta.request.createManual", "ta.request.viewAll", "ta.request.cancel", "ta.approvalConfig",
  // Scheduling an interview and recording its outcome are the same job, so the
  // two permissions travel together — the UI already gates them as one.
  "ta.jd.edit", "ta.candidate.decide", "ta.interview.manage", "ta.interview.record",
  "ta.offer.manage",
  // The CEO carries the same HR authority as the HR manager — the HR Ops
  // workspace shows them the same controls, and the notification epic names
  // both roles explicitly (Rule-12). Withholding these made the buttons throw.
  "hr.employee.manage", "hr.employee.viewAll", "hr.onboarding.manage",
  "hr.offboarding.manage", "hr.payroll.manage", "hr.template.manage",
  "rep.viewAll",
  "set.manage",
];

const HR_MANAGER: Permission[] = [
  "ws.org", "ws.talent", "ws.hr", "ws.ess", "ws.reports", "ws.settings",
  "org.department.manage", "org.team.manage", "org.position.manage", "org.viewAll",
  "org.startHiring", "org.replacement", "org.terminate", "org.cancelHiring",
  "ta.request.createManual", "ta.request.viewAll", "ta.request.cancel", "ta.approvalConfig",
  "ta.jd.edit", "ta.jd.approve", "ta.candidate.decide", "ta.interview.manage",
  "ta.interview.record", "ta.offer.manage",
  "hr.employee.manage", "hr.employee.viewAll", "hr.onboarding.manage", "hr.offboarding.manage",
  "hr.payroll.manage", "hr.template.manage",
  "rep.viewAll",
  "set.manage",
];

// Scoped to their own department everywhere — the scope is enforced in queries,
// not by withholding the permission.
const DEPARTMENT_MANAGER: Permission[] = [
  "ws.org", "ws.talent", "ws.ess", "ws.reports", "ws.settings",
  "org.team.manage", "org.position.manage",
  "org.startHiring", "org.replacement", "org.terminate", "org.cancelHiring",
  "ta.jd.edit", "ta.candidate.decide", "ta.interview.record",
];

// The CFO only decides on approval chain items; no workspace tooling.
const FINANCE_MANAGER: Permission[] = ["ws.talent", "ws.ess", "ws.reports", "ws.settings"];

const EMPLOYEE: Permission[] = ["ws.ess", "ws.settings"];

const MATRIX: Record<Role, Permission[]> = {
  CEO,
  HR_MANAGER,
  DEPARTMENT_MANAGER,
  FINANCE_MANAGER,
  EMPLOYEE,
};

export function can(role: Role, permission: Permission): boolean {
  return MATRIX[role].includes(permission);
}

export function assertCan(role: Role, permission: Permission) {
  if (!can(role, permission)) throw new Error("FORBIDDEN");
}

/** Workspaces this role may open, in sidebar order. */
export function visibleWorkspaces(role: Role): WorkspaceId[] {
  const order: { id: WorkspaceId; perm: Permission }[] = [
    { id: "org", perm: "ws.org" },
    { id: "talent", perm: "ws.talent" },
    { id: "hr", perm: "ws.hr" },
    { id: "ess", perm: "ws.ess" },
    { id: "reports", perm: "ws.reports" },
    { id: "settings", perm: "ws.settings" },
  ];
  return order.filter((w) => can(role, w.perm)).map((w) => w.id);
}

/** Null means "the whole organization"; a string limits reads to that department. */
export function departmentScope(user: SessionUser): string | null {
  if (user.role === "DEPARTMENT_MANAGER") return user.departmentId ?? "__none__";
  return null;
}
