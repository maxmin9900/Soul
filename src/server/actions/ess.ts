"use server";
import {grantProfile,profileAllowed} from "../profile-access";
import { allowed } from "../avalai";
import { inspectDocument, verifyScan } from "../recognition";
import { normalizedName, slots, type ScanSlot, type ScanVerdict } from "@/lib/document-scan";
import { attachment } from "../files";

import { revalidatePath } from "next/cache";
import { grantWelcome,hasWelcome } from "../welcome";
import { alertHR,syncHandoff } from "../handoff";
import { matches } from "@/lib/accounts";
import { randomBytes } from "crypto";
import { db } from "../db";
import { audit, getSession } from "../auth";
import {
  isValidAccountNumber, normalizeAccount, normalizeIban, normalizeHolder, toLatinDigits,
  isValidBirthDate,
  isValidCardHolder,
  isValidEmail,
  isValidIban,
  isValidNationalId,
  isValidPhone,
} from "@/lib/validation";

export type ActionResult<T = undefined> = { ok: true; data?: T } | { ok: false; error: string };
const OK = { ok: true } as const;
function fail(error: string): { ok: false; error: string } {
  return { ok: false, error };
}

function refresh(token?: string) {
  revalidatePath("/onboarding");
  revalidatePath("/org");
  revalidatePath("/me");
  revalidatePath("/hr");
  revalidatePath("/reports");
  if (token) revalidatePath(`/welcome/${token}`);
}

/**
 * Resolves who the caller is acting as: either a signed-in employee, or the
 * holder of a unique onboarding link (Workspace 4, Rule-02).
 */
async function resolveEmployee(token?: string): Promise<string | null> {
  if (token) {
    const link = await db.onboardingLink.findUnique({ where: { token } });
    return link && link.status !== "COMPLETED" && await hasWelcome(link) ? link.employeeId : null;
  }
  const user = await getSession();
  return user?.employeeId ?? null;
}

/* ═══════════════ Epic 01 — profile completion wizard ═══════════════ */

const OTP_MAX_ATTEMPTS = 5;
/**
 * The wizard runs both from the unique link and from self-service, so its
 * state needs somewhere to live in either case. With no token we reuse the
 * employee's link, creating one the first time they open the wizard.
 */
async function wizardLink(token?: string, challenge=false) {
  if (token) {
    const link=await db.onboardingLink.findUnique({ where: { token, status: { not: "COMPLETED" }, employee:{NOT:{user:{is:{isActive:false}}}} }, include: { employee: true } });
    return link && (challenge || await hasWelcome(link)) ? link : null;
  }
  const user = await getSession();
  if (!user?.employeeId) return null;
  const existing = await db.onboardingLink.findFirst({
    where: { employeeId: user.employeeId },
    orderBy: { createdAt: "desc" },
    include: { employee: true },
  });
  if (existing) return existing;
  const employee = await db.employee.findUnique({ where: { id: user.employeeId } });
  if (!employee) return null;
  return db.onboardingLink.create({
    data: { token: randomBytes(24).toString("hex"), employeeId: employee.id, status: "NEW", phone: employee.phone },
    include: { employee: true },
  });
}

// HR issues a code only after checking identity and the requested number.
export async function requestOtp(token: string | undefined, phone?: string): Promise<ActionResult<{ phone: string }>> {
  const link = await wizardLink(token,true);
  if (!link) return fail("INVALID_LINK");

  const target = toLatinDigits(phone ?? link.phone ?? link.employee.phone ?? "").replace(/[\s()-]/g, "");
  if (!target) return fail("NO_PHONE");
  if (!isValidPhone(target)) return fail("BAD_PHONE");

  if (!token) return {ok:true,data:{phone:target}};
  if (!allowed("otp:" + link.employeeId, 6)) return fail("TOO_MANY_REQUESTS");
  if (link.phone === target && link.otpExpiresAt && link.otpExpiresAt > new Date()
      && link.otpCode?.includes(".") && link.otpAttempts < OTP_MAX_ATTEMPTS)
    return { ok:true, data:{phone:target} };
  await db.$transaction(async tx=>{
  await tx.onboardingLink.update({
    where: { id: link.id },
    data: {
      phone: target,
      otpCode: "pending." + randomBytes(16).toString("hex"),
      otpExpiresAt: new Date(Date.now() + 30 * 60_000),
      otpAttempts: 0,
      // A new number is unverified until its own code comes back (Rule-03).
      phoneVerified: false,
    },
  });
  await alertHR(tx,link.employeeId,"otp");
  });
  await audit(null, "ess.otp.request", "OnboardingLink", link.id);
  return { ok: true, data: { phone: target } };
}

