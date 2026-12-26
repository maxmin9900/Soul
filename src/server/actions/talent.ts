"use server";

import { revalidatePath } from "next/cache";
import { randomBytes } from "crypto";
import { isValidEmail, isValidPhone, missingJD, validDate, validHttpUrl, validInt, validSalaryRange, toLatinDigits } from "@/lib/validation";
import { nextRequestCode } from "../request-code";
import { db } from "../db";
import { audit, requireSession } from "../auth";
import { assertCan, departmentScope, type Role, type SessionUser } from "@/lib/permissions";
import { generateJD, analyzeResume } from "../ai/gateway";
import { alertHR } from "../handoff";
import { provisionOnboarding } from "../onboarding";
import { parseJson } from "@/lib/utils";

export type ActionResult<T = undefined> = { ok: true; data?: T } | { ok: false; error: string };

const OK = { ok: true } as const;
function fail(error: string): { ok: false; error: string } {
  return { ok: false, error };
}

function refresh() {
  revalidatePath("/onboarding");
  revalidatePath("/me");
  revalidatePath("/talent");
  revalidatePath("/org");
  revalidatePath("/reports");
  revalidatePath("/hr");
}

async function logActivity(requestId: string, type: string, message: string, messageEn: string, actor: string) {
  await db.activity.create({ data: { requestId, type, message, messageEn, actor } });
}

async function loadRequest(id: string) {
  return db.hiringRequest.findUnique({
    where: { id },
    include: { approvals: { orderBy: { order: "asc" } }, jobDescription: true, candidates: true, position: true },
  });
}

/** Department managers are limited to their own department's requests. */
async function assertRequestAccess(user: SessionUser, requestId: string) {
  const scope = departmentScope(user);
  if (!scope) return;
  const req = await db.hiringRequest.findUnique({
    where: { id: requestId },
    select: { departmentId: true },
  });
  if (!req) throw new Error("NOT_FOUND");
  if (req.departmentId !== scope) throw new Error("FORBIDDEN");
}

/* ═══════════════ Stage 01 — Request & Approval ═══════════════ */

export async function createManualRequest(input: {
  positionId: string;
  salaryRange: string;
  priority: string;
  reason: string;
  level: string;
}): Promise<ActionResult<string>> {
  const user = await requireSession();
  // Stage 01: only the CEO and HR Director may add a request from inside Talent.
  assertCan(user.role, "ta.request.createManual");

  const pos = await db.position.findUnique({
    where: { id: input.positionId },
    include: { department: true, team: { include: { department: true } } },
  });
  if (!pos) return fail("NOT_FOUND");

  // Rule-01: one active request per position.
  const active = await db.hiringRequest.findFirst({
    where: { positionId: pos.id, status: { in: ["PENDING", "APPROVED"] } },
    select: { id: true },
  });
  if (active) return fail("REQUEST_ALREADY_ACTIVE");

  const config = await db.approvalConfiguration.findFirst({ orderBy: { updatedAt: "desc" } });
  const roles = config ? parseJson<string[]>(config.roles, ["CEO"]) : ["CEO", "FINANCE_MANAGER"];

  if (input.salaryRange && !validSalaryRange(input.salaryRange)) return fail("INVALID_INPUT");
  const code = await nextRequestCode();

  const department = pos.department ?? pos.team?.department ?? null;
  const request = await db.hiringRequest.create({
    data: {
      code,
      positionId: pos.id,
      positionTitle: pos.title,
      positionTitleEn: pos.titleEn,
      departmentName: department?.name ?? "—",
      departmentNameEn: department?.nameEn ?? "—",
      departmentId: department?.id ?? null,
      teamName: pos.team?.name ?? null,
      teamNameEn: pos.team?.nameEn ?? null,
      employmentLevel: input.level || null,
      employmentType: "FULL_TIME",
      reason: input.reason === "REPLACEMENT" ? "REPLACEMENT" : "NEW_POSITION",
      salaryRange: input.salaryRange || null,
      priority: input.priority || "MEDIUM",
      stage: 1,
      status: "PENDING",
      requestedById: user.userId,
      requestedByName: user.name,
      requestedByNameEn: user.nameEn,
      approvals: { create: roles.map((role, order) => ({ role, order, status: "PENDING" })) },
      activities: {
        create: { type: "CREATED", message: "درخواست به‌صورت دستی ثبت شد", messageEn: "Request added manually", actor: user.name },
      },
    },
  });

  if (pos.status === "VACANT") await db.position.update({ where: { id: pos.id }, data: { status: "HIRING" } });

  await audit(user.userId, "hiringRequest.create", "HiringRequest", request.id, { code });
  refresh();
  return { ok: true, data: request.id };
}

