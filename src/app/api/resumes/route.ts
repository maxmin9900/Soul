import { createHash } from "node:crypto";
import { getSession, audit } from "@/server/auth";
import { db } from "@/server/db";
import { validFile } from "@/lib/cv";
import { admin, list, detail, lookup, confirm, attach } from "@/server/cv-bank";

const noStore = { "Cache-Control": "private, no-store" };
const reply = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: noStore });
export async function GET(req: Request) {
  const u = await getSession();
  if (!u || !admin(u)) return reply({}, 403);
  const p = new URL(req.url).searchParams;
  const id = p.get("id") || "";
  if (p.has("download")) {
    const [cv] = await db.$queryRaw<
      { payload: Uint8Array; ext: string }[]
    >`SELECT payload,ext FROM soul_sync.cv WHERE id=${id} AND state='ready'`;
    if (!cv?.payload) return reply({}, 404);
    await audit(u.userId, "cv.download", "Resume", id);
    return new Response(new Uint8Array(cv.payload), {
      headers: {
        ...noStore,
        "Content-Type": "application/octet-stream",
        "Content-Disposition": "attachment; filename=resume." + cv.ext,
        "X-Content-Type-Options": "nosniff",
      },
    });
  }
  if (p.has("lookup"))
    return reply(await lookup(p.get("email") || "", p.get("phone") || ""));
  if (id) {
    const data = await detail(id);
    if (!data) return reply({}, 404);
    await audit(u.userId, "cv.view", "Resume", id);
    return reply(data);
  }
  return reply(
    await list(
      p.get("q") || "",
      p.get("state") || "all",
      Math.max(0, Math.min(50000, Number(p.get("page")) | 0)),
    ),
  );
}
export async function POST(req: Request) {
  const h = req.headers,
    origin = h.get("origin"),
    host = h.get("host");
  if (
    !origin ||
    !host ||
    !URL.canParse(origin) ||
    ![new URL(origin).host, new URL(origin).hostname].includes(host) ||
    h.get("x-soul-cv") !== "1" ||
    (h.has("sec-fetch-site") && h.get("sec-fetch-site") !== "same-origin")
  )
    return reply({}, 403);
  const u = await getSession();
  if (!u || !admin(u)) return reply({}, 403);
  const len = Number(h.get("content-length"));
  const upload = h.get("content-type")?.startsWith("multipart/form-data;");
  if (
    !Number.isSafeInteger(len) ||
    len <= 0 ||
    len > (upload ? 5300000 : 350000)
  )
    return reply({ result: "size" }, 413);
  if (upload) {
    const form = await req.formData().catch(() => null);
    const file = form?.get("file"),
      target = String(form?.get("target") || "") || null;
    if (!(file instanceof File)) return reply({ result: "invalid" }, 400);
    const ext = file.name.split(".").pop()?.toLowerCase() || "";
    const buf = Buffer.from(await file.arrayBuffer());
    if (!validFile(ext, buf)) return reply({ result: "invalid" }, 400);
    if (
      target &&
      !(await db.hiringRequest.findFirst({
        where: {
          id: target,
          status: "APPROVED",
          stage: 3,
          jobDescription: { status: "PUBLISHED" },
        },
      }))
    )
      return reply({ result: "closed" }, 409);
    const hash = createHash("sha256").update(buf).digest("hex");
    return reply(
      await db.$transaction(async (tx) => {
        await tx.$queryRaw`SELECT 1 FROM pg_advisory_xact_lock(711703)`;
        const [existing] = await tx.$queryRaw<
          { id: string }[]
        >`SELECT id FROM soul_sync.cv WHERE digest=${hash}`;
        if (existing) return { result: "same", id: existing.id };
        const [load] = await tx.$queryRaw<
          { n: number }[]
        >`SELECT count(*)::int n FROM soul_sync.cv WHERE state IN ('working','queued') OR (actor=${u.userId} AND created>now()-interval '1 hour')`;
        if (load.n >= 150) return { result: "limit" };
        const [row] = await tx.$queryRaw<
          { id: string }[]
        >`INSERT INTO soul_sync.cv(filename,ext,digest,payload,actor,state,target)
     VALUES(${file.name.slice(0, 180)},${ext},${hash},${buf},${u.userId},'queued',${target}) RETURNING id`;
        await tx.auditLog.create({
          data: {
            actorId: u.userId,
            action: "cv.upload",
            entityType: "Resume",
            entityId: row.id,
          },
        });
        return { result: "ok", id: row.id };
      }),
    );
  }
  if (h.get("content-type") !== "application/json") return reply({}, 415);
  const b = await req.json().catch(() => null);
  if (!b || typeof b.id !== "string") return reply({}, 400);
  if (b.action === "confirm" && b.fields && typeof b.content === "string")
    return reply({
      result: await confirm(b.id, b.chosen, b.fields, b.content, u),
    });
  if (b.action === "apply" && typeof b.target === "string")
    return reply({ result: await attach(b.id, b.target, u) });
  if (b.action === "retry") {
    const n =
      await db.$executeRaw`UPDATE soul_sync.cv SET state='queued',attempts=0 WHERE id=${b.id} AND state='failed'`;
    return reply({ result: n ? "ok" : "stale" });
  }
  return reply({}, 400);
}
