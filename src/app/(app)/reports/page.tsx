import {managers} from "@/lib/people";
import { redirect } from "next/navigation";
import { requireSession } from "@/server/auth";
import { can, departmentScope } from "@/lib/permissions";
import { getReports } from "@/server/queries/reports";
import { getMaturity } from "@/server/queries/maturity";
import { ReportsWorkspace } from "@/components/reports/reports-workspace";

export default async function ReportsPage({ searchParams }: { searchParams: Promise<{ dept?: string; range?: string }> }) {
  const user = await requireSession();
  if (!can(user.role, "ws.reports")) redirect("/");
  const { dept, range } = await searchParams;
  const filters = { departmentId: dept, range: range as "ALL" | "30" | "90" | "YEAR" | undefined };
  const [data, maturity] = await Promise.all([getReports(user, filters), getMaturity(user, filters)]);
  return (
    <ReportsWorkspace analytics={managers(user.role)}
      data={data}
      maturity={maturity}
      scoped={departmentScope(user) !== null}
      filters={{ departmentId: dept, range }}
    />
  );
}