/** The chain is read from configuration, never hard-coded (Stage 01, Rule-05). */
export async function saveApprovalConfig(roles: string[]): Promise<ActionResult> {
  const user = await requireSession();
  assertCan(user.role, "ta.approvalConfig");
  const allowed: Role[] = ["CEO", "FINANCE_MANAGER", "HR_MANAGER", "DEPARTMENT_MANAGER"];
  const clean = [...new Set(roles.filter((r): r is Role => allowed.includes(r as Role)))];
  if (clean.length === 0) return fail("CHAIN_EMPTY");

  await db.approvalConfiguration.create({ data: { roles: JSON.stringify(clean), updatedBy: user.name } });
  await audit(user.userId, "approvalConfig.update", "ApprovalConfiguration", null, { roles: clean });
  refresh();
  return OK;
}

export async function editPendingRequest(requestId: string, salaryRange: string, priority: string): Promise<ActionResult> {
  const user = await requireSession();
  assertCan(user.role, "ta.request.createManual");
  if ((salaryRange && !validSalaryRange(salaryRange)) || !["LOW", "MEDIUM", "HIGH"].includes(priority)) return fail("INVALID_INPUT");
  const result = await db.$transaction(async tx => {
    await tx.$queryRaw`SELECT id FROM "HiringRequest" WHERE id=${requestId} FOR UPDATE`;
    const request = await tx.hiringRequest.findUnique({ where: { id: requestId } });
    if (request?.stage !== 1 || request.status !== "PENDING") return fail("REQUEST_LOCKED");
    if (request.priority === priority && (request.salaryRange ?? "") === salaryRange) return OK;
    await tx.hiringRequest.update({ where: { id: requestId }, data: { salaryRange: salaryRange || null, priority } });
    // The existing approvals describe the previous budget. Keep the history and request fresh decisions.
    await tx.requestApproval.updateMany({ where: { requestId, status: "APPROVED" },
      data: { status: "PENDING", actorName: null, note: null, decidedAt: null } });
    await tx.notification.updateMany({ where: { link: { startsWith: "/talent?request=" + requestId + "&approval=" } }, data: { read: false } });
    await tx.activity.create({ data: { requestId, type: "REQUEST_EDITED", actor: user.name,
      message: "درخواست ویرایش شد و در انتظار تأیید است.", messageEn: "Request updated and awaiting approval." } });
    return OK;
  });
  if (result.ok) {
    await audit(user.userId, "hiringRequest.edit", "HiringRequest", requestId);
    refresh();
  }
  return result;
}

export async function decideApproval(requestId: string, approvalId: string, decision: "APPROVE" | "REJECT", note?: string): Promise<ActionResult> {
  const user = await requireSession();
  if (decision !== "APPROVE" && decision !== "REJECT") return fail("FORBIDDEN");
  await assertRequestAccess(user, requestId);
  const outcome = await db.$transaction(async tx => {
    await tx.$queryRaw`SELECT id FROM "HiringRequest" WHERE id=${requestId} FOR UPDATE`;
    const record = (requestId: string, type: string, message: string, messageEn: string, actor: string) =>
      tx.activity.create({ data: { requestId, type, message, messageEn, actor } });
    const request = await tx.hiringRequest.findUnique({ where: { id: requestId }, include: { approvals: true } });
    if (!request) return fail("NOT_FOUND");
    if (request.status !== "PENDING" || request.stage !== 1) return fail("REQUEST_LOCKED");
  
    const approval = request.approvals.find((a) => a.id === approvalId);
    if (!approval) return fail("NOT_FOUND");
    // Only the role named in the chain may decide on its own step.
    if (approval.role !== user.role) return fail("NOT_YOUR_APPROVAL");
    if (approval.status !== "PENDING") return fail("ALREADY_DECIDED");
  
    await tx.requestApproval.update({
      where: { id: approvalId },
      data: { status: decision === "APPROVE" ? "APPROVED" : "REJECTED", actorName: user.name, note: note ?? null, decidedAt: new Date() },
    });
  
    if (decision === "REJECT") {
      // Rule-07: a rejected request releases the position.
      await tx.hiringRequest.update({ where: { id: requestId }, data: { status: "REJECTED", closedAt: new Date() } });
      if (request.reason === "NEW_POSITION") {
        await tx.position.update({ where: { id: request.positionId }, data: { status: "VACANT" } });
      }
      await record(requestId, "REJECTED", `درخواست توسط ${user.name} رد شد`, `Request rejected by ${user.nameEn}`, user.name);
    } else {
      await record(requestId, "APPROVED", `${user.name} درخواست را تأیید کرد`, `${user.nameEn} approved the request`, user.name);
  
      // Rule-06: the request only advances once every configured approval is in.
      const remaining = await tx.requestApproval.count({ where: { requestId, status: "PENDING" } });
      if (remaining === 0) {
        await tx.hiringRequest.update({ where: { id: requestId }, data: { status: "APPROVED", stage: 2 } });
        await tx.jobDescription.upsert({
          where: { requestId },
          create: {
            requestId,
            jobTitle: request.positionTitle,
            departmentName: request.departmentName,
            employmentType: request.employmentType ?? "FULL_TIME",
            workLevel: request.employmentLevel,
            status: "DRAFT",
          },
          update: {},
        });
        await record(requestId, "STAGE", "زنجیره تأیید کامل شد — انتقال به تکمیل شرح شغل", "Approval chain completed — moved to Job Description", user.name);
      }
    }
  
    return OK;
  });
  if (!outcome.ok) return outcome;
  await audit(user.userId, "hiringRequest.decide", "HiringRequest", requestId, { decision });
  refresh();
  return OK;
}

