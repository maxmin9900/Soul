import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { requireSession } from "@/server/auth";
import { can } from "@/lib/permissions";
import { getSettings } from "@/server/queries/settings";
import { SettingsWorkspace } from "@/components/settings/settings-workspace";

export default async function SettingsPage() {
  const user = await requireSession();
  if (!can(user.role, "ws.settings")) redirect("/");
  const canManage = can(user.role, "set.manage");
  const board = canManage ? await getSettings() : {
    documents: [], announcements: [], connectors: [], messages: [], statuses: [],
    approvalRoles: [], departments: [], employeeCount: 0,
  };
  const jar = await cookies();
  const theme = jar.get("soul_theme")?.value === "light" ? "light" : "dark";
  return <SettingsWorkspace board={board} theme={theme} canManage={canManage} />;
}
