import { redirect } from "next/navigation";
import { requireSession } from "@/server/auth";
import { can } from "@/lib/permissions";
import { getRequestablePositions, getTalentBoard } from "@/server/queries/talent";
import { TalentWorkspace } from "@/components/talent/talent-workspace";

export default async function TalentPage() {
  const user = await requireSession();
  if (!can(user.role, "ws.talent")) redirect("/");
  const [board, positions] = await Promise.all([
    getTalentBoard(user),
    can(user.role, "ta.request.createManual") ? getRequestablePositions() : Promise.resolve([]),
  ]);
  return <TalentWorkspace board={board} user={user} positions={positions} />;
}