export async function cancelRequest(requestId: string, reason: string): Promise<ActionResult> {
  const user = await requireSession();
  assertCan(user.role, "ta.request.cancel");
  const request = await loadRequest(requestId);
  if (!request) return fail("NOT_FOUND");
  if (!["APPROVED","PENDING"].includes(request.status)) return fail("REQUEST_LOCKED");

  await db.hiringRequest.update({
    where: { id: requestId },
    data: { status: "CANCELLED", cancelReason: reason || null, closedAt: new Date() },
  });
  if (request.reason === "NEW_POSITION" && !(await db.employee.findFirst({ where: { positionId: request.positionId } }))) {
    await db.position.update({ where: { id: request.positionId }, data: { status: "VACANT" } });
  }
  await logActivity(requestId, "CANCELLED", `درخواست لغو شد — ${reason || "بدون دلیل"}`, `Request cancelled — ${reason || "no reason given"}`, user.name);
  await audit(user.userId, "hiringRequest.cancel", "HiringRequest", requestId, { reason });
  refresh();
  return OK;
}

/* ═══════════════ Stage 02 — Job Description & Publishing ═══════════════ */

export async function saveJobDescription(requestId: string, values: Record<string, string>): Promise<ActionResult> {
  const user = await requireSession();
  assertCan(user.role, "ta.jd.edit");
  await assertRequestAccess(user, requestId);

  if (!await db.hiringRequest.findFirst({ where: { id: requestId, status: "APPROVED", stage: { gte: 2 } } })) return fail("REQUEST_LOCKED");
  values = Object.fromEntries(Object.entries(values).map(([k, v]) => [k, String(v ?? "").trim()]));
  if (missingJD(values).length) return fail("JD_INCOMPLETE");
  const num = (k: string) => values[k] ? Number(toLatinDigits(values[k])) : null;
  const fields = jdFields(values, num);
  if (!validInt(fields.salaryMin!, 1) || !validInt(fields.salaryMax!, fields.salaryMin!) ||
      !validInt(fields.experienceYears!, 0, 120) ||
      (fields.ageMin !== null && !validInt(fields.ageMin, 1, 120)) ||
      (fields.ageMax !== null && !validInt(fields.ageMax, fields.ageMin ?? 1, 120)) ||
      (values.startDeadline && !validDate(values.startDeadline))) return fail("INVALID_INPUT");
  await db.jobDescription.upsert({
    where: { requestId },
    create: { requestId, ...fields },
    update: fields,
  });
  await logActivity(requestId, "JD_UPDATED", "شرح شغل به‌روزرسانی شد", "Job description updated", user.name);
  refresh();
  return OK;
}

function jdFields(values: Record<string, string>, num: (k: string) => number | null) {
  return {
    jobTitle: values.jobTitle || null,
    departmentName: values.departmentName || null,
    employmentType: values.employmentType || null,
    gender: values.gender || null,
    ageMin: num("ageMin"),
    ageMax: num("ageMax"),
    city: values.city || null,
    address: values.address || null,
    salaryMin: num("salaryMin"),
    salaryMax: num("salaryMax"),
    workLevel: values.workLevel || null,
    experienceYears: num("experienceYears"),
    fieldOfStudy: values.fieldOfStudy || null,
    minDegree: values.minDegree || null,
    description: values.description || null,
    workDays: values.workDays || null,
    workHours: values.workHours || null,
    startDeadline: values.startDeadline ? new Date(values.startDeadline) : null,
    militaryStatus: values.militaryStatus || null,
    skills: JSON.stringify(
      (values.skills ?? "")
        .split(/[،,]/)
        .map((s) => s.trim())
        .filter(Boolean),
    ),
  };
}

export async function draftJobDescriptionWithAI(requestId: string): Promise<ActionResult<{ description: string; skills: string[]; experienceYears: number; minDegree: string; fieldOfStudy: string; workDays: string; workHours: string }>> {
  const user = await requireSession();
  assertCan(user.role, "ta.jd.edit");
  const request = await loadRequest(requestId);
  if (!request) return fail("NOT_FOUND");

  await assertRequestAccess(user, requestId);
  const draft = await generateJD({
    jobTitle: request.positionTitle,
    department: request.departmentName,
    team: request.teamName,
    level: request.employmentLevel,
    employmentType: request.employmentType,
  },user.userId);
  await audit(user.userId, "jd.aiDraft", "HiringRequest", requestId);
  return { ok: true, data: draft };
}

