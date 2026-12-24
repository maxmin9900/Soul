import { Router } from "express";
import { z } from "zod";
import { db } from "../db";
import { notFound } from "../errors";
import { pagination, parse } from "../http";
import { principal, requirePermission } from "../auth/middleware";
import { assertDepartmentScope, departmentFilter } from "../scope";
import { serializeCandidate } from "../serialize";
import { decideCandidate, intakeCandidate } from "../services/candidates";

export const candidateRouter: Router = Router();

const intakeSchema = z
  .object({
    requestId: z.string().optional(),
    positionId: z.string().optional(),
    name: z.string().trim().min(2).max(120),
    nameEn: z.string().max(120).optional(),
    email: z.string().trim().email(),
    phone: z.string().trim().max(32)
      .transform(v => v.replace(/[۰-۹٠-٩]/g, c => String(c.charCodeAt(0) & 15)).replace(/[\s()-]/g, ""))
      .refine(v => /^(?:\+98|0098|98|0)?9\d{9}$/.test(v), "Invalid mobile number").optional(),
    source: z.string().max(40).optional(),
    resumeText: z.string().trim().min(30).max(20000),
  })
  .refine((v) => v.requestId || v.positionId, { message: "Provide either requestId or positionId." });

/**
 * POST /v1/candidates — inbound applications from JobVision, Jobinja,
 * IranTalent, E-Estekhdam, the internal careers page, or a referral.
 */
candidateRouter.post("/candidates", requirePermission("ta.candidate.intake"), async (req, res) => {
  const me = principal(req);
  const body = parse(intakeSchema, req.body);
  const candidate = await intakeCandidate(me, body);
  res.status(201).json({ data: serializeCandidate(candidate) });
});

candidateRouter.get("/candidates", requirePermission("ws.talent"), async (req, res) => {
  const me = principal(req);
  const query = parse(
    z.object({
      requestId: z.string().optional(),
      status: z.string().optional(),
      minScore: z.coerce.number().min(0).max(100).optional(),
      source: z.string().optional(),
      includeHidden: z.coerce.boolean().optional(),
    }),
    req.query,
    "query",
  );
  const { skip, take, page, pageSize } = pagination(req);
  const scoped = departmentFilter(me).departmentId;

  const where = {
    ...(query.requestId ? { requestId: query.requestId } : {}),
    ...(query.status ? { status: query.status } : {}),
    ...(query.source ? { source: query.source } : {}),
    ...(query.minScore !== undefined ? { aiScore: { gte: query.minScore } } : {}),
    ...(query.includeHidden ? {} : { hidden: false }),
    ...(scoped ? { request: { departmentId: scoped } } : {}),
  };

  const [total, candidates] = await Promise.all([
    db.candidate.count({ where }),
    db.candidate.findMany({ where, orderBy: [{ aiScore: "desc" }], skip, take }),
  ]);
  res.json({ data: candidates.map(serializeCandidate), page, pageSize, total });
});

candidateRouter.get("/candidates/:id", requirePermission("ws.talent"), async (req, res) => {
  const me = principal(req);
  const candidate = await db.candidate.findUnique({
    where: { id: String(req.params.id) },
    include: { request: { select: { departmentId: true } }, events: { orderBy: { createdAt: "asc" } } },
  });
  if (!candidate) throw notFound("No such candidate.");
  assertDepartmentScope(me, candidate.request.departmentId);

  res.json({
    data: {
      ...serializeCandidate(candidate),
      timeline: candidate.events.map((e) => ({
        type: e.type,
        title: { fa: e.title, en: e.titleEn },
        actor: e.actor,
        at: e.createdAt.toISOString(),
      })),
    },
  });
});

candidateRouter.patch("/candidates/:id/decision", requirePermission("ta.candidate.decide"), async (req, res) => {
  const me = principal(req);
  const body = parse(z.object({ decision: z.enum(["SELECT", "REJECT"]) }), req.body);
  const candidate = await decideCandidate(me, String(req.params.id), body.decision);
  res.json({ data: serializeCandidate(candidate) });
});
