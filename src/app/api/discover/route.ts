import { getSession } from "@/server/auth";
import { admin } from "@/server/cv-bank";
import { openings, search, suggestions, savePool } from "@/server/discovery";
import { categories, empty, split } from "@/lib/discovery";
import { allowed } from "@/server/avalai";
const send = (v: unknown, status = 200) =>
  Response.json(v, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
export async function POST(req: Request) {
  const h = req.headers,
    origin = h.get("origin"),
    host = h.get("host");
  if (
    !origin ||
    !host ||
    !URL.canParse(origin) ||
    ![new URL(origin).host, new URL(origin).hostname].includes(host) ||
    h.get("x-soul-discover") !== "1" ||
    (h.has("sec-fetch-site") && h.get("sec-fetch-site") !== "same-origin")
  )
    return send({}, 403);
  const u = await getSession();
  if (!u || !admin(u)) return send({}, 403);
  const length = Number(h.get("content-length"));
  if (
    !Number.isSafeInteger(length) ||
    length < 1 ||
    length > 16000 ||
    h.get("content-type") !== "application/json"
  )
    return send({}, 400);
  const b = await req.json().catch(() => null);
  if (!b || !allowed("ats-search:" + u.userId, 70)) return send({}, 429);
  if (b.action === "pool" && typeof b.person === "string" && b.pool)
    return (await savePool(b.person, b.pool, u.userId))
      ? send({ ok: true })
      : send({}, 409);
  if (typeof b.job !== "string") return send({}, 400);
  const jobs = await openings(),
    job = jobs.find((j) => j.id === b.job);
  if (b.job && !job) return send({}, 410);
  if (b.action === "suggest" && job)
    return send(await suggestions(job.skills, u.userId));
  if (
    b.action !== "search" ||
    typeof b.unused !== "boolean" ||
    typeof b.tag !== "string" ||
    b.tag.length > 120 ||
    !["all", "active", "due", ...categories].includes(b.scope) ||
    !Number.isInteger(b.page) ||
    b.page < 0 ||
    b.page > 500 ||
    !b.filters ||
    Object.keys(empty).some(
      (k) => typeof b.filters[k] !== "string" || b.filters[k].length > 500,
    ) ||
    b.filters.skills
      .split(/[,،;؛\n]/)
      .some((s: string) => s.trim().length > 80) ||
    split(b.filters.skills).length > 20 ||
    !/^(?:\d{1,2}(?:\.\d{1,2})?)?$/.test(b.filters.years) ||
    !/^\d{0,12}$/.test(b.filters.salary)
  )
    return send({}, 400);
  return send({ ...(await search(b, job?.skills || [], u.userId)), jobs });
}