/** Channel selection and publication are HR-only (Stage 02, Rule-03). */
export async function publishJob(requestId: string, channels: string[]): Promise<ActionResult> {
  const user = await requireSession();
  assertCan(user.role, "ta.jd.approve");
  const jd = await db.jobDescription.findUnique({ where: { requestId } });
  if (!jd) return fail("NO_JD");
  if (!await db.hiringRequest.findFirst({ where: { id: requestId, status: "APPROVED", stage: 2 } })) return fail("REQUEST_LOCKED");

  // Rule-02: publishing is blocked while required fields are blank.
  if (missingJD(jd).length || !validInt(jd.salaryMin!, 1) || !validInt(jd.salaryMax!, jd.salaryMin!)) return fail("JD_INCOMPLETE");
  if (channels.length === 0) return fail("NO_CHANNEL");

  // Rule US-04/05: a channel that is not connected cannot carry the ad.
  const connectors = await db.connector.findMany({ where: { key: { in: channels }, category: "JOB_BOARD" } });
  const disconnected = connectors.filter((c) => c.status !== "CONNECTED").map((c) => c.key);
  if (disconnected.length > 0 || connectors.length !== channels.length) return fail("CHANNEL_NOT_CONNECTED");

  await db.$transaction([
    db.jobDescription.update({
      where: { requestId },
      data: { status: "PUBLISHED", channels: JSON.stringify(channels), publishedAt: new Date() },
    }),
    db.hiringRequest.update({ where: { id: requestId, stage: 2, status: "APPROVED" }, data: { stage: 3 } }),
  ]);
  await logActivity(requestId, "JD_PUBLISHED", `آگهی در ${channels.length} کانال منتشر شد`, `Job published on ${channels.length} channel(s)`, user.name);
  await audit(user.userId, "jd.publish", "HiringRequest", requestId, { channels });
  refresh();
  return OK;
}

export async function setPublishingStatus(requestId: string, status: "PAUSED" | "PUBLISHED" | "CLOSED"): Promise<ActionResult> {
  const user = await requireSession();
  assertCan(user.role, "ta.jd.approve");
  if (!await db.hiringRequest.findFirst({ where: { id: requestId, status: "APPROVED", stage: 3 } })) return fail("REQUEST_LOCKED");
  await db.jobDescription.update({ where: { requestId }, data: { status } });
  await logActivity(
    requestId,
    "JD_STATUS",
    status === "PAUSED" ? "انتشار آگهی متوقف شد" : status === "CLOSED" ? "آگهی بسته شد" : "انتشار آگهی از سر گرفته شد",
    status === "PAUSED" ? "Publishing paused" : status === "CLOSED" ? "Job closed" : "Publishing resumed",
    user.name,
  );
  refresh();
  return OK;
}

/* ═══════════════ Stage 03 — Screening ═══════════════ */

