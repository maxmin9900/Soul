import "server-only";
import { db } from "../db";
import { can, type SessionUser, type WorkspaceId } from "@/lib/permissions";

const routes: Record<string, WorkspaceId> = { me:"ess", hr:"hr", org:"org", talent:"talent", reports:"reports", settings:"settings" };

function destination(link: string | null, user: SessionUser) {
  if(link && /^\/resumes\/discover[?]job=[a-zA-Z0-9_-]+&pool=active$/.test(link) && can(user.role,"ta.request.viewAll")) return link;
  if(link && /^\/(onboarding|accounts)\?person=[a-zA-Z0-9_-]+$/.test(link) && can(user.role,"hr.onboarding.manage")) return link;
  if(link && /^\/skills\?person=[a-zA-Z0-9_-]+&tab=(profile|career|plans)$/.test(link)) return link;
  if(link && /^\/(growth|skills)\?person=[a-zA-Z0-9_-]+$/.test(link)) return link;
  const match = link?.match(/^\/(me|hr|org|talent|reports|settings)(?:[?#][\w=&%#.-]*)?$/);
  if (link && /^\/me\?announcement=[\w-]+$/.test(link)) return link + "#announcement-" + link.split("=")[1];
  return match && can(user.role, `ws.${routes[match[1]]}`) ? link : null;
}

export async function notificationFeed(user: SessionUser, limit = 20) {
  const where = { userId: user.userId };
  const [unread, rows, versions] = await db.$transaction([
    db.notification.count({ where: { ...where, read: false } }),
    db.notification.findMany({ where, orderBy: [{ read: "asc" }, { createdAt: "desc" }, { id: "desc" }], take: limit + 1 }),
    db.$queryRaw<{revision:string}[]>`
      SELECT encode(sha256(convert_to(coalesce(string_agg(stamp::text, ',' ORDER BY slot), ''), 'UTF8')), 'hex') AS revision
      FROM soul_sync.clock`,
  ]);
  return { revision: versions[0].revision, unread, more: rows.length > limit, items: rows.slice(0, limit).map(({ id, title, titleEn, body, bodyEn, createdAt, link, read }) => ({
    id, title, titleEn, body, bodyEn, read, link: destination(link, user), createdAt: createdAt.toISOString().slice(0, 10),
  })) };
}
