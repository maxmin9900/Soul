/**
 * Mirror of the web app's `src/lib/permissions.ts`. Keep the two in sync —
 * the API must never grant more than the UI does.
 */

export type Role = "CEO" | "HR_MANAGER" | "DEPARTMENT_MANAGER" | "FINANCE_MANAGER" | "EMPLOYEE";

export interface SessionUser {
  userId: string;
  name: string;
  nameEn: string;
  email: string;
  role: Role;
  departmentId?: string | null;
  employeeId?: string | null;
}

export type Permission =
  | "ws.org"
  | "ws.talent"
  | "ws.hr"
  | "ws.reports"
  | "org.viewAll"
  | "org.startHiring"
  | "org.replacement"
  | "ta.request.viewAll"
  | "ta.candidate.decide"
  | "ta.candidate.intake"
  | "hr.employee.viewAll";

const CEO: Permission[] = [
  "ws.org", "ws.talent", "ws.hr", "ws.reports",
  "org.viewAll", "org.startHiring", "org.replacement",
  "ta.request.viewAll", "ta.candidate.decide", "ta.candidate.intake",
  "hr.employee.viewAll",
];

const HR_MANAGER: Permission[] = [...CEO];

const DEPARTMENT_MANAGER: Permission[] = [
  "ws.org", "ws.talent", "ws.reports",
  "org.startHiring", "org.replacement",
  "ta.candidate.decide",
];

const FINANCE_MANAGER: Permission[] = ["ws.talent", "ws.reports"];
const EMPLOYEE: Permission[] = [];

const MATRIX: Record<Role, Permission[]> = { CEO, HR_MANAGER, DEPARTMENT_MANAGER, FINANCE_MANAGER, EMPLOYEE };

export function can(role: Role, permission: Permission): boolean {
  return MATRIX[role].includes(permission);
}

export const hasPermission = can;