/** Inbound résumé (job portal, career page, or manual entry). Scored before any human sees it. */
export async function addCandidate(input: {
  candidateId?: string;
  requestId: string;
  name: string;
  nameEn: string;
  email: string;
  phone?: string;
  source?: string;
  resumeText: string;
}): Promise<ActionResult> {
  const user = await requireSession();
  assertCan(user.role, "ta.candidate.decide");
  await assertRequestAccess(user, input.requestId);

  const request = await db.hiringRequest.findUnique({ where: { id: input.requestId }, include: { jobDescription: true } });
  if (!request) return fail("NOT_FOUND");
  if (request.status !== "APPROVED" || request.stage !== 3 || request.jobDescription?.status !== "PUBLISHED") return fail("JOB_NOT_PUBLISHED");

  const editing = input.candidateId ? await db.candidate.findFirst({
    where: { id: input.candidateId, requestId: request.id, status: { in: ["NEW", "RANKED", "SELECTED"] } },
  }) : null;
  if (input.candidateId && !editing) return fail("NOT_FOUND");
  if (!input.name.trim() || (!editing && !input.resumeText.trim())) return fail("MISSING_FIELDS");
  if (!isValidEmail(input.email) || !isValidPhone(input.phone ?? "")) return fail("INVALID_INPUT");
  const email = input.email.trim().toLowerCase();
  if (await db.candidate.findFirst({ where: { requestId: request.id, email: { equals: email, mode: "insensitive" },
    ...(editing ? { id: { not: editing.id } } : {}) } })) return fail("DUPLICATE_CANDIDATE");
  const resumeText = input.resumeText.trim();
  const requirements=await db.skillRequirement.findMany({where:{positionId:request.positionId},select:{skill:{select:{label:true}}}});
  const analysis = resumeText ? await analyzeResume(resumeText, {
    jobTitle: request.positionTitle, department: request.departmentName,
    description: request.jobDescription.description,
    skills: [...requirements.map(r=>r.skill.label), ...parseJson<string[]>(request.jobDescription.skills ?? "[]", [])],
    experienceYears: request.jobDescription.experienceYears, minDegree: request.jobDescription.minDegree,
  }, user.userId) : null;
  const data = {
    name: input.name.trim(), nameEn: input.nameEn.trim() || input.name.trim(), email,
    phone: input.phone ? toLatinDigits(input.phone.trim()) : null,
    source: input.source || "internal",
    ...(analysis ? {
      resumeText, resumeSummary: analysis.summary, resumeSummaryEn: analysis.summaryEn,
      aiScore: analysis.score, aiMatch: analysis.match, aiStrengths: JSON.stringify(analysis.strengths),
      aiRisks: JSON.stringify(analysis.risks), skills: JSON.stringify(analysis.skills),
      experience: analysis.experience, education: analysis.education,
    } : {}),
    events: { create: analysis
      ? { type: "AI_SCREENING", title: `ارزیابی هوش مصنوعی — ${analysis.score}٪`, titleEn: `AI screening — ${analysis.score}%`, actor: "Soul AI" }
      : { type: "UPDATED", title: "اطلاعات متقاضی ویرایش شد", titleEn: "Candidate details updated", actor: user.name } },
  };
  const candidate = editing
    ? await db.candidate.update({ where: { id: editing.id, requestId: request.id, request: { stage: 3, status: "APPROVED" } }, data })
    : await db.candidate.create({ data: { ...data, requestId: request.id, status: "RANKED" } });
  if (editing) await logActivity(request.id, "CANDIDATE_UPDATED", `مشخصات ${data.name} ویرایش شد`, `Updated ${data.nameEn}`, user.name);
  else await logActivity(request.id, "CANDIDATE_RECEIVED", `رزومه ${data.name} دریافت و ارزیابی شد`, `Résumé from ${data.nameEn} received and scored`, "Soul AI");
  await audit(user.userId, editing ? "candidate.update" : "candidate.create", "Candidate", candidate.id);
  refresh();
  return OK;
}

export async function decideCandidate(candidateId: string, decision: "SELECT" | "REJECT" | "RESTORE"): Promise<ActionResult> {
  const user = await requireSession();
  assertCan(user.role, "ta.candidate.decide");
  const candidate = await db.candidate.findUnique({ where: { id: candidateId }, include: { request: true } });
  if (!candidate) return fail("NOT_FOUND");
  await assertRequestAccess(user, candidate.requestId);
  if (candidate.request.status !== "APPROVED" || candidate.request.stage !== 3) return fail("REQUEST_LOCKED");

  if(!["SELECT","REJECT","RESTORE"].includes(decision)) return fail("INVALID_INPUT");
  const map = {
    SELECT: { status: "SELECTED", hidden: false, fa: "برای مرحله مصاحبه انتخاب شد", en: "Selected for interviews" },
    REJECT: { status: "REJECTED", hidden: true, fa: "رد شد", en: "Rejected" },
    RESTORE: { status: "RANKED", hidden: false, fa: "به لیست فعال بازگردانده شد", en: "Restored to the active list" },
  }[decision];

  await db.candidate.update({
    where: { id: candidateId },
    data: {
      status: map.status,
      hidden: map.hidden,
      events: { create: { type: decision, title: map.fa, titleEn: map.en, actor: user.name } },
    },
  });
  await logActivity(candidate.requestId, "CANDIDATE_DECISION", `${candidate.name} ${map.fa}`, `${candidate.nameEn} — ${map.en}`, user.name);
  refresh();
  return OK;
}

/** Stage 03 → 04 needs at least one selected candidate. */
export async function advanceToInterviews(requestId: string): Promise<ActionResult> {
  const user = await requireSession();
  assertCan(user.role, "ta.candidate.decide");
  await assertRequestAccess(user, requestId);
  if (!await db.hiringRequest.findFirst({ where: { id: requestId, stage: 3, status: "APPROVED" } })) return fail("REQUEST_LOCKED");
  const selected = await db.candidate.count({ where: { requestId, status: { in: ["SELECTED", "IN_INTERVIEW"] } } });
  if (selected === 0) return fail("NO_SELECTED_CANDIDATE");

  await db.$transaction([
    db.candidate.updateMany({ where: { requestId, status: "SELECTED" }, data: { status: "IN_INTERVIEW" } }),
    db.hiringRequest.update({ where: { id: requestId, stage: 3, status: "APPROVED" }, data: { stage: 4 } }),
  ]);
  await logActivity(requestId, "STAGE", "انتقال به مرحله مصاحبه", "Moved to the interview stage", user.name);
  refresh();
  return OK;
}

/* ═══════════════ Stage 04 — Interviews ═══════════════ */

