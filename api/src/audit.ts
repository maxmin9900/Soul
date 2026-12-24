import type { Prisma, PrismaClient } from "@prisma/client";
import { db } from "./db";
import type { Principal } from "./auth/principal";

type Tx = Prisma.TransactionClient | PrismaClient;

/**
 * Mirror of `audit()` in src/server/auth.ts. `actorId` is a FK to User, so API-key callers that
 * are not bound to a real user record write a null actor and carry their label in `details`.
 */
export async function audit(
  me: Principal,
  action: string,
  entityType: string,
  entityId?: string | null,
  details?: unknown,
  tx: Tx = db,
): Promise<void> {
  const payload = me.auditActorId ? details : { ...(typeof details === "object" && details ? details : { details }), via: me.label };
  await tx.auditLog.create({
    data: {
      actorId: me.auditActorId,
      action,
      entityType,
      entityId: entityId ?? null,
      details: payload === undefined ? null : JSON.stringify(payload),
    },
  });
}

/** Persian labels needed for the Activity/history messages the web app writes. */
export const LABELS = {
  channel: {
    JOBVISION: "JobVision",
    JOBINJA: "Jobinja",
    IRANTALENT: "IranTalent",
    ESTEKHDAM: "ای‌استخدام",
    LINKEDIN: "LinkedIn",
    CAREER_PAGE: "Career Page",
    REFERRAL: "Referral",
    MANUAL: "ورود دستی",
  } as Record<string, string>,
  candidateStage: {
    NEW: "جدید",
    AI_REVIEWED: "تحلیل AI",
    HR_REVIEW: "بررسی HR",
    DEPT_REVIEW: "بررسی دپارتمان",
    SHORTLISTED: "منتخب",
    INTERVIEW: "مصاحبه",
    OFFER: "پیشنهاد",
    HIRED: "استخدام شد",
    REJECTED: "رد شده",
    ARCHIVED: "آرشیو",
  } as Record<string, string>,
  boardStage: {
    HIRING_REQUEST: "درخواست‌های استخدام",
    OPEN_POSITION: "موقعیت‌های باز",
    PIPELINE: "Pipeline متقاضیان",
    INTERVIEW: "مصاحبه",
    OFFER: "پیشنهاد و آنبوردینگ",
    COMPLETED: "تکمیل شده",
    CLOSED: "بسته",
  } as Record<string, string>,
};
