import { Router } from "express";
import { z } from "zod";
import { db } from "../db";
import { notFound } from "../errors";
import { pagination, parse } from "../http";
import { principal, requirePermission } from "../auth/middleware";
import { assertDepartmentScope, departmentFilter } from "../scope";
import { serializeInterview, serializeRequest } from "../serialize";

export const talentRouter: Router = Router();

const detailInclude = {
  approvals: { orderBy: { order: "asc" } },
  jobDescription: true,
  candidates: { orderBy: { aiScore: "desc" } },
  interviews: { orderBy: { date: "asc" } },
  offer: true,
} as const;

/**
 * GET /v1/hiring-requests — one row per request, carrying its current stage.
 * A department manager only sees their own department (Stage 01, Rule-08).
 */
talentRouter.get("/hiring-requests", requirePermission("ws.talent"), async (req, res) => {
  const me = principal(req);
  const query = parse(
    z.object({
      stage: z.coerce.number().int().min(1).max(5).optional(),
      status: z.string().optional(),
      departmentId: z.string().optional(),
    }),
    req.query,
    "query",
  );
  const { skip, take, page, pageSize } = pagination(req);
  const scoped = departmentFilter(me).departmentId;
  if (query.departmentId) assertDepartmentScope(me, query.departmentId);

  const where = {
    ...(query.stage ? { stage: query.stage } : {}),
    ...(query.status ? { status: query.status } : {}),
    ...(query.departmentId ? { departmentId: query.departmentId } : scoped ? { departmentId: scoped } : {}),
  };

  const [total, requests] = await Promise.all([
    db.hiringRequest.count({ where }),
    db.hiringRequest.findMany({ where, orderBy: [{ stage: "asc" }, { requestDate: "desc" }], skip, take }),
  ]);
  res.json({ data: requests.map((r) => serializeRequest(r)), page, pageSize, total });
});

talentRouter.get("/hiring-requests/:id", requirePermission("ws.talent"), async (req, res) => {
  const me = principal(req);
  const id = String(req.params.id);
  const request = await db.hiringRequest.findFirst({
    where: { OR: [{ id }, { code: id }] },
    include: detailInclude,
  });
  if (!request) throw notFound("No such hiring request.");
  assertDepartmentScope(me, request.departmentId);
  res.json({ data: serializeRequest(request, true) });
});

talentRouter.get("/hiring-requests/:id/activity", requirePermission("ws.talent"), async (req, res) => {
  const me = principal(req);
  const id = String(req.params.id);
  const request = await db.hiringRequest.findFirst({ where: { OR: [{ id }, { code: id }] }, select: { id: true, departmentId: true } });
  if (!request) throw notFound("No such hiring request.");
  assertDepartmentScope(me, request.departmentId);

  const activities = await db.activity.findMany({ where: { requestId: request.id }, orderBy: { createdAt: "desc" }, take: 100 });
  res.json({
    data: activities.map((a) => ({
      type: a.type,
      message: { fa: a.message, en: a.messageEn },
      actor: a.actor,
      at: a.createdAt.toISOString(),
    })),
  });
});

talentRouter.get("/interviews", requirePermission("ws.talent"), async (req, res) => {
  const me = principal(req);
  const query = parse(
    z.object({ candidateId: z.string().optional(), requestId: z.string().optional(), status: z.string().optional() }),
    req.query,
    "query",
  );
  const { skip, take, page, pageSize } = pagination(req);
  const scoped = departmentFilter(me).departmentId;

  const where = {
    ...(query.candidateId ? { candidateId: query.candidateId } : {}),
    ...(query.requestId ? { requestId: query.requestId } : {}),
    ...(query.status ? { status: query.status } : {}),
    ...(scoped ? { request: { departmentId: scoped } } : {}),
  };

  const [total, interviews] = await Promise.all([
    db.interview.count({ where }),
    db.interview.findMany({ where, orderBy: { date: "asc" }, skip, take }),
  ]);
  res.json({ data: interviews.map(serializeInterview), page, pageSize, total });
});

talentRouter.get("/offers", requirePermission("ws.talent"), async (req, res) => {
  const me = principal(req);
  const scoped = departmentFilter(me).departmentId;
  const offers = await db.offer.findMany({
    where: scoped ? { request: { departmentId: scoped } } : {},
    include: { candidate: { select: { name: true, nameEn: true } }, request: { select: { code: true, positionTitle: true, positionTitleEn: true } } },
    orderBy: { createdAt: "desc" },
  });
  res.json({
    data: offers.map((o) => ({
      id: o.id,
      requestCode: o.request.code,
      position: { fa: o.request.positionTitle, en: o.request.positionTitleEn },
      candidate: { fa: o.candidate.name, en: o.candidate.nameEn },
      salary: o.salary,
      probationSalary: o.probationSalary,
      probationMonths: o.probationMonths,
      startDate: o.startDate.toISOString(),
      contractMonths: o.contractMonths,
      contractType: o.contractType,
      status: o.status,
    })),
  });
});

/** The publishing channels a portal integration can target. */
talentRouter.get("/channels", requirePermission("ws.talent"), async (_req, res) => {
  const connectors = await db.connector.findMany({ where: { category: "JOB_BOARD" }, orderBy: { createdAt: "asc" } });
  res.json({
    data: connectors.map((c) => ({
      key: c.key,
      name: { fa: c.name, en: c.nameEn },
      status: c.status,
      connectedAt: c.connectedAt?.toISOString() ?? null,
    })),
  });
});

/** Published jobs, for a careers page or portal to render. */
talentRouter.get("/jobs", requirePermission("ws.talent"), async (_req, res) => {
  const jobs = await db.jobDescription.findMany({
    where: { status: "PUBLISHED" },
    include: { request: { select: { code: true, positionId: true, departmentName: true, departmentNameEn: true } } },
    orderBy: { publishedAt: "desc" },
  });
  res.json({
    data: jobs.map((j) => ({
      requestCode: j.request.code,
      positionId: j.request.positionId,
      title: j.jobTitle,
      department: { fa: j.request.departmentName, en: j.request.departmentNameEn },
      city: j.city,
      employmentType: j.employmentType,
      workLevel: j.workLevel,
      experienceYears: j.experienceYears,
      minDegree: j.minDegree,
      salary: { min: j.salaryMin, max: j.salaryMax },
      description: j.description,
      workDays: j.workDays,
      workHours: j.workHours,
      militaryStatus: j.militaryStatus,
      skills: JSON.parse(j.skills ?? "[]") as string[],
      channels: JSON.parse(j.channels) as string[],
      publishedAt: j.publishedAt?.toISOString() ?? null,
    })),
  });
});
