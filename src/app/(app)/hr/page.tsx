import { redirect } from "next/navigation";
import { requireSession } from "@/server/auth";
import { can } from "@/lib/permissions";
import { getHrBoard } from "@/server/queries/hr";
import { HrWorkspace } from "@/components/hr/hr-workspace";

export default async function HrPage({
  searchParams,
}: {
  searchParams: Promise<{ period?: string; employee?: string }>;
}) {
  const user = await requireSession();
  if (!can(user.role, "ws.hr")) redirect("/");
  const { period, employee } = await searchParams;
  const board = await getHrBoard(user, period);
  // Arriving from a link elsewhere — the org chart's View Profile — opens
  // that person's record rather than dropping the reader on a list.
  return <HrWorkspace board={board} user={user} openEmployeeId={employee ?? null} />;
}
