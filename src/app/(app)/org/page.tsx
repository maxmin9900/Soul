import { redirect } from "next/navigation";
import { requireSession } from "@/server/auth";
import { can } from "@/lib/permissions";
import { getAssignableEmployees, getOrgTree } from "@/server/queries/org";
import { OrgWorkspace } from "@/components/org/org-workspace";

export default async function OrgPage() {
  const user = await requireSession();
  if (!can(user.role, "ws.org")) redirect("/");
  const [tree, assignable] = await Promise.all([
    getOrgTree(user),
    // Viewing a candidate profile before assigning is CEO/HR only (Rule-13).
    getAssignableEmployees(),
  ]);
  return (
    <OrgWorkspace
      tree={tree}
      user={user}
      assignable={assignable}
      canViewProfile={user.role === "CEO" || user.role === "HR_MANAGER"}
    />
  );
}
