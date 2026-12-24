import "server-only";
import { db } from "../db";
import { parseJson } from "@/lib/utils";

export interface SettingsBoard {
  documents: {
    id: string;
    title: string;
    titleEn: string;
    kind: string;
    content: string | null;
    fileName: string | null;
    departmentIds: string[];
  }[];
  announcements: {
    id: string;
    title: string;
    titleEn: string;
    body: string;
    scope: string;
    departmentIds: string[];
    fileName: string | null;
    createdAt: string;
    reads: number;
  }[];
  connectors: {
    id: string;
    key: string;
    name: string;
    nameEn: string;
    category: string;
    method: string;
    status: string;
    externalId: string | null;
    qrToken: string | null;
    connectedAt: string | null;
  }[];
  messages: { id: string; key: string; title: string; titleEn: string; body: string; bodyEn: string; channel: string; event: string; enabled: boolean }[];
  statuses: { id: string; category: string; key: string; label: string; labelEn: string; color: string }[];
  approvalRoles: string[];
  departments: { id: string; name: string; nameEn: string }[];
  employeeCount: number;
}

export async function getSettings(): Promise<SettingsBoard> {
  const [documents, announcements, connectors, messages, statuses, config, departments, employeeCount] = await Promise.all([
    db.orgDocument.findMany({ orderBy: { createdAt: "desc" }, include: { departments: true } }),
    db.announcement.findMany({
      orderBy: { createdAt: "desc" },
      include: { _count: { select: { reads: true } }, departments: true },
    }),
    db.connector.findMany({ orderBy: [{ category: "asc" }, { createdAt: "asc" }] }),
    db.messageTemplate.findMany({ orderBy: { createdAt: "asc" } }),
    db.statusDefinition.findMany({ orderBy: [{ category: "asc" }, { sortOrder: "asc" }] }),
    db.approvalConfiguration.findFirst({ orderBy: { updatedAt: "desc" } }),
    db.department.findMany({ orderBy: { sortOrder: "asc" }, select: { id: true, name: true, nameEn: true } }),
    db.employee.count(),
  ]);

  return {
    documents: documents.map((d) => ({
      id: d.id,
      title: d.title,
      titleEn: d.titleEn,
      kind: d.kind,
      content: d.content,
      fileName: d.fileName,
      departmentIds: d.departments.map((x) => x.departmentId),
    })),
    announcements: announcements.map((a) => ({
      id: a.id,
      title: a.title,
      titleEn: a.titleEn,
      body: a.body,
      scope: a.scope,
      departmentIds: a.departments.map((d) => d.departmentId),
      fileName: a.fileName,
      createdAt: a.createdAt.toISOString(),
      reads: a._count.reads,
    })),
    connectors: connectors.map((c) => ({
      id: c.id,
      key: c.key,
      name: c.name,
      nameEn: c.nameEn,
      category: c.category,
      method: c.method,
      status: c.status,
      externalId: c.externalId,
      qrToken: c.qrToken,
      connectedAt: c.connectedAt?.toISOString() ?? null,
    })),
    messages: messages.map((m) => ({
      id: m.id,
      key: m.key,
      title: m.title,
      titleEn: m.titleEn,
      body: m.body,
      bodyEn: m.bodyEn,
      channel: m.channel,
      event: m.event,
      enabled: m.enabled,
    })),
    statuses: statuses.map((s) => ({ id: s.id, category: s.category, key: s.key, label: s.label, labelEn: s.labelEn, color: s.color })),
    approvalRoles: config ? parseJson<string[]>(config.roles, []) : ["CEO", "FINANCE_MANAGER"],
    departments,
    employeeCount,
  };
}
