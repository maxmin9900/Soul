"use server";

import { db } from "../db";
import { requireSession } from "../auth";
import { can, departmentScope } from "@/lib/permissions";

export interface SearchHit {
  id: string;
  kind: "position" | "employee" | "request" | "candidate";
  title: string;
  titleEn: string;
  subtitle: string;
  subtitleEn: string;
  href: string;
  badge?: string;
}

/**
 * Global search behind the top bar. Every branch is filtered by what the
 * caller may actually open, so results never leak across a department
 * manager's scope or into a workspace they cannot reach.
 */
export async function globalSearch(query: string, page = 0): Promise<SearchHit[]> {
  const user = await requireSession();
  const q = query.trim();
  const skip = Number.isSafeInteger(page) && page >= 0 ? page * 15 : 0;
  if (q.length < 2) return [];

  const scope = departmentScope(user);
  const like = { contains: q, mode: "insensitive" as const };
  const hits: SearchHit[] = [];

  if (can(user.role, "ws.org")) {
    const positions = await db.position.findMany({
      where: {
        AND: [
          scope ? { OR: [{ departmentId: scope }, { team: { departmentId: scope } }] } : {},
          { OR: [{ title: { contains: q } }, { titleEn: like }] },
        ],
      },
      skip, take: 15, orderBy: { id: "asc" },
      include: {
        department: { select: { name: true, nameEn: true } },
        team: { select: { name: true, nameEn: true, department: { select: { name: true, nameEn: true } } } },
      },
    });
    for (const p of positions) {
      const dept = p.department ?? p.team?.department ?? null;
      hits.push({
        id: p.id,
        kind: "position",
        title: p.title,
        titleEn: p.titleEn,
        subtitle: dept?.name ?? "—",
        subtitleEn: dept?.nameEn ?? "—",
        href: "/org",
        badge: p.status,
      });
    }
  }

  if (can(user.role, "hr.employee.viewAll") || can(user.role, "ws.org")) {
    const employees = await db.employee.findMany({
      where: {
        AND: [
          scope ? { OR: [{ position: { departmentId: scope } }, { position: { team: { departmentId: scope } } }] } : {},
          { OR: [{ name: { contains: q } }, { nameEn: like }, { email: like }] },
        ],
      },
      skip, take: 15, orderBy: { id: "asc" },
      include: { position: { select: { title: true, titleEn: true } } },
    });
    for (const e of employees) {
      hits.push({
        id: e.id,
        kind: "employee",
        title: e.name,
        titleEn: e.nameEn,
        subtitle: e.position?.title ?? e.email,
        subtitleEn: e.position?.titleEn ?? e.email,
        href: can(user.role, "ws.hr") ? `/hr?employee=${e.id}` : "/org",
        badge: e.status,
      });
    }
  }

  if (can(user.role, "ws.talent")) {
    const requests = await db.hiringRequest.findMany({
      where: {
        AND: [
          scope ? { departmentId: scope } : user.role === "FINANCE_MANAGER" ? { approvals: { some: { role: user.role } } } : {},
          { OR: [{ code: like }, { positionTitle: { contains: q } }, { positionTitleEn: like }] },
        ],
      },
      skip, take: 15, orderBy: [{ requestDate: "desc" }, { id: "asc" }],
    });
    for (const r of requests) {
      hits.push({
        id: r.id,
        kind: "request",
        title: `${r.code} · ${r.positionTitle}`,
        titleEn: `${r.code} · ${r.positionTitleEn}`,
        subtitle: r.departmentName,
        subtitleEn: r.departmentNameEn,
        href: `/talent?request=${r.id}`,
        badge: `S0${r.stage}`,
      });
    }

    if (user.role === "FINANCE_MANAGER") return hits;
    const candidates = await db.candidate.findMany({
      where: {
        AND: [
          scope ? { request: { departmentId: scope } } : {},
          { OR: [{ name: { contains: q } }, { nameEn: like }, { email: like }] },
        ],
      },
      skip, take: 15, orderBy: { id: "asc" },
      include: { request: { select: { code: true, positionTitle: true, positionTitleEn: true } } },
    });
    for (const c of candidates) {
      hits.push({
        id: c.id,
        kind: "candidate",
        title: c.name,
        titleEn: c.nameEn,
        subtitle: `${c.request.code} · ${c.request.positionTitle}`,
        subtitleEn: `${c.request.code} · ${c.request.positionTitleEn}`,
        href: `/talent?request=${c.requestId}`,
        badge: String(c.aiScore),
      });
    }
  }

  return hits;
}
