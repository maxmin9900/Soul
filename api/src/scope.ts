import type { Principal } from "./auth/principal";
import { forbidden } from "./errors";

/**
 * A DEPARTMENT_MANAGER only ever sees its own department (Organization PRD,
 * Rule-05). With no department we resolve to a sentinel so the query returns
 * nothing rather than silently widening.
 */
export const NO_DEPARTMENT = "__none__";

export function scopedDepartmentId(me: Principal): string | null {
  if (me.role !== "DEPARTMENT_MANAGER") return null;
  return me.departmentId ?? NO_DEPARTMENT;
}

/** `{ departmentId: <own> }` for a DEPARTMENT_MANAGER, `{}` for everyone else. */
export function departmentFilter(me: Principal): { departmentId?: string } {
  const id = scopedDepartmentId(me);
  return id ? { departmentId: id } : {};
}

/**
 * A position hangs off a department directly (department head) or through its
 * team, so scoping one needs both branches.
 */
export function positionScopeFilter(me: Principal) {
  const id = scopedDepartmentId(me);
  return id ? { OR: [{ departmentId: id }, { team: { departmentId: id } }] } : {};
}

/** Throws 403 when a DEPARTMENT_MANAGER reaches outside its department. */
export function assertDepartmentScope(me: Principal, departmentId: string | null | undefined): void {
  const id = scopedDepartmentId(me);
  if (id && departmentId !== id) throw forbidden("This resource is outside your department.");
}
