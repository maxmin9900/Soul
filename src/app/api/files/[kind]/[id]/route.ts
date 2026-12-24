import { getSession } from "@/server/auth";
import { downloadFor, types } from "@/server/files";

export async function GET(_request: Request, { params }: { params: Promise<{ kind: string; id: string }> }) {
  const user = await getSession();
  if (!user) return new Response(null, { status: 401 });
  const { kind, id } = await params;
  const file = await downloadFor(user, kind, id);
  if (!file?.fileBytes || !file.fileName) return new Response("File unavailable", { status: 404 });
  const ext = file.fileName.split(".").pop()?.toLowerCase() ?? "";
  return new Response(new Uint8Array(file.fileBytes), { headers: {
    "Content-Type": types[ext] || "application/octet-stream",
    "Content-Disposition": "attachment; filename*=UTF-8''" + encodeURIComponent(file.fileName).replace(/['()*]/g, c => "%" + c.charCodeAt(0).toString(16)),
    "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff",
  } });
}
