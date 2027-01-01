import { db } from "./db";
import { analyzeResume } from "./ai/gateway";
import { parseJson } from "@/lib/utils";
import { tel, ascii } from "@/lib/cv";
import { isValidEmail, isValidPhone } from "@/lib/validation";
import type { SessionUser } from "@/lib/permissions";

type CV = {
  id: string;
  name: string;
  phone: string;
  email: string;
  fields: Record<string, string>;
  content: string;
  person: string;
  state: string;
  target: string | null;
  filename: string;
  ext: string;
  created: Date;
};
export const admin = (u: SessionUser | null) =>
  u?.role === "CEO" || u?.role === "HR_MANAGER";
const open = {
  stage: 3,
  status: "APPROVED",
  jobDescription: { status: "PUBLISHED" },
};
export async function list(q: string, filter: string, page: number) {
  const query =
    "%" +
    q
      .trim()
      .slice(0, 100)
      .replace(/[\\%_]/g, (x) => "\\" + x) +
    "%";
  const rows = await db.$queryRaw<CV[]>`
   SELECT c.id,c.filename,c.state,c.target,c.created,c.person,c.fields->>'skills' skills,
    coalesce(p.name,c.fields->>'name') AS name,coalesce(p.email,c.fields->>'email') AS email,
    (SELECT count(*)::int FROM soul_sync.cv v WHERE v.person=p.id) versions
   FROM soul_sync.cv c LEFT JOIN soul_sync.person p ON p.id=c.person
   WHERE (${filter}='all' OR c.state=${filter} OR (${filter}='pending' AND c.state IN ('working','queued')))
    AND (${query}='%%' OR concat_ws(' ',p.name,p.email,p.phone,c.filename,c.content,c.fields::text) ILIKE ${query})
    AND (p.id IS NULL OR ${query}<>'%%' OR c.id=(SELECT id FROM soul_sync.cv WHERE person=p.id ORDER BY created DESC,id DESC LIMIT 1))
   ORDER BY c.created DESC,c.id DESC LIMIT 31 OFFSET ${page * 30}`;
  const jobs = await db.hiringRequest.findMany({
    where: open,
    select: {
      id: true,
      code: true,
      positionTitle: true,
      positionTitleEn: true,
    },
  });
  const counts = await db.$queryRaw<
    { state: string; n: number }[]
  >`SELECT state,count(*)::int n FROM soul_sync.cv GROUP BY state UNION ALL SELECT 'people',count(*)::int FROM soul_sync.person`;
  return {
    rows: rows.slice(0, 30),
    more: rows.length > 30,
    jobs,
    counts: Object.fromEntries(counts.map((x) => [x.state, x.n])),
  };
}
export function lookup(email: string, phone: string) {
  const key = tel(phone);
  return db.$queryRaw`SELECT id,name,email,phone FROM soul_sync.person WHERE email=${email.trim().toLowerCase()} OR (length(${key})=10 AND phone=${key}) ORDER BY (email=${email.trim().toLowerCase()}) DESC LIMIT 12`;
}
export async function detail(id: string) {
  const [cv] = await db.$queryRaw<
    CV[]
  >`SELECT id,person,created,filename,state,fields,content,ext,target FROM soul_sync.cv WHERE id=${id}`;
  if (!cv) return null;
  const versions =
    await db.$queryRaw`SELECT id,filename,created FROM soul_sync.cv WHERE person=${cv.person} ORDER BY created DESC`;
  const applications =
    await db.$queryRaw`SELECT a.cv,r.id,r.code,r."positionTitle" title,r."positionTitleEn" english,c.status FROM soul_sync.application a
  JOIN soul_sync.cv v ON v.id=a.cv JOIN "Candidate" c ON c.id=a.candidate
  JOIN "HiringRequest" r ON r.id=c."requestId" WHERE v.person=${cv.person} ORDER BY c."createdAt" DESC`;
  return { cv, versions, applications };
}
const limits = {
  name: 140,
  email: 254,
  phone: 35,
  city: 100,
  title: 1500,
  languages: 1500,
  certificates: 1500,
  projects: 1500,
  salary: 1500,
  skills: 1500,
  education: 2000,
  experience: 4000,
  links: 1200,
};
export async function confirm(
  id: string,
  chosen: string,
  input: Record<string, unknown>,
  content: string,
  u: SessionUser,
) {
  const f = Object.fromEntries(
    Object.entries(limits).map(([k]) => [k, String(input[k] ?? "").trim()]),
  );
  f.email = f.email.toLowerCase();
  f.phone = ascii(f.phone);
  if (Object.entries(limits).some(([k, max]) => f[k].length > max))
    return "invalid";
  if (
    !f.name ||
    !isValidEmail(f.email) ||
    (f.phone && !isValidPhone(f.phone)) ||
    !content.trim() ||
    content.length > 60000
  )
    return "invalid";
  return db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT 1 FROM pg_advisory_xact_lock(711702)`;
    const [cv] = await tx.$queryRaw<
      { state: string }[]
    >`SELECT state FROM soul_sync.cv WHERE id=${id} FOR UPDATE`;
    if (!cv || cv.state !== "review") return "stale";
    const key = tel(f.phone);
    const hits = await tx.$queryRaw<
      { id: string; email: string; phone: string }[]
    >`SELECT id,email,phone FROM soul_sync.person WHERE email=${f.email} OR (length(${key})=10 AND phone=${key}) FOR UPDATE`;
    const exact = hits.find((x) => x.email === f.email);
    if (exact && exact.id !== chosen) return "duplicate";
    if (!exact && hits.length && chosen !== "separate") return "duplicate";
    if (exact) {
      await tx.$executeRaw`UPDATE soul_sync.person SET name=${f.name},phone=coalesce(nullif(${key},''),phone) WHERE id=${exact.id}`;
    } else {
      await tx.$executeRaw`INSERT INTO soul_sync.person(email,name,phone) VALUES(${f.email},${f.name},${key})`;
    }
    await tx.$executeRaw`UPDATE soul_sync.cv SET state='ready',fields=${JSON.stringify(f)}::jsonb,content=${content.trim()},
   person=(SELECT id FROM soul_sync.person WHERE email=${f.email}) WHERE id=${id}`;
    await tx.auditLog.create({
      data: {
        actorId: u.userId,
        action: "cv.confirm",
        entityType: "Resume",
        entityId: id,
      },
    });
    return "ok";
  });
}
export async function attach(id: string, requestId: string, u: SessionUser) {
  const [cv] = await db.$queryRaw<
    CV[]
  >`SELECT c.content,c.person,c.fields,p.email,p.name,p.phone FROM soul_sync.cv c JOIN soul_sync.person p ON p.id=c.person WHERE c.id=${id} AND c.state='ready'`;
  const job = await db.hiringRequest.findFirst({
    where: { id: requestId, ...open },
    include: { jobDescription: true },
  });
  if (!job?.jobDescription || !cv?.content) return "closed";
  const jd = job.jobDescription;
  const where = {
    requestId,
    email: { equals: cv.email, mode: "insensitive" as const },
  };
  if (await db.candidate.findFirst({ where })) return "applied";
  const req = await db.skillRequirement.findMany({
    where: { positionId: job.positionId },
    select: { skill: { select: { label: true } } },
  });
  const analysis = await analyzeResume(
    cv.content,
    {
      jobTitle: job.positionTitle,
      department: job.departmentName,
      skills: [
        ...req.map((x) => x.skill.label),
        ...parseJson<string[]>(jd.skills || "[]", []),
      ],
    },
    u.userId,
  );
  return db.$transaction(async (tx) => {
    const [available] =
      (await tx.$queryRaw`SELECT 1 FROM "HiringRequest" r JOIN "JobDescription" j ON j."requestId"=r.id WHERE r.id=${requestId}
   AND r.status='APPROVED' AND r.stage=3 AND j.status='PUBLISHED' FOR UPDATE OF r,j`) as unknown[];
    if (!available) return "closed";
    if (await tx.candidate.findFirst({ where })) return "applied";
    await tx.$queryRaw`SELECT set_config('soul.cv',${id},true)`;
    const c = await tx.candidate.create({
      data: {
        requestId,
        name: cv.name,
        nameEn: cv.name,
        email: cv.email,
        phone: cv.fields.phone || null,
        source: "internal",
        resumeText: cv.content,
        status: "RANKED",
        resumeSummary: analysis.summary,
        resumeSummaryEn: analysis.summaryEn,
        aiScore: analysis.score,
        aiMatch: analysis.match,
        aiStrengths: JSON.stringify(analysis.strengths),
        aiRisks: JSON.stringify(analysis.risks),
        skills: JSON.stringify(analysis.skills),
        experience: cv.fields.experience || "—",
        education: cv.fields.education || "—",
        events: {
          create: {
            type: "AI_SCREENING",
            title: "ورود از بانک رزومه",
            titleEn: "Added from resume bank",
            actor: u.name,
          },
        },
      },
    });
    await tx.auditLog.create({
      data: {
        actorId: u.userId,
        action: "candidate.create",
        entityType: "Candidate",
        entityId: c.id,
      },
    });
    return "ok";
  });
}
