import { redirect } from "next/navigation";
import { requireSession } from "@/server/auth";
import { admin } from "@/server/cv-bank";
import Bank from "./bank";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ job?: string }>;
}) {
  if (!admin(await requireSession())) redirect("/");
  return <Bank job={(await searchParams).job || ""} />;
}