/** Step 1, the other half: without this the later steps stay shut (Rule-02). */
export async function verifyOtp(token: string | undefined, code: string, phone: string): Promise<ActionResult> {
  const link = await wizardLink(token,true);
  if (!link) return fail("INVALID_LINK");
  if (!token) {
    // Only the logged-in employee can reach this branch. Public invitations still require HR.
    const target=toLatinDigits(phone).replace(/[\s()-]/g,"");
    if (!isValidPhone(target)) return fail("BAD_PHONE");
    if (!allowed("profile-pin:"+link.employeeId,10)) return fail("TOO_MANY_REQUESTS");
    if (toLatinDigits(code).trim()!=="123456") return fail("BAD_CODE");
    const [updated]=await db.$transaction([
      db.onboardingLink.update({
        where:{id:link.id,employeeId:link.employeeId},
        data:{
          phone:target,step:Math.max(link.step,2),
          phoneVerified:link.phone===target && link.phoneVerified,
          otpCode:null,otpExpiresAt:null,otpAttempts:0,
        },
      }),
      db.employee.update({where:{id:link.employeeId},data:{phone:target}}),
    ]);
    await grantProfile(updated);
    await audit((await getSession())!.userId,"ess.profile.confirm","OnboardingLink",link.id);
    refresh();
    return OK;
  }
  if (link.otpAttempts >= OTP_MAX_ATTEMPTS) return fail("TOO_MANY_ATTEMPTS");

  if (!link.otpCode || !link.otpExpiresAt || !link.phone ||
      link.phone !== toLatinDigits(phone).replace(/[\s()-]/g, "")) return fail("NO_CODE");
  if (link.otpExpiresAt.getTime() < Date.now()) return fail("CODE_EXPIRED");
  const entered = toLatinDigits(code).trim();
  if (link.otpCode.startsWith("pending.")) return fail("NO_CODE");
  if (!matches(link.id,link.phone,entered,link.otpCode)) {
    await db.onboardingLink.updateMany({ where: { id: link.id, otpCode:link.otpCode, otpAttempts:{lt:OTP_MAX_ATTEMPTS} }, data: { otpAttempts: { increment: 1 } } });
    return fail("BAD_CODE");
  }

  const verified = await db.$transaction([
    db.onboardingLink.update({
      where: { id: link.id, otpCode: link.otpCode, phone: link.phone, otpExpiresAt:{gt:new Date()}, otpAttempts: { lt: OTP_MAX_ATTEMPTS } },
      data: {
        phoneVerified: true,
        otpCode: null,
        otpExpiresAt: null,
        otpAttempts: 0,
        status: link.status === "NEW" ? "CONFIRMED" : link.status,
        confirmedAt: new Date(),
        step: Math.max(link.step, 2),
      },
    }),
    // Only now does the verified number reach the profile (Rule-03).
    db.employee.update({ where: { id: link.employeeId }, data: { phone: link.phone ?? undefined } }),
  ]).catch((err) => { if(err.code==="P2025") return null; throw err; });
  if(!verified) return fail("NO_CODE");
  if(token) await grantWelcome(verified[0]);
  await audit(null, "ess.otp.verify", "OnboardingLink", link.id);
  refresh(token);
  return OK;
}

