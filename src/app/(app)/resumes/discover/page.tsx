import { redirect } from "next/navigation";
import { requireSession } from "@/server/auth";
import { admin } from "@/server/cv-bank";
import { openings } from "@/server/discovery";
import { db } from "@/server/db";
import Discover from "./workspace";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ job?: string; pool?: string }>;
}) {
  if (!admin(await requireSession())) redirect("/");
  const p = await searchParams;
  const [jobs, skills] = await Promise.all([
    openings(),
    db.competency.findMany({ select: { label: true }, take: 200 }),
  ]);
  return (
    <Discover
      initialJobs={jobs}
      initialJob={p.job || ""}
      pool={p.pool === "active"}
      catalog={skills.map((x) => x.label)}
    />
  );
}
