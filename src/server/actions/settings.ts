"use server";
import { attachment } from "../files";

import { revalidatePath } from "next/cache";
import { randomBytes } from "crypto";
import { db } from "../db";
import { audit, requireSession } from "../auth";
import { assertCan } from "@/lib/permissions";

export type ActionResult<T = undefined> = { ok: true; data?: T } | { ok: false; error: string };
const OK = { ok: true } as const;
function fail(error: string): { ok: false; error: string } {
  return { ok: false, error };
}

function refresh() {
  revalidatePath("/settings");
  revalidatePath("/me");
  revalidatePath("/talent");
  revalidatePath("/hr");
}

/* ═══════════════ Documents & announcements ═══════════════ */

export async function saveDocument(input: {
  id?: string;
  title: string;
  titleEn: string;
  kind: "FILE" | "TEXT";
  content: string;
  fileName: string;
  file?: Blob;
  departmentIds: string[];
}): Promise<ActionResult> {
  const user = await requireSession();
  assertCan(user.role, "set.manage");
  if (!input.title.trim() || !(input.kind === "FILE" ? input.fileName : input.content)?.trim()) return fail("MISSING_FIELDS");
  // Rule-01: a document must be assigned somewhere, or onboarding can't use it.
  if (input.departmentIds.length === 0) return fail("NO_DEPARTMENT");

  const uploaded = input.kind === "FILE" ? await attachment(input.file, input.fileName) : undefined;
  if (uploaded === null) return fail("BAD_ATTACHMENT");
  if (input.kind === "FILE" && !uploaded && !(input.id && await db.orgDocument.findFirst({
    where: { id: input.id, kind: "FILE", fileBytes: { not: null } }, select: { id: true },
  }))) return fail("BAD_ATTACHMENT");
  const data = {
    title: input.title.trim(),
    titleEn: input.titleEn.trim() || input.title.trim(),
    kind: input.kind,
    content: input.kind === "TEXT" ? input.content.trim() || null : null,
    ...(input.kind === "FILE" ? uploaded : { fileName: null, fileBytes: null }),
  };

  if (input.id) {
    await db.orgDocument.update({
      where: { id: input.id },
      data: { ...data, departments: { deleteMany: {}, create: input.departmentIds.map((departmentId) => ({ departmentId })) } },
    });
  } else {
    await db.orgDocument.create({
      data: { ...data, departments: { create: input.departmentIds.map((departmentId) => ({ departmentId })) } },
    });
  }
  await audit(user.userId, "document.save", "OrgDocument", input.id ?? null);
  refresh();
  return OK;
}

export async function deleteDocument(id: string): Promise<ActionResult> {
  const user = await requireSession();
  assertCan(user.role, "set.manage");
  await db.orgDocument.delete({ where: { id } });
  refresh();
  return OK;
}

/** Broadcast by default; optionally narrowed to one department (Rule-03). */
export async function saveAnnouncement(input: { file?: Blob; fileName?: string; title: string; titleEn: string; body: string; bodyEn: string; departmentId: string }): Promise<ActionResult> {
  const user = await requireSession();
  assertCan(user.role, "set.manage");
  if (!input.title.trim() || !input.body.trim()) return fail("MISSING_FIELDS");

  const upload = await attachment(input.file, input.fileName);
  if (upload === null) return fail("BAD_ATTACHMENT");
  await db.announcement.create({
    data: {
      ...upload,
      title: input.title.trim(),
      titleEn: input.titleEn.trim() || input.title.trim(),
      body: input.body.trim(),
      bodyEn: input.bodyEn.trim() || null,
      scope: input.departmentId ? "DEPARTMENT" : "ALL",
      authorName: user.name,
      departments: input.departmentId ? { create: [{ departmentId: input.departmentId }] } : undefined,
    },
  });
  await audit(user.userId, "announcement.create", "Announcement");
  refresh();
  return OK;
}

export async function deleteAnnouncement(id: string): Promise<ActionResult> {
  const user = await requireSession();
  assertCan(user.role, "set.manage");
  await db.announcement.delete({ where: { id } });
  refresh();
  return OK;
}