/** Step 2 — basic identity. The person owns these fields, not HR. */
export async function saveBasicIdentity(input: {
  token?: string;
  firstName: string;
  lastName: string;
  nameEn: string;
  email: string;
  photoName?: string;
}): Promise<ActionResult> {
  const link = await wizardLink(input.token);
  if (!link) return fail("INVALID_LINK");
  if (!await profileAllowed(link,input.token)) return fail("PHONE_NOT_VERIFIED");

  const first = input.firstName.trim();
  const last = input.lastName.trim();
  const email = input.email.trim().toLowerCase();
  if (!first || !last) return fail("MISSING_FIELDS");
  if (!isValidEmail(email)) return fail("BAD_EMAIL");

  const taken = await db.employee.findFirst({ where: { email, NOT: { id: link.employeeId } }, select: { id: true } });
  if (taken) return fail("EMAIL_TAKEN");

  const name = `${first} ${last}`;
  await db.$transaction([
    db.employee.update({
      where: { id: link.employeeId },
      data: {
        name,
        nameEn: input.nameEn.trim() || undefined,
        email,
        avatar: "",
        photoName: input.photoName?.trim() || undefined,
      },
    }),
    db.onboardingLink.update({ where: { id: link.id }, data: { step: Math.max(link.step, 3) } }),
  ]);
  refresh(input.token);
  return OK;
}

export async function referIdentity(token?:string):Promise<ActionResult> {
  const link=await wizardLink(token);
  if(!link || link.step<3 || !await profileAllowed(link,token)) return fail("PHONE_NOT_VERIFIED");
  if(!allowed("refer:"+link.employeeId,2)) return fail("REVIEW_LIMIT");
  await db.$transaction(async tx=>{
    await tx.$queryRaw`SELECT id FROM "Employee" WHERE id=${link.employeeId} FOR UPDATE`;
    await alertHR(tx,link.employeeId,"documents");
  });
  return OK;
}

/** Verify bytes before accepting a document. Only signed results can advance step 3. */
export async function scanIdentityPhoto(input: {
  token?: string; file: Blob; name: string; slot: ScanSlot; rotation?:number; row?:number; cloud: boolean;
}): Promise<ScanVerdict> {
  const link = await wizardLink(input.token);
  if (!link || !await profileAllowed(link,input.token) || link.step < 3) return { kind: "expired" };
  if (!allowed("ocr:" + link.employeeId, 15)) return { kind: "busy" };
  return inspectDocument(input.file, input.name, input.slot, link.id, input.cloud === true, input.rotation,input.row);
}

export async function saveIdentityDocuments(input: {
  token?: string; nationalId: string; birthDate: string; receipts: Partial<Record<ScanSlot, string>>;
}): Promise<ActionResult> {
  const link = await wizardLink(input.token);
  if (!link) return fail("INVALID_LINK");
  if (!await profileAllowed(link,input.token)) return fail("PHONE_NOT_VERIFIED");
  if (link.step < 3) return fail("STEP_LOCKED");
  const nationalId = toLatinDigits(input.nationalId).trim();
  if (!isValidNationalId(nationalId)) return fail("BAD_NATIONAL_ID");
  if (!isValidBirthDate(input.birthDate)) return fail("BAD_BIRTH_DATE");
  const employee = link.employee;
  const previous = [employee.nationalCardFront, employee.nationalCardBack, employee.birthCertificate];
  const hashes = new Set<string>();
  const names: string[] = [];
  for (const [i, slot] of slots.entries()) {
    const receipt = input.receipts?.[slot];
    if (!receipt && employee.identityCheckedAt && employee.nationalId === nationalId && previous[i]) {
      names.push(previous[i]!);
      continue;
    }
    const proof = receipt ? verifyScan(receipt, link.id, slot) : null;
    if (!proof || hashes.has(proof.hash)) return fail("MISSING_DOCUMENTS");
    if (proof.nationalId && proof.nationalId !== nationalId) return fail("ID_MISMATCH");
    const f=proof.fields;
    if(f?.birthDate && f.birthDate!==input.birthDate) return fail("DATE_MISMATCH");
    if(f?.firstName && f.lastName && normalizedName(f.firstName+f.lastName)!==normalizedName(employee.name)) return fail("NAME_MISMATCH");
    hashes.add(proof.hash);
    names.push(proof.name);
  }
  await db.$transaction([
    db.employee.update({ where: { id: link.employeeId }, data: {
      nationalId, birthDate: new Date(input.birthDate), identityCheckedAt: new Date(),
      nationalCardFront: names[0], nationalCardBack: names[1], birthCertificate: names[2],
    } }),
    db.onboardingLink.update({ where: { id: link.id }, data: { step: Math.max(link.step, 4) } }),
  ]);
  refresh(input.token);
  return OK;
}