export async function scheduleInterview(input: {
  requestId: string;
  candidateId: string;
  stageName: string;
  type: "PHONE" | "ONLINE" | "IN_PERSON";
  interviewer: string;
  date: string;
  startTime: string;
  endTime?: string;
  location?: string;
  meetingLink?: string;
}): Promise<ActionResult> {
  const user = await requireSession();
  assertCan(user.role, "ta.interview.manage");
  await assertRequestAccess(user, input.requestId);

  // Rule-04: type, date, time and interviewer are all required to fix a slot.
  if (!input.stageName.trim() || !input.interviewer || !input.date || !input.startTime) return fail("MISSING_FIELDS");
  const time = /^([01]\d|2[0-3]):[0-5]\d$/;
  if (!validDate(input.date) || !time.test(input.startTime) ||
      (input.endTime && (!time.test(input.endTime) || input.endTime <= input.startTime)) ||
      (input.type === "ONLINE" && input.meetingLink && !validHttpUrl(input.meetingLink))) return fail("INVALID_INPUT");
  // Rule-06/07: online needs a link, in-person needs an address.
  if (input.type === "ONLINE" && !input.meetingLink) return fail("MEETING_LINK_REQUIRED");
  if (input.type === "IN_PERSON" && !input.location?.trim()) return fail("LOCATION_REQUIRED");

  const candidate = await db.candidate.findFirst({ where: { id: input.candidateId, request: { status: "APPROVED", stage: 4 } } });
  if (!candidate || candidate.requestId !== input.requestId || candidate.status !== "IN_INTERVIEW") return fail("NOT_FOUND");

  const interviewer = await db.employee.findFirst({ where: { id: input.interviewer, status: "ACTIVE" } });
  if (!interviewer) return fail("NOT_FOUND");
  await db.$transaction(async tx => {
    await tx.interview.create({
      data: {
        requestId: input.requestId,
        candidateId: input.candidateId,
        stageName: input.stageName,
        type: input.type,
        interviewer: interviewer.name,
        interviewerId: interviewer.id,
        date: new Date(input.date),
        startTime: input.startTime,
        endTime: input.endTime || null,
        location: input.location || null,
        meetingLink: input.meetingLink || null,
        status: "SCHEDULED",
        // External delivery is not confirmed by an in-app alert.
      },
    });
    await tx.candidate.update({
      where: { id: input.candidateId },
      data: {
        status: "IN_INTERVIEW",
        events: { create: { type: "INTERVIEW_SCHEDULED", title: `${input.stageName} — زمان‌بندی شد`, titleEn: `${input.stageName} — scheduled`, actor: user.name } },
      },
    });
  });
  await logActivity(input.requestId, "INTERVIEW_SCHEDULED", `مصاحبه ${candidate.name} زمان‌بندی شد`, `Interview scheduled for ${candidate.nameEn}`, user.name);
  refresh();
  return OK;
}

export async function recordInterviewResult(input: {
  interviewId: string;
  result: "PASS" | "FAIL";
  score: number;
  strengths?: string;
  weaknesses?: string;
  notes?: string;
}): Promise<ActionResult> {
  const user = await requireSession();
  assertCan(user.role, "ta.interview.record");
  if (!validInt(input.score, 0, 10)) return fail("INVALID_INPUT");
  const interview = await db.interview.findUnique({ where: { id: input.interviewId }, include: { candidate: true } });
  if (!interview) return fail("NOT_FOUND");

  await assertRequestAccess(user, interview.requestId);
  if (interview.status !== "SCHEDULED") return fail("ALREADY_DECIDED");
  await db.$transaction(async tx => {
    await tx.interview.update({
      where: { id: input.interviewId, status: "SCHEDULED" },
      data: {
        status: "COMPLETED",
        result: input.result,
        score: input.score,
        strengths: input.strengths || null,
        weaknesses: input.weaknesses || null,
        notes: input.notes || null,
      },
    });
    await tx.candidateEvent.create({
      data: {
        candidateId: interview.candidateId,
        type: "EVALUATION",
        title: `${interview.stageName} — ${input.result === "PASS" ? "قبول" : "رد"} (${input.score}/۱۰)`,
        titleEn: `${interview.stageName} — ${input.result === "PASS" ? "Pass" : "Fail"} (${input.score}/10)`,
        actor: user.name,
      },
    });
    // Rule-13: a candidate can be dropped at any interview stage.
    if (input.result === "FAIL") {
      await tx.candidate.update({ where: { id: interview.candidateId }, data: { status: "REJECTED", hidden: true } });
    }
  });
  await logActivity(interview.requestId, "EVALUATION", `نتیجه مصاحبه ${interview.candidate.name} ثبت شد`, `Interview result recorded for ${interview.candidate.nameEn}`, user.name);
  refresh();
  return OK;
}

