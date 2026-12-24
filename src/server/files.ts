import "server-only";
import { db } from "./db";
import { can, type SessionUser } from "@/lib/permissions";

export const types: Record<string, string> = {
  pdf: "application/pdf", doc: "application/msword", docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  txt: "text/plain", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", csv: "text/csv",
};
export async function attachment(file?: Blob, name?: string) {
  if (!file || !file.size) return undefined;
  if (!(file instanceof Blob) || file.size > 10 * 1024 * 1024) return null;
  const fileName = (name ?? "").replace(/[\x00-\x1f\x7f/\\\u202a-\u202e]/g, "_").slice(-180);
  const ext = fileName.split(".").pop()?.toLowerCase() ?? "";
  if (!Object.hasOwn(types, ext)) return null;
  const bytes = new Uint8Array(await file.arrayBuffer());
  const head = Buffer.from(bytes.subarray(0, 16)).toString("latin1");
  if (ext === "pdf" && (!head.startsWith("%PDF-") || !Buffer.from(bytes.slice(-1024)).includes("%%EOF"))) return null;
  if (ext !== "pdf" && head.startsWith("%PDF-")) return null;
  return { fileName, fileBytes: bytes };
}

export async function employeeDept(user: SessionUser) {
  if (!user.employeeId) return null;
  const employee = await db.employee.findUnique({ where: { id: user.employeeId }, select: {
    position: { select: { departmentId: true, team: { select: { departmentId: true } } } }
  } });
  return employee?.position?.departmentId ?? employee?.position?.team?.departmentId ?? null;
}

export async function downloadFor(user: SessionUser, kind: string, id: string) {
  const select = { fileName: true, fileBytes: true } as const;
  if (kind === "report" || kind === "employee") {
    const where = can(user.role, "hr.employee.viewAll") ? { id } : user.employeeId ? { id, employeeId: user.employeeId } : null;
    if (!where) return null;
    return kind === "report" ? db.workReport.findFirst({ where, select }) : db.employeeDocument.findFirst({ where, select });
  }
  const admin = can(user.role, "set.manage");
  if (!admin && !user.employeeId) return null;
  const dept = await employeeDept(user);
  const assigned = dept ? { departments: { some: { departmentId: dept } } } : null;
  if (kind === "document" && (admin || assigned)) {
    return db.orgDocument.findFirst({ where: { id, ...(admin ? {} : assigned) }, select });
  }
  if (kind === "announcement") return db.announcement.findFirst({
    where: { id, ...(admin ? {} : { OR: [{ scope: "ALL" }, ...(assigned ? [{ scope: "DEPARTMENT", ...assigned }] : [])] }) }, select
  });
  return null;
}
