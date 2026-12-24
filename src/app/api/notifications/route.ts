import { getSession } from "@/server/auth";
import { notificationFeed } from "@/server/queries/notifications";

export async function GET(request: Request) {
  const user = await getSession();
  if (!user) return new Response(null, { status: 401 });
  const n = Number(new URL(request.url).searchParams.get("limit"));
  const limit = Number.isSafeInteger(n) && n > 0 ? Math.min(n, 500) : 20;
  return Response.json(await notificationFeed(user, limit), { headers: { "Cache-Control": "private, no-store" } });
}
