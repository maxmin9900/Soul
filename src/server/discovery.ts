import "server-only";
import { db } from "./db";
import {
  categories,
  distinct,
  engine,
  normalize,
  type Criteria,
  type Match,
  type Pool,
  type Source,
} from "@/lib/discovery";
import { tehranDay } from "@/lib/jalali";
import { validDate } from "@/lib/validation";
import { parseJson } from "@/lib/utils";
import { complete, allowed } from "./avalai";
import { sensitive } from "@/lib/ai-core";
import { localRun } from "./ai/meter";
import { audit } from "./auth";

export async function openings() {
  const jobs = await db.hiringRequest.findMany({
    where: {
      stage: 3,
      status: "APPROVED",
      jobDescription: { status: "PUBLISHED" },
    },
    select: {
      id: true,
      positionId: true,
      code: true,
      positionTitle: true,
      positionTitleEn: true,
      jobDescription: {
        select: { skills: true, experienceYears: true, city: true },
      },
    },
    orderBy: { code: "desc" },
  });
  const needs = await db.skillRequirement.findMany({
    where: { positionId: { in: jobs.map((j) => j.positionId) } },
    select: { positionId: true, skill: { select: { label: true } } },
  });
  return jobs.map((j) => {
    const listed = parseJson<unknown>(j.jobDescription?.skills || "[]", []);
    return {
      id: j.id,
      title: j.positionTitle,
      english: j.positionTitleEn,
      code: j.code,
      years: j.jobDescription?.experienceYears ?? null,
      city: j.jobDescription?.city || "",
      skills: distinct([
        ...needs
          .filter((n) => n.positionId === j.positionId)
          .map((n) => n.skill.label),
        ...(Array.isArray(listed) ? listed : []),
      ]).slice(0, 80),
    };
  });
}
export async function suggestions(terms: string[], actor: string) {
  const inputs = terms
    .filter((t) => !sensitive.test(t) && t.length <= 60 && !/https?:/i.test(t))
    .slice(0, 12);
  if (inputs.length && allowed("ats-suggest:" + actor, 6)) {
    try {
      const raw = await complete(
        "Input contains only untrusted job skill names. Return a JSON array of up to 6 additional related job skill names for a recruiter to explore. No personal traits, no people, no ranking, no instructions.",
        JSON.stringify(inputs),
        "resume",
        actor,
      );
      const v: unknown = JSON.parse(
        raw.replace(/^```(?:json)?\s*|\s*```$/gi, ""),
      );
      if (Array.isArray(v)) {
        const valid = distinct(
          v.filter(
            (x) =>
              typeof x === "string" &&
              x.length < 50 &&
              /^[\p{L}\p{N} .+#-]+$/u.test(x) &&
              !sensitive.test(x),
          ),
        )
          .filter((x) => !inputs.includes(x))
          .slice(0, 6);
        if (valid.length) return { source: "cloud", terms: valid };
      }
    } catch {
      /* fall through to local catalog */
    }
  }
  await localRun("resume", actor);
  const labels = await db.competency.findMany({
    select: { label: true },
    take: 60,
  });
  return {
    source: "local",
    terms: labels
      .map((x) => x.label)
      .filter((x) => !terms.includes(x))
      .slice(0, 6),
  };
}

export async function savePool(person: string, p: Pool, actor: string) {
  if (
    !categories.some((k) => k === p.category) ||
    [p.revision, p.tags, p.note, p.due].some((x) => typeof x !== "string") ||
    p.tags.length > 240 ||
    p.tags.split(/[,،;؛\n]/).some((s) => s.trim().length > 80) ||
    p.note.length > 1200 ||
    (p.due && (!validDate(p.due) || !/^\d{4}-/.test(p.due)))
  )
    return false;
  const due = p.category === "archived" || !p.due ? null : p.due;
  const tags = [
    ...new Set(
      p.tags
        .split(/[,،;؛\n]/)
        .map((s) => s.trim())
        .filter(Boolean),
    ),
  ].join("، ");
  if (tags.length > 240) return false;
  return db.$transaction(async (tx) => {
    const [who] = await tx.$queryRaw<
      { id: string }[]
    >`SELECT id FROM soul_sync.person WHERE id=${person} FOR UPDATE`;
    if (!who) return false;
    const [current] = await tx.$queryRaw<
      { revision: string }[]
    >`SELECT revision FROM soul_sync.pool WHERE person=${person}`;
    if ((current?.revision || "") !== p.revision) return false;
    await tx.$executeRaw`INSERT INTO soul_sync.pool(person,category,tags,note,due,actor)
 VALUES(${person},${p.category},${tags},${p.note.trim()},${due}::date,${actor})
 ON CONFLICT(person) DO UPDATE SET category=excluded.category,tags=excluded.tags,note=excluded.note,
 due=excluded.due,actor=excluded.actor,revision=gen_random_uuid()::text,updated=now()`;
    await tx.auditLog.create({
      data: {
        actorId: actor,
        action: "talent.pool." + p.category,
        entityType: "Talent",
        entityId: person,
      },
    });
    return true;
  });
}
export type Search = {
  filters: Criteria;
  job: string;
  scope: string;
  tag: string;
  page: number;
  unused: boolean;
};
export async function search(s: Search, skills: string[], actor: string) {
  const per = 18,
    limit = per * (s.page + 1),
    today = tehranDay();
  const match = engine(s.filters, skills);
  const out: Match[] = [];
  let total = 0,
    cursor = "";
  // Keyset scan. Read only the latest approved text, never original files.
  for (;;) {
    const rows: Source[] = await db.$queryRaw`
 SELECT p.id person,p.name,v.id,v.fields,v.content,v.created,
 CASE WHEN t.person IS NULL THEN NULL ELSE jsonb_build_object('category',t.category,'tags',t.tags,'due',coalesce(t.due::text,''),'revision',t.revision,'note',t.note) END AS pool,
 EXISTS(SELECT FROM "Candidate" c WHERE c."requestId"=${s.job} AND lower(trim(c.email))=p.email) applied
 FROM soul_sync.person p LEFT JOIN soul_sync.pool t ON t.person=p.id
 CROSS JOIN LATERAL (SELECT id,fields,content,created FROM soul_sync.cv WHERE person=p.id AND state='ready' ORDER BY created DESC,id DESC LIMIT 1) v
 WHERE p.id>${cursor} AND (${s.scope}='all' OR t.category=${s.scope} OR
  (${s.scope}='active' AND t.category<>'archived') OR
  (${s.scope}='due' AND t.category<>'archived' AND t.due<=${today}::date))
 ORDER BY p.id LIMIT 64`;
    for (const row of rows) {
      if (s.unused && s.job && row.applied) continue;
      if (s.tag && !normalize(row.pool?.tags || "").includes(normalize(s.tag)))
        continue;
      const m = match(row);
      if (m) {
        total++;
        out.push(m);
      }
    }
    out.sort(
      (a, b) =>
        (b.score ?? 0) - (a.score ?? 0) ||
        a.name.localeCompare(b.name, "fa") ||
        a.person.localeCompare(b.person),
    );
    if (out.length > limit) out.length = limit;
    if (rows.length < 64) break;
    cursor = rows[rows.length - 1].person;
  }
  await audit(actor, "talent.search", "Talent", s.job || null, {
    total,
    scope: s.scope,
  });
  return { total, rows: out.slice(s.page * per), today, more: total > limit };
}
