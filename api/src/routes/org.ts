import { Router } from "express";
import { z } from "zod";
import { db } from "../db";
import { notFound } from "../errors";
import { pagination } from "../http";
import { principal, requirePermission } from "../auth/middleware";
import { assertDepartmentScope, departmentFilter, positionScopeFilter } from "../scope";
import { serializeDepartment, serializeEmployee, serializePosition, serializeTeam } from "../serialize";

export const orgRouter: Router = Router();

const positionSelect = {
  id: true,
  title: true,
  titleEn: true,
  kind: true,
  status: true,
  jobDescription: true,
  note: true,
  teamId: true,
  departmentId: true,
  employee: { select: { id: true, name: true, nameEn: true, email: true } },
} as const;

const employeeInclude = {
  position: {
    select: {
      title: true,
      titleEn: true,
      department: { select: { name: true, nameEn: true } },
      team: { select: { name: true, nameEn: true, department: { select: { name: true, nameEn: true } } } },
    },
  },
} as const;

/* ── Departments ─────────────────────────────────────────────── */

orgRouter.get(
  "/departments",
  requirePermission("ws.org"),
  async (req, res) => {
    const me = principal(req);
    const departments = await db.department.findMany({
      where: { ...(departmentFilter(me).departmentId ? { id: departmentFilter(me).departmentId } : {}) },
      orderBy: { sortOrder: "asc" },
      include: {
        positions: { where: { kind: "DEPT_HEAD" }, select: positionSelect },
        teams: {
          orderBy: { sortOrder: "asc" },
          include: { positions: { orderBy: [{ kind: "asc" }, { sortOrder: "asc" }], select: positionSelect } },
        },
      },
    });
    res.json({ data: departments.map(serializeDepartment) });
  },
);

orgRouter.get(
  "/departments/:id",
  requirePermission("ws.org"),
  async (req, res) => {
    const me = principal(req);
    const department = await db.department.findUnique({
      where: { id: String(req.params.id) },
      include: {
        positions: { where: { kind: "DEPT_HEAD" }, select: positionSelect },
        teams: {
          orderBy: { sortOrder: "asc" },
          include: { positions: { orderBy: [{ kind: "asc" }, { sortOrder: "asc" }], select: positionSelect } },
        },
      },
    });
    if (!department) throw notFound("No such department.");
    assertDepartmentScope(me, department.id);
    res.json({ data: serializeDepartment(department) });
  },
);

/* ── Teams ───────────────────────────────────────────────────── */

orgRouter.get(
  "/teams",
  requirePermission("ws.org"),
  async (req, res) => {
    const me = principal(req);
    const query = z.object({ departmentId: z.string().optional() }).parse(req.query);
    const scoped = departmentFilter(me).departmentId;
    if (query.departmentId) assertDepartmentScope(me, query.departmentId);

    const teams = await db.team.findMany({
      where: { departmentId: query.departmentId ?? scoped ?? undefined },
      orderBy: { sortOrder: "asc" },
      include: { positions: { orderBy: [{ kind: "asc" }, { sortOrder: "asc" }], select: positionSelect } },
    });
    res.json({ data: teams.map(serializeTeam) });
  },
);

/* ── Positions ───────────────────────────────────────────────── */

orgRouter.get(
  "/positions",
  requirePermission("ws.org"),
  async (req, res) => {
    const me = principal(req);
    const query = z
      .object({
        status: z.enum(["VACANT", "HIRING", "FILLED"]).optional(),
        kind: z.enum(["CEO", "DEPT_HEAD", "TEAM_LEAD", "MEMBER"]).optional(),
        teamId: z.string().optional(),
        q: z.string().optional(),
      })
      .parse(req.query);
    const { skip, take, page, pageSize } = pagination(req);

    const where = {
      ...positionScopeFilter(me),
      ...(query.status ? { status: query.status } : {}),
      ...(query.kind ? { kind: query.kind } : {}),
      ...(query.teamId ? { teamId: query.teamId } : {}),
      ...(query.q
        ? { OR: [{ title: { contains: query.q } }, { titleEn: { contains: query.q, mode: "insensitive" as const } }] }
        : {}),
    };

    const [total, positions] = await Promise.all([
      db.position.count({ where }),
      db.position.findMany({ where, orderBy: [{ kind: "asc" }, { title: "asc" }], skip, take, select: positionSelect }),
    ]);
    res.json({ data: positions.map(serializePosition), page, pageSize, total });
  },
);

orgRouter.get(
  "/positions/:id",
  requirePermission("ws.org"),
  async (req, res) => {
    const me = principal(req);
    const position = await db.position.findUnique({
      where: { id: String(req.params.id) },
      select: { ...positionSelect, team: { select: { departmentId: true } } },
    });
    if (!position) throw notFound("No such position.");
    const teamDepartmentId = (position as { team?: { departmentId: string } | null }).team?.departmentId;
    assertDepartmentScope(me, position.departmentId ?? teamDepartmentId);
    res.json({ data: serializePosition(position) });
  },
);

/* ── Employees ───────────────────────────────────────────────── */

orgRouter.get(
  "/employees",
  requirePermission("hr.employee.viewAll"),
  async (req, res) => {
    const me = principal(req);
    const query = z.object({ q: z.string().optional(), status: z.string().optional() }).parse(req.query);
    const { skip, take, page, pageSize } = pagination(req);
    const scoped = departmentFilter(me).departmentId;

    const where = {
      ...(scoped ? { OR: [{ position: { departmentId: scoped } }, { position: { team: { departmentId: scoped } } }] } : {}),
      ...(query.status ? { status: query.status } : {}),
      ...(query.q
        ? {
            OR: [
              { name: { contains: query.q } },
              { nameEn: { contains: query.q, mode: "insensitive" as const } },
              { email: { contains: query.q, mode: "insensitive" as const } },
            ],
          }
        : {}),
    };

    const [total, employees] = await Promise.all([
      db.employee.count({ where }),
      db.employee.findMany({ where, orderBy: { name: "asc" }, skip, take, include: employeeInclude }),
    ]);
    res.json({ data: employees.map(serializeEmployee), page, pageSize, total });
  },
);

orgRouter.get(
  "/employees/:id",
  requirePermission("hr.employee.viewAll"),
  async (req, res) => {
    const me = principal(req);
    const employee = await db.employee.findUnique({ where: { id: String(req.params.id) }, include: employeeInclude });
    if (!employee) throw notFound("No such employee.");
    res.json({ data: serializeEmployee(employee) });
  },
);