export async function cancelInterview(interviewId: string): Promise<ActionResult> {
  const user = await requireSession();
  assertCan(user.role, "ta.interview.manage");
  const interview = await db.interview.findUnique({ where: { id: interviewId } });
  if (!interview) return fail("NOT_FOUND");
  await assertRequestAccess(user, interview.requestId);
  if (interview.status !== "SCHEDULED") return fail("ALREADY_DECIDED");
  await db.interview.update({ where: { id: interviewId }, data: { status: "CANCELLED" } });
  await logActivity(interview.requestId, "INTERVIEW_CANCELLED", "مصاحبه لغو شد", "Interview cancelled", user.name);
  refresh();
  return OK;
}

export async function addCandidateTask(candidateId: string, title: string): Promise<ActionResult> {
  const user = await requireSession();
  assertCan(user.role, "ta.interview.manage");
  if (!title.trim()) return fail("MISSING_FIELDS");
  await db.candidateTask.create({ data: { candidateId, title: title.trim() } });
  await audit(user.userId, "candidateTask.create", "Candidate", candidateId);
  refresh();
  return OK;
}

export async function toggleCandidateTask(taskId: string): Promise<ActionResult> {
  const user = await requireSession();
  assertCan(user.role, "ta.interview.manage");
  const task = await db.candidateTask.findUnique({ where: { id: taskId } });
  if (!task) return fail("NOT_FOUND");
  await db.candidateTask.update({ where: { id: taskId }, data: { done: !task.done } });
  refresh();
  return OK;
}

/** Stage 04 → 05 requires exactly one final candidate (Rule-01/04). */
export async function selectFinalCandidate(requestId: string, candidateId: string): Promise<ActionResult> {
  const user = await requireSession();
  assertCan(user.role, "ta.offer.manage");
  const candidate = await db.candidate.findUnique({ where: { id: candidateId } });
  if (!candidate || candidate.requestId !== requestId || !["SELECTED", "IN_INTERVIEW"].includes(candidate.status)) return fail("NOT_FOUND");
  if (!await db.hiringRequest.findFirst({ where: { id: requestId, stage: 4, status: "APPROVED" } })) return fail("REQUEST_LOCKED");

  await db.$transaction([
    // Rule-02: everyone else in Stage 04 becomes "rejected".
    db.candidate.updateMany({
      where: { requestId, id: { not: candidateId }, status: { notIn: ["REJECTED"] } },
      data: { status: "REJECTED", hidden: true },
    }),
    db.candidate.update({ where: { id: candidateId }, data: { status: "FINAL" } }),
    db.hiringRequest.update({ where: { id: requestId, status: "APPROVED", stage: 4 }, data: { stage: 5 } }),
  ]);
  await db.candidateEvent.create({
    data: { candidateId, type: "FINAL", title: "به‌عنوان نفر نهایی انتخاب شد", titleEn: "Selected as the final candidate", actor: user.name },
  });
  await logActivity(requestId, "FINAL_CANDIDATE", `${candidate.name} به‌عنوان نفر نهایی انتخاب شد`, `${candidate.nameEn} selected as the final candidate`, user.name);
  refresh();
  return OK;
}

/* ═══════════════ Stage 05 — Offer & Contract ═══════════════ */

export async function saveOffer(input: {
  requestId: string;
  candidateId: string;
  salary: number;
  probationSalary: number;
  probationMonths: number;
  benefits: string;
  startDate: string;
  contractMonths: number;
  contractType: string;
}): Promise<ActionResult> {
  const user = await requireSession();
  assertCan(user.role, "ta.offer.manage");
  if (!validInt(input.salary, 1) || !validInt(input.contractMonths, 1) || !validDate(input.startDate)
      || !validInt(input.probationSalary) || !validInt(input.probationMonths)) return fail("INVALID_INPUT");

  if (!await db.candidate.findFirst({ where: { id: input.candidateId, requestId: input.requestId, status: "FINAL", request: { stage: 5, status: "APPROVED" } } })) return fail("NOT_FOUND");
  const payload = {
    candidateId: input.candidateId,
    salary: input.salary,
    probationSalary: input.probationSalary,
    probationMonths: input.probationMonths,
    benefits: input.benefits || null,
    startDate: new Date(input.startDate),
    contractMonths: input.contractMonths,
    contractType: input.contractType,
  };
  await db.offer.upsert({
    where: { requestId: input.requestId },
    create: { requestId: input.requestId, ...payload, status: "PENDING" },
    update: payload,
  });
  await logActivity(input.requestId, "OFFER_CREATED", "پیشنهاد همکاری ثبت شد", "Offer recorded", user.name);
  refresh();
  return OK;
}

/**
 * Closing the contract is the hand-off point: it creates the Employee profile,
 * fills the position, issues the unique ESS link and opens onboarding.
 */
