#!/usr/bin/env node
/**
 * api/prisma/schema.prisma is a verbatim copy of the repo-root prisma/schema.prisma
 * (the Next.js app owns that file — the API must never edit it).
 * This script fails the build when the two diverge, so a schema change in the web app
 * cannot silently drift away from the API's generated Prisma client.
 *
 * Fix a failure with:  cp ../prisma/schema.prisma api/prisma/schema.prisma  (from the repo root)
 */
import { readFileSync, existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const local = resolve(here, "..", "prisma", "schema.prisma");
const root = resolve(here, "..", "..", "prisma", "schema.prisma");

const norm = (p) => readFileSync(p, "utf8").replace(/\r\n/g, "\n").trimEnd();

if (!existsSync(root)) {
  // Inside a Docker image built from api/ alone the root schema may be absent — skip rather than fail.
  console.log("[check:schema] root prisma/schema.prisma not present — skipping divergence check.");
  process.exit(0);
}
if (!existsSync(local)) {
  console.error("[check:schema] api/prisma/schema.prisma is missing.");
  process.exit(1);
}
if (norm(local) !== norm(root)) {
  console.error(
    "[check:schema] api/prisma/schema.prisma has diverged from prisma/schema.prisma.\n" +
      "               Run:  cp prisma/schema.prisma api/prisma/schema.prisma   (from the repo root)",
  );
  process.exit(1);
}
console.log("[check:schema] api/prisma/schema.prisma matches prisma/schema.prisma.");
