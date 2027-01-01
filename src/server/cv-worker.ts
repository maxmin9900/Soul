import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import { db } from "./db";
import { suggest } from "@/lib/cv";

type Job = { id: string; payload: Uint8Array; ext: string; attempts: number };
function read(job: Job) {
  return new Promise<string>((resolve, reject) => {
    const script = existsSync("read-cv.py")
      ? "read-cv.py"
      : "scripts/read-cv.py";
    const child = execFile(
      "python3",
      ["-I", script, job.ext],
      {
        timeout: 90000,
        maxBuffer: 300000,
        env: {
          NODE_ENV: process.env.NODE_ENV,
          PATH: process.env.PATH,
          OMP_THREAD_LIMIT: "1",
          LANG: "C.UTF-8",
        },
      },
      (err, out) => (err ? reject(err) : resolve(out.trim())),
    );
    child.stdin?.on("error", () => {}).end(job.payload);
  });
}
async function claim() {
  return db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT 1 FROM pg_advisory_xact_lock(711701)`;
    const [job] = await tx.$queryRaw<Job[]>`
      UPDATE soul_sync.cv SET state='working',lease=now()+interval '2 minutes',attempts=attempts+1
      WHERE id=(SELECT id FROM soul_sync.cv
        WHERE (state='queued' OR (state='working' AND lease<now()))
        AND NOT EXISTS(SELECT FROM soul_sync.cv WHERE state='working' AND lease>=now())
        ORDER BY created LIMIT 1 FOR UPDATE SKIP LOCKED)
      RETURNING id,payload,ext,attempts`;
    return job;
  });
}
async function tick() {
  const job = await claim();
  if (!job) return false;
  try {
    if (job.attempts > 3) throw Error();
    const text = await read(job);
    if (!text) throw Error();
    const catalog = await db.competency.findMany({
      select: { label: true },
      take: 56,
    });
    const fields = JSON.stringify(
      suggest(
        text,
        catalog.map((x) => x.label),
      ),
    );
    await db.$executeRaw`UPDATE soul_sync.cv SET state='review',content=${text},fields=${fields}::jsonb
      WHERE id=${job.id} AND attempts=${job.attempts} AND state='working'`;
  } catch {
    await db.$executeRaw`UPDATE soul_sync.cv SET state='failed' WHERE id=${job.id} AND attempts=${job.attempts} AND state='working'`;
  }
  return true;
}
export function start() {
  const scope = globalThis as typeof globalThis & { cvStarted?: boolean };
  if (scope.cvStarted) return;
  scope.cvStarted = true;
  const next = async () => {
    let delay = 5000;
    try {
      if (await tick()) delay = 250;
    } catch {
      delay = 30000;
      console.warn("[ATS] queue unavailable");
    }
    setTimeout(next, delay).unref();
  };
  setTimeout(next, 2000).unref();
}