export async function finalizeContract(requestId: string): Promise<ActionResult> {
  const user = await requireSession();
  assertCan(user.role, "ta.offer.manage");

  const request = await db.hiringRequest.findUnique({
    where: { id: requestId },
    include: { offer: { include: { candidate: true } }, position: true },
  });
  if (!request?.offer) return fail("NO_OFFER");
  // Rule-04: the offer must be complete before the contract can close.
  if (!request.offer.salary || !request.offer.startDate || !request.offer.contractMonths) return fail("OFFER_INCOMPLETE");

  const offer = request.offer;
  const candidate = offer.candidate;
  if (request.status !== "APPROVED" || request.stage !== 5 || candidate.requestId !== request.id || candidate.status !== "FINAL") return fail("REQUEST_LOCKED");
  if (await db.employee.findUnique({ where: { positionId: request.positionId } })) return fail("POSITION_TAKEN");
  const existing = await db.employee.findUnique({ where: { email: candidate.email } });
  if (existing) return fail("EMPLOYEE_EXISTS");

  const employee = await db.$transaction(async tx => {
    const employee = await tx.employee.create({
      data: {
        name: candidate.name,
        nameEn: candidate.nameEn,
        email: candidate.email,
        phone: candidate.phone,
        avatar: candidate.nameEn.split(" ").slice(0, 2).map((s) => s[0]).join("").toUpperCase(),
        positionId: request.positionId,
        startDate: offer.startDate,
        contractType: offer.contractType,
        contractDuration: `${offer.contractMonths} ماه`,
        contractEndDate: new Date(offer.startDate.getTime() + offer.contractMonths * 30 * 86400000),
        salary: offer.salary,
        probationSalary: offer.probationSalary,
        probationMonths: offer.probationMonths,
        benefits: offer.benefits,
        resumeSummary: candidate.resumeSummary,
        // They become ACTIVE once they complete their own profile in
        // self-service; until then the record is PENDING.
        status: "PENDING",
      },
    });
  
    const token = randomBytes(24).toString("hex");
    await tx.offer.update({ where: { id: offer.id }, data: { status: "SIGNED", signedAt: new Date() } });
    await tx.candidate.update({ where: { id: candidate.id }, data: { status: "HIRED" } });
    await tx.position.update({ where: { id: request.positionId }, data: { status: "FILLED" } });
    await tx.hiringRequest.update({ where: { id: requestId, status: "APPROVED", stage: 5 }, data: { status: "CLOSED", closedAt: new Date() } });
      // Rule-09/10: the unique profile link is bound to this candidate+position pair.
    await tx.onboardingLink.create({
        // The link is bound to the phone on the resume — that is where its OTP goes.
        data: {
          token,
          employeeId: employee.id,
          positionId: request.positionId,
          candidateId: candidate.id,
          status: "NEW",
          phone: candidate.phone,
        },
      });
  
    await tx.candidateEvent.create({
      data: { candidateId: candidate.id, type: "HIRED", title: "قرارداد بسته شد", titleEn: "Contract closed", actor: user.name },
    });
    const problem=await provisionOnboarding(tx, employee.id);
    if(problem) throw new Error(problem);
    await alertHR(tx,employee.id,"hire");
    return employee;
  }).catch(error=>{
    if(["P2002","P2025"].includes(error.code)) return null;
    throw error;
  });
  if(!employee) return fail("REQUEST_LOCKED");
  await logActivity(requestId, "CONTRACT_CLOSED", `قرارداد ${candidate.name} نهایی شد و لینک تکمیل پروفایل ساخته شد`, `Contract closed for ${candidate.nameEn}; profile link created`, user.name);

  await audit(user.userId, "hiringRequest.close", "HiringRequest", requestId, { employeeId: employee.id });
  refresh();
  return OK;
}

/**
 * The hiring owner carries a request from approval to signed contract. It is a
 * separate role from whoever raised it, so it is set here rather than inferred.
 */
export async function setHiringOwner(requestId: string, employeeId: string): Promise<ActionResult> {
  const user = await requireSession();
  assertCan(user.role, "ta.request.createManual");

  if (!employeeId) {
    await db.hiringRequest.update({
      where: { id: requestId },
      data: { hiringOwnerId: null, hiringOwnerName: null, hiringOwnerNameEn: null },
    });
    refresh();
    return OK;
  }

  const employee = await db.employee.findUnique({
    where: { id: employeeId },
    select: { id: true, name: true, nameEn: true },
  });
  if (!employee) return fail("NOT_FOUND");

  await db.hiringRequest.update({
    where: { id: requestId },
    data: { hiringOwnerId: employee.id, hiringOwnerName: employee.name, hiringOwnerNameEn: employee.nameEn },
  });
  await logActivity(
    requestId,
    "OWNER_SET",
    `مسئول جذب: ${employee.name}`,
    `Hiring owner: ${employee.nameEn}`,
    user.name,
  );
  await audit(user.userId, "hiringRequest.setOwner", "HiringRequest", requestId);
  refresh();
  return OK;
}
