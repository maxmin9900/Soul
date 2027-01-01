import { db } from "./db";
import { departmentScope, type SessionUser } from "@/lib/permissions";
import {
  instant,
  overlaps,
  slotError,
  ready,
  type Slot,
  type Evaluation,
  type Change,
} from "@/lib/interview";
import { validInt } from "@/lib/validation";
type Command =
  | { kind: "slot"; slot: Slot }
  | { kind: "result"; evaluation: Evaluation }
  | { kind: "final" }
  | { kind: "task"; title: string }
  | { kind: "toggle"; task: string }
  | { kind: "change"; mode: Change; reason: string; iv: string };
const fail = (error: string) => ({ ok: false as const, error });
export async function transition(
  user: SessionUser,
  requestId: string,
  id: string,
  cmd: Command,
) {
  if (
    !requestId ||
    !id ||
    typeof requestId !== "string" ||
    typeof id !== "string"
  )
    return fail("INVALID_INPUT");
  return db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "HiringRequest" WHERE id=${requestId} FOR UPDATE`;
    const r = await tx.hiringRequest.findUnique({ where: { id: requestId } });
    const scope = departmentScope(user);
    if (
      !r ||
      r.stage !== 4 ||
      r.status !== "APPROVED" ||
      (scope && scope !== r.departmentId)
    )
      return fail("REQUEST_LOCKED");
    const c = await tx.candidate.findFirst({
      where: { id, requestId },
      include: { interviews: true, tasks: true },
    });
    if (!c) return fail("NOT_FOUND");
    const active = c.status === "IN_INTERVIEW" && !c.hidden;
    const scheduled = { candidateId: id, requestId, status: "SCHEDULED" };
    async function event(type: string, title: string, titleEn: string) {
      await tx.candidateEvent.create({
        data: {
          candidateId: id,
          type,
          title,
          titleEn,
          detail: cmd.kind === "change" ? cmd.reason : null,
          actor: user.name,
        },
      });
      await tx.activity.create({
        data: {
          requestId,
          type,
          message: c!.name + " · " + title,
          messageEn: c!.nameEn + " · " + titleEn,
          actor: user.name,
        },
      });
      await tx.auditLog.create({
        data: {
          actorId: user.userId,
          entityType: "Candidate",
          entityId: id,
          action: "interview." + type,
        },
      });
      return { ok: true as const };
    }
    if (cmd.kind === "change") {
      const { mode, iv, reason } = cmd;
      if (typeof reason !== "string" || !reason.trim() || reason.length > 400)
        return fail("REASON_REQUIRED");
      if (mode === "REOPEN") {
        if (
          await tx.candidate.count({
            where: {
              requestId,
              status: { in: ["IN_INTERVIEW", "SELECTED", "FINAL"] },
            },
          })
        )
          return fail("REQUEST_LOCKED");
        await tx.hiringRequest.update({
          where: { id: requestId },
          data: { stage: 3 },
        });
        return event("REOPEN", "بازگشت به غربالگری", "Screening reopened");
      }
      if (mode === "PROMOTE") {
        if (!["NEW", "RANKED", "SELECTED"].includes(c.status) || c.hidden)
          return fail("REQUEST_LOCKED");
        await tx.candidate.update({
          where: { id },
          data: { status: "IN_INTERVIEW" },
        });
        return event(mode, "ورود به مصاحبه", "Moved to interviews");
      }
      if (!active) return fail("REQUEST_LOCKED");
      if (mode === "DROP") {
        await tx.interview.updateMany({
          where: scheduled,
          data: { status: "CANCELLED" },
        });
        await tx.candidate.update({
          where: { id },
          data: { hidden: true, status: "REJECTED" },
        });
        return event(mode, "توقف فرایند", "Withdrawn");
      }
      const old = c.interviews.find(
        (i) => i.id === iv && i.status === "SCHEDULED",
      );
      if (!old || !["ABSENT", "CANCEL"].includes(mode))
        return fail("ALREADY_DECIDED");
      const absent = mode === "ABSENT";
      if (absent && instant(old.date.toISOString(), old.startTime) > Date.now())
        return fail("TOO_EARLY");
      await tx.interview.update({
        where: { id: old.id },
        data: {
          status: "CANCELLED",
          notes: reason,
          result: absent ? "NO_SHOW" : null,
        },
      });
      return event(
        mode,
        old.stageName + (absent ? " · عدم حضور" : " · لغو"),
        old.stageName + (absent ? " · No show" : " · Cancelled"),
      );
    }
    if (!active) return fail("REQUEST_LOCKED");
    if (cmd.kind === "task") {
      if (!cmd.title.trim() || cmd.title.length > 240)
        return fail("INVALID_INPUT");
      await tx.candidateTask.create({
        data: { candidateId: id, title: cmd.title.trim() },
      });
      return event("TASK", "افزودن کار", "Task added");
    }
    if (cmd.kind === "toggle") {
      const t = c.tasks.find((t) => t.id === cmd.task);
      if (!t) return fail("NOT_FOUND");
      await tx.candidateTask.update({
        where: { id: t.id },
        data: { done: !t.done },
      });
      return event(
        "TASK_UPDATE",
        t.done ? "بازگشایی کار" : "اتمام کار",
        t.done ? "Task reopened" : "Task completed",
      );
    }
    if (cmd.kind === "slot") {
      const s = cmd.slot,
        error = slotError(s);
      if (error) return fail(error);
      const old = c.interviews.find(
        (i) => i.id === s.replaceId && i.status === "SCHEDULED",
      );
      if (s.replaceId && !old) return fail("ALREADY_DECIDED");
      const employee = await tx.employee.findFirst({
        where: { id: s.interviewer, status: "ACTIVE" },
      });
      if (!employee) return fail("NOT_FOUND");
      // Serialize bookings on the same calendar day across different requests.
      await tx.$queryRaw`SELECT 1::int AS locked FROM pg_advisory_xact_lock(9009,hashtext(${s.date}))`;
      const date = new Date(s.date);
      const slots = await tx.interview.findMany({
        where: {
          date: { gte: date, lt: new Date(+date + 86400000) },
          status: "SCHEDULED",
          request: { stage: 4, status: "APPROVED" },
          OR: [
            { candidateId: id },
            { interviewerId: employee.id },
            { interviewerId: null, interviewer: employee.name },
            { candidate: { email: { equals: c.email, mode: "insensitive" } } },
          ],
        },
        select: { id: true, startTime: true, endTime: true },
      });
      if (
        slots.some(
          (i) =>
            i.id !== old?.id &&
            overlaps(s.startTime, s.endTime!, i.startTime, i.endTime),
        )
      )
        return fail("OVERLAP");
      if (old)
        await tx.interview.update({
          where: { id: old.id },
          data: { status: "CANCELLED", notes: "تغییر زمان / Rescheduled" },
        });
      await tx.interview.create({
        data: {
          requestId,
          candidateId: id,
          date,
          stageName: s.stageName.trim(),
          type: s.type,
          startTime: s.startTime,
          endTime: s.endTime,
          interviewerId: employee.id,
          interviewer: employee.name,
          location: s.type === "IN_PERSON" ? s.location : null,
          meetingLink: s.type === "ONLINE" ? s.meetingLink : null,
        },
      });
      const detail = " · " + s.stageName + " · " + s.date + " " + s.startTime;
      return event(
        old ? "RESCHEDULE" : "INTERVIEW_SCHEDULED",
        (old ? "تغییر جلسه" : "رزرو جلسه") + detail,
        (old ? "Rescheduled" : "Scheduled") + detail,
      );
    }
    if (cmd.kind === "result") {
      const e = cmd.evaluation;
      if (
        !["PASS", "FAIL"].includes(e.result) ||
        !validInt(e.score, 0, 10) ||
        !e.notes?.trim() ||
        [e.notes, e.strengths, e.weaknesses].some(
          (x) => x != null && (typeof x !== "string" || x.length > 2000),
        )
      )
        return fail("INVALID_INPUT");
      const i = c.interviews.find(
        (i) => i.id === e.interviewId && i.status === "SCHEDULED",
      );
      if (!i) return fail("ALREADY_DECIDED");
      if (instant(i.date.toISOString(), i.startTime) > Date.now())
        return fail("TOO_EARLY");
      await tx.interview.update({
        where: { id: i.id },
        data: {
          status: "COMPLETED",
          result: e.result,
          notes: e.notes,
          score: e.score,
          strengths: e.strengths,
          weaknesses: e.weaknesses,
        },
      });
      if (e.result === "FAIL") {
        await tx.interview.updateMany({
          where: scheduled,
          data: { status: "CANCELLED" },
        });
        await tx.candidate.update({
          where: { id },
          data: { status: "REJECTED", hidden: true },
        });
      }
      return event(
        "EVALUATION",
        i.stageName + (e.result === "PASS" ? " · قبول" : " · رد"),
        i.stageName + " · " + e.result,
      );
    }
    if (!ready(c.interviews, c.tasks)) return fail("NOT_READY");
    await tx.interview.updateMany({
      where: { requestId, status: "SCHEDULED" },
      data: { status: "CANCELLED" },
    });
    const others = await tx.candidate.findMany({
      where: { requestId, id: { not: id }, status: { not: "REJECTED" } },
      select: { id: true },
    });
    await tx.candidateEvent.createMany({
      data: others.map((o) => ({
        candidateId: o.id,
        type: "CLOSED",
        title: "انتخاب متقاضی دیگر",
        titleEn: "Another applicant selected",
        actor: user.name,
      })),
    });
    await tx.candidate.updateMany({
      where: { requestId, id: { not: id } },
      data: { status: "REJECTED", hidden: true },
    });
    await tx.candidate.update({ where: { id }, data: { status: "FINAL" } });
    await tx.hiringRequest.update({
      where: { id: requestId },
      data: { stage: 5 },
    });
    return event("FINAL", "انتخاب نهایی", "Selected for offer");
  });
}