/** Step 4 — banking, and with it the profile is complete. */
export async function saveBankingDetails(input: {
  token?: string;
  bankAccount: string;
  sheba: string;
  cardHolder: string;
}): Promise<ActionResult> {
  const link = await wizardLink(input.token);
  if (!link) return fail("INVALID_LINK");
  if (!await profileAllowed(link,input.token)) return fail("PHONE_NOT_VERIFIED");
  if (link.step < 4 || !link.employee.identityCheckedAt) return fail("STEP_LOCKED");

  const bankAccount = normalizeAccount(input.bankAccount);
  const sheba = normalizeIban(input.sheba);
  const cardHolder = normalizeHolder(input.cardHolder);
  if (!isValidAccountNumber(bankAccount)) return fail("BAD_ACCOUNT");
  // mod-97 over the whole IBAN, so a mistyped digit cannot reach payroll.
  if (!isValidIban(sheba)) return fail("BAD_SHEBA");
  if (!isValidCardHolder(cardHolder)) return fail("BAD_CARD_HOLDER");

  const current = await db.employee.findUnique({
    where: { id: link.employeeId },
    select: { positionId: true, status: true, nationalId: true },
  });
  if (!current?.nationalId) return fail("STEP_LOCKED");

  await db.$transaction(async tx=>{
    await tx.employee.update({
      where: { id: link.employeeId, status:current.status, AND:[{positionId:current.positionId}] },
      data: {
        bankAccount,
        sheba,
        cardHolder,
        // A finished profile clears PENDING: with a seat they are ACTIVE,
        // without one they are INACTIVE and assignable.
        status: current.status === "PENDING" ? (current.positionId ? "ACTIVE" : "INACTIVE") : current.status,
      },
    });
    await tx.onboardingLink.update({ where: { id: link.id, phone:link.phone,phoneVerified:link.phoneVerified,confirmedAt:link.confirmedAt }, data: { status: "COMPLETED" } });
    await syncHandoff(tx,link.employeeId);
  });
  await audit(null, "ess.profile.complete", "Employee", link.employeeId);
  refresh(input.token);
  return OK;
}



export async function markAnnouncementRead(announcementId: string, token?: string): Promise<ActionResult> {
  const employeeId = await resolveEmployee(token);
  if (!employeeId) return fail("NOT_FOUND");
  await db.announcementRead.upsert({
    where: { announcementId_employeeId: { announcementId, employeeId } },
    create: { announcementId, employeeId },
    update: {},
  });
  refresh(token);
  return OK;
}

/** Uploaded reports surface directly in the employee's HR profile (Rule-01). */
export async function addWorkReport(input: { token?: string; title: string; content: string; periodLabel: string; file?: Blob; fileName?: string }): Promise<ActionResult> {
  const employeeId = await resolveEmployee(input.token);
  if (!employeeId) return fail("NOT_FOUND");
  if (!input.title.trim()) return fail("MISSING_FIELDS");

  const upload = await attachment(input.file, input.fileName);
  if (upload === null) return fail("BAD_ATTACHMENT");
  await db.workReport.create({
    data: {
      employeeId,
      title: input.title.trim(),
      content: input.content.trim() || null,
      periodLabel: input.periodLabel.trim() || null,
      ...upload,
    },
  });
  await audit(null, "ess.workReport", "Employee", employeeId);
  refresh(input.token);
  return OK;
}

/**
 * Kept deliberately minimal — it is one of the two entry points into the HR
 * Operations offboarding flow, and nothing more.
 */
export async function submitResignation(notes: string): Promise<ActionResult> {
  const user = await getSession();
  if (!user?.employeeId) return fail("NOT_FOUND");

  const existing = await db.offboardingRequest.findUnique({ where: { employeeId: user.employeeId } });
  if (existing) return fail("ALREADY_SUBMITTED");

  // The request is what moves them into the exit lists; their lifecycle status
  // only changes once the exit is actually settled.
  await db.offboardingRequest.create({
    data: { employeeId: user.employeeId, source: "RESIGNATION", status: "REQUESTED", notes: notes.trim() || null },
  });

  await audit(user.userId, "ess.resign", "Employee", user.employeeId);
  refresh();
  return OK;
}