/* ═══════════════ Connectors ═══════════════ */

export async function saveConnector(input: {
  id?: string;
  key: string;
  name: string;
  nameEn: string;
  category: "JOB_BOARD" | "ONBOARDING";
  method: "NUMBER_ID" | "QR_CODE";
}): Promise<ActionResult> {
  const user = await requireSession();
  assertCan(user.role, "set.manage");
  if (!input.key.trim() || !input.name.trim()) return fail("MISSING_FIELDS");

  const data = {
    name: input.name.trim(),
    nameEn: input.nameEn.trim() || input.name.trim(),
    category: input.category,
    method: input.method,
  };
  if (input.id) {
    await db.connector.update({ where: { id: input.id }, data });
  } else {
    const taken = await db.connector.findUnique({ where: { key: input.key.trim() } });
    if (taken) return fail("KEY_TAKEN");
    await db.connector.create({ data: { key: input.key.trim(), ...data, status: "DISCONNECTED" } });
  }
  refresh();
  return OK;
}

/**
 * Two ways to connect (Rule-02..04): send an ID to the target service, or
 * generate a QR for them to scan. Either way the connector waits in PENDING
 * until the other side confirms.
 */
export async function requestConnection(id: string, externalId?: string): Promise<ActionResult<string>> {
  const user = await requireSession();
  assertCan(user.role, "set.manage");
  const connector = await db.connector.findUnique({ where: { id } });
  if (!connector) return fail("NOT_FOUND");

  if (connector.method === "NUMBER_ID") {
    if (!externalId?.trim()) return fail("MISSING_FIELDS");
    await db.connector.update({ where: { id }, data: { status: "PENDING", externalId: externalId.trim(), qrToken: null } });
    await audit(user.userId, "connector.request", "Connector", id);
    return { ok: true };
  }

  const qrToken = randomBytes(12).toString("hex");
  await db.connector.update({ where: { id }, data: { status: "PENDING", qrToken } });
  await audit(user.userId, "connector.request", "Connector", id);
  refresh();
  return { ok: true, data: qrToken };
}

/** Stands in for the target service's confirmation callback. */
export async function confirmConnection(id: string): Promise<ActionResult> {
  const user = await requireSession();
  assertCan(user.role, "set.manage");
  await db.connector.update({ where: { id }, data: { status: "CONNECTED", connectedAt: new Date() } });
  await audit(user.userId, "connector.connect", "Connector", id);
  refresh();
  return OK;
}

export async function disconnectConnector(id: string): Promise<ActionResult> {
  const user = await requireSession();
  assertCan(user.role, "set.manage");
  await db.connector.update({ where: { id }, data: { status: "DISCONNECTED", connectedAt: null, qrToken: null } });
  refresh();
  return OK;
}

/* ═══════════════ Message templates & delivery ═══════════════ */

export async function saveMessageTemplate(input: {
  id: string;
  title: string;
  body: string;
  bodyEn: string;
  channel: "SMS" | "EMAIL" | "IN_APP";
  enabled: boolean;
}): Promise<ActionResult> {
  const user = await requireSession();
  assertCan(user.role, "set.manage");
  await db.messageTemplate.update({
    where: { id: input.id },
    data: { title: input.title.trim(), body: input.body.trim(), bodyEn: input.bodyEn.trim(), channel: input.channel, enabled: input.enabled },
  });
  await audit(user.userId, "messageTemplate.save", "MessageTemplate", input.id);
  refresh();
  return OK;
}

/* ═══════════════ Statuses ═══════════════ */

export async function saveStatus(input: { id: string; label: string; labelEn: string; color: string }): Promise<ActionResult> {
  const user = await requireSession();
  assertCan(user.role, "set.manage");
  await db.statusDefinition.update({
    where: { id: input.id },
    data: { label: input.label.trim(), labelEn: input.labelEn.trim(), color: input.color },
  });
  refresh();
  return OK;
}
