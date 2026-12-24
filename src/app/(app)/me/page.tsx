import { redirect } from "next/navigation";
import { requireSession } from "@/server/auth";
import { can } from "@/lib/permissions";
import { getEssBoard } from "@/server/queries/ess";
import { EssWorkspace } from "@/components/ess/ess-workspace";
import { EmptyState } from "@/components/ui/kit";
import { getT } from "@/i18n/server";

export default async function MePage() {
  const user = await requireSession();
  if (!can(user.role, "ws.ess")) redirect("/");

  const { t } = await getT();

  // Self-service shows a person their own record, so an account with no
  // employee behind it has nothing to show. Say which account, and what
  // would fix it, rather than leaving a blank panel.
  if (!user.employeeId) {
    return <EmptyState title={t("ess.noEmployeeRecord")} hint={`${user.email} — ${t("ess.noEmployeeRecordHint")}`} />;
  }

  const board = await getEssBoard(user.employeeId);
  if (!board) return <EmptyState title={t("ess.noEmployeeRecord")} hint={user.email} />;
  return <EssWorkspace board={board} />;
}
