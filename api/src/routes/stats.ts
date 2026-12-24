import { Router } from "express";
import { db } from "../db";
import { principal, requirePermission } from "../auth/middleware";
import { scopedDepartmentId } from "../scope";

export const statsRouter: Router = Router();

/**
 * GET /v1/stats — the same aggregates the Reports workspace shows, so an
 * external dashboard can mirror them without re-deriving the rules.
 */
statsRouter.get("/stats", requirePermission("ws.reports"), async (req, res) => {
  const me = principal(req);
  const scope = scopedDepartmentId(me);

  const positionWhere = scope ? { OR: [{ departmentId: scope }, { team: { departmentId: scope } }] } : {};
  const requestWhere = scope ? { departmentId: scope } : {};
  const employeeWhere = scope
    ? { OR: [{ position: { departmentId: scope } }, { position: { team: { departmentId: scope } } }] }
    : {};

  const [byStatus, byStage, candidateAgg, candidateCount, employees, departments, openRequests, closedRequests] =
    await Promise.all([
      db.position.groupBy({ by: ["status"], where: positionWhere, _count: { _all: true } }),
      db.hiringRequest.groupBy({ by: ["stage"], where: { ...requestWhere, status: { in: ["PENDING", "APPROVED"] } }, _count: { _all: true } }),
      db.candidate.aggregate({ where: scope ? { request: { departmentId: scope } } : {}, _avg: { aiScore: true } }),
      db.candidate.count({ where: { hidden: false, ...(scope ? { request: { departmentId: scope } } : {}) } }),
      db.employee.count({ where: { status: "ACTIVE", ...employeeWhere } }),
      db.department.count(scope ? { where: { id: scope } } : undefined),
      db.hiringRequest.count({ where: { ...requestWhere, status: { in: ["PENDING", "APPROVED"] } } }),
      db.hiringRequest.findMany({ where: { ...requestWhere, status: "CLOSED", closedAt: { not: null } }, select: { requestDate: true, closedAt: true } }),
    ]);

  const count = (status: string) => byStatus.find((s) => s.status === status)?._count._all ?? 0;
  const filled = count("FILLED");
  const hiring = count("HIRING");
  const vacant = count("VACANT");
  const total = filled + hiring + vacant;

  const timeToHire = closedRequests.length
    ? Math.round(
        closedRequests.reduce((sum, r) => sum + (r.closedAt!.getTime() - r.requestDate.getTime()) / 864e5, 0) / closedRequests.length,
      )
    : null;

  res.json({
    data: {
      scope: { departmentId: scope },
      departments,
      headcount: employees,
      positions: { total, filled, hiring, vacant },
      fillRate: total ? Math.round((filled / total) * 100) : 0,
      vacancyRate: total ? Math.round((vacant / total) * 100) : 0,
      hiringRequests: {
        open: openRequests,
        completed: closedRequests.length,
        byStage: [1, 2, 3, 4, 5].map((stage) => ({
          stage,
          count: byStage.find((s) => s.stage === stage)?._count._all ?? 0,
        })),
      },
      candidates: { active: candidateCount, avgAiScore: Math.round(candidateAgg._avg.aiScore ?? 0) },
      timeToHireDays: timeToHire,
    },
  });
});
