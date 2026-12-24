import type { Role, SessionUser } from "../permissions";

export interface Principal extends SessionUser {
  /** How the caller authenticated. */
  kind: "jwt" | "api-key";
  /**
   * Actor id written to AuditLog.actorId. Null for API-key callers that are not bound to a
   * real User row (AuditLog.actorId is a FK — a synthetic id would break the insert).
   */
  auditActorId: string | null;
  /** Non-secret label used in logs and as `byName` on Activity/RequestHistory rows. */
  label: string;
}

export function principalRole(p: Principal): Role {
  return p.role;
}
