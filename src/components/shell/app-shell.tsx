"use client";

import {managers} from "@/lib/people";
import { ChartNoAxesCombined, Grid3X3, Sparkles as CoreIcon, GraduationCap, ClipboardCheck, Sprout, X, House, Globe2, UserRound, Settings, ChevronRight } from "lucide-react";
import { SoulMark } from "@/components/experience/brand";
import { setLocale } from "@/server/actions/prefs";
import { markNotificationsRead } from "@/server/actions/notifications";
import type { notificationFeed } from "@/server/queries/notifications";
import Link from "next/link";
import { usePathname, useSearchParams, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useLocale } from "@/i18n/client";
import type { SessionUser, WorkspaceId } from "@/lib/permissions";
import { signOut } from "@/server/actions/auth";
import {
  BellIcon, EssIcon, HrIcon, LogoutIcon,
  OrgIcon, ReportsIcon, SettingsIcon, TalentIcon,
} from "./icons";
import { GlobalSearch } from "./global-search";
import { Assistant } from "./assistant";
import type { TKey } from "@/i18n/locale";

const ROUTES: Record<WorkspaceId, { href: string; icon: typeof OrgIcon; key: TKey }> = {
  org: { href: "/org", icon: OrgIcon, key: "ws.org" },
  talent: { href: "/talent", icon: TalentIcon, key: "ws.talent" },
  hr: { href: "/hr", icon: HrIcon, key: "ws.hr" },
  ess: { href: "/me", icon: EssIcon, key: "ws.ess" },
  reports: { href: "/reports", icon: ReportsIcon, key: "ws.reports" },
  settings: { href: "/settings", icon: SettingsIcon, key: "ws.settings" },
};

export function AppShell({
  user,
  workspaces,
  initialFeed,
  children,
}: {
  user: SessionUser;
  workspaces: WorkspaceId[];
  initialFeed: Awaited<ReturnType<typeof notificationFeed>>;
  children: ReactNode;
}) {
  const { t, pick, num, locale } = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  const params = useSearchParams();
  const [notifOpen, setNotifOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const [drawer, setDrawer] = useState(false);
  const refreshed = useRef(initialFeed.revision);
  const [feed, setFeed] = useState(initialFeed);
  const [limit, setLimit] = useState(20);
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") { setDrawer(false); setNotifOpen(false); setMenuOpen(false); }
    };
    document.addEventListener("keydown", escape);
    return () => document.removeEventListener("keydown", escape);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    let inFlight = false;
    async function refresh() {
      if (document.hidden || busy || inFlight) return;
      inFlight = true;
      try {
        const res = await fetch("/api/notifications?limit=" + limit, { cache: "no-store", signal: controller.signal });
        if (res.status === 401) { router.replace("/login"); return; }
        if (!res.ok) throw new Error();
        const data = await res.json();
        if (!controller.signal.aborted) {
          setFeed(data);
          setError(false);
          if (data.revision !== refreshed.current) {
            refreshed.current = data.revision;
            if (data.revision !== initialFeed.revision) router.refresh();
          }
        }
      } catch { if (!controller.signal.aborted) setError(true); }
      finally { inFlight = false; }
    }
    void refresh();
    const timer = setInterval(refresh, 8000);
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      controller.abort();
      clearInterval(timer);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [limit, notifOpen, busy, pathname, initialFeed, router]);

  async function read(id?: string, link?: string | null) {
    setBusy(true);
    try {
      await markNotificationsRead(id);
      if (link) window.location.assign(link);
    } catch { setError(true); }
    finally { setBusy(false); }
  }

  const roleKey = `role.${user.role}` as TKey;

  const home = pick("خانه","Home");
  const destinations = [
    {href:"/",label:home,icon:House},
    ...(workspaces.includes("hr")?[{href:"/onboarding",label:pick("ورود نیروی جدید","New hires"),icon:ClipboardCheck}]:[]),
    {href:"/accounts",label:pick("حساب و امنیت","Account security"),icon:Settings},
    {href:"/growth",label:pick("عملکرد و رشد","Performance and growth"),icon:Sprout},
    ...(managers(user.role)?[{href:"/analytics",label:pick("تحلیل منابع انسانی","People analytics"),icon:ChartNoAxesCombined}]:[]),
    {href:"/ai",label:pick("مرکز هوش مصنوعی","AI center"),icon:CoreIcon},
    {href:"/skills",label:pick("مهارت‌ها و مسیر شغلی","Skills and career"),icon:GraduationCap},
    ...workspaces.map(id=>({...ROUTES[id], label:t(ROUTES[id].key)})),
  ];
  const name = pick(user.name,user.nameEn);
  const closeAll=()=>{setDrawer(false);setMenuOpen(false);setNotifOpen(false);};
  return (
    <div className="work-shell">
      <header className="work-top">
        <div className="work-brand">
          <button type="button" className="launcher" aria-label={t("workspaces")} aria-expanded={drawer} aria-controls="workspace-menu"
            onClick={()=>{closeAll();setDrawer(!drawer);}}><Grid3X3 size={21}/></button>
          <Link href="/" aria-label={home} onClick={closeAll}><SoulMark/></Link>
        </div>
        <div className="work-search"><GlobalSearch revision={feed.revision}/></div>
        <div className="work-actions">
          <div className="relative bell-holder">
            <button
              type="button"
              onClick={() => setNotifOpen((v) => !v)}
              aria-label={t("notifications")} aria-expanded={notifOpen}
              className="relative flex items-center justify-center w-10 h-10 rounded-lg transition-colors hover:bg-white/5"
              style={{ color: "white" }}
            >
              <BellIcon />
              {feed.unread > 0 && <span aria-live="polite" className="absolute top-0 end-0 px-1 min-w-4 rounded-full text-white bg-primary text-[10px]">{num(feed.unread)}</span>}
            </button>
            {notifOpen && <>
              <button type="button" className="fixed inset-0 z-40 cursor-default" aria-label={t("close")} onClick={() => setNotifOpen(false)} />
              <section className="bell-panel absolute top-11 end-0 z-50 rounded-xl overflow-hidden w-[min(23rem,calc(100vw-1rem))]"
                style={{ background:"var(--soul-card)", border:"1px solid var(--soul-border)", boxShadow:"var(--soul-shadow)" }}>
                <div className="flex items-center justify-between gap-2 px-3 py-2 text-xs">
                  <strong>{t("notifications")}</strong>
                  {feed.unread > 0 && <button disabled={busy} className="py-2 text-primary" onClick={() => read()}>{pick("خواندن همه","Mark all read")}</button>}
                  <button className="p-2" aria-label={t("close")} onClick={() => setNotifOpen(false)}><X size={16}/></button>
                </div>
                <div className="max-h-[min(60dvh,28rem)] soul-scroll">
                  {error && <p role="alert" className="p-3 text-xs">{pick("به‌روزرسانی انجام نشد","Could not refresh")}</p>}
                  {!feed.items.length && <p className="p-4 text-xs text-center">{t("noNotifications")}</p>}
                  {feed.items.map(n => {
                    const content = <>
                      <span className="block font-medium">{!n.read && <span className="text-primary">● </span>}{pick(n.title,n.titleEn)}</span>
                      {(n.body || n.bodyEn) && <span className="block mt-1 text-fg-2">{pick(n.body,n.bodyEn)}</span>}
                      <time className="block mt-1 text-fg-3">{n.createdAt}</time>
                    </>;
                    const cls = "block w-full text-start px-4 py-3 border-t border-line text-xs hover:bg-primary/10 " + (n.read ? "opacity-75" : "bg-primary/5");
                    return n.link ? <a key={n.id} href={n.link} className={cls} onClick={e => {
                      if (n.read || e.ctrlKey || e.metaKey || e.shiftKey) return;
                      e.preventDefault();
                      if (!busy) void read(n.id, n.link);
                    }}>{content}</a> : <button key={n.id} className={cls} disabled={busy || n.read} onClick={() => read(n.id)}>{content}</button>;
                  })}
                  {feed.more && limit < 500 && <button className="p-3 text-xs w-full" onClick={() => setLimit(limit + 20)}>{pick("نمایش بیشتر","Load more")}</button>}
                </div>
              </section>
            </>}
          </div>
          <Assistant key={JSON.stringify([user.userId,user.role,user.departmentId,user.employeeId])} role={user.role} userId={user.userId} />
          <div className="relative">
            <button type="button" aria-label={name} aria-expanded={menuOpen} className="account-toggle" onClick={()=>{closeAll();setMenuOpen(!menuOpen);}}><UserRound aria-hidden size={19}/></button>
            {menuOpen && <>
              <button type="button" aria-label={t("close")} className="fixed inset-0 z-40 cursor-default" onClick={closeAll}/>
              <div className="account-panel">
                <strong>{name}</strong><small>{t(roleKey)}</small>
                <Link href="/me?tab=profile" onClick={closeAll}><UserRound/>{pick("پروفایل من","My profile")}</Link>
                <Link href="/settings" onClick={closeAll}><Settings/>{t("ws.settings")}</Link>
                <button onClick={()=>{closeAll();void setLocale(locale==="fa"?"en":"fa");}}><Globe2/>{pick("English","فارسی")}</button>
                <form action={signOut}><button type="submit"><LogoutIcon/>{t("signOut")}</button></form>
              </div></>}
          </div>
        </div>
      </header>
      <div className="flex flex-1 min-h-0 min-w-0">
        <nav className="work-rail" aria-label={t("workspaces")}>
          {destinations.map(({href,label,icon:Icon})=><Link key={href} href={href} aria-label={label} aria-current={pathname===href?"page":undefined} onClick={closeAll}><Icon/><span>{label}</span></Link>)}
        </nav>
        {drawer && <>
          <button type="button" className="fixed inset-0 z-[60] bg-black/35" aria-label={t("close")} onClick={closeAll}/>
          <nav id="workspace-menu" className="work-drawer" aria-label={t("workspaces")}>
            <div className="flex items-center justify-between p-3"><strong>{t("workspaces")}</strong><button className="p-2" onClick={closeAll} aria-label={t("close")}><X size={19}/></button></div>
            {destinations.map(({href,label,icon:Icon})=><Link key={href} href={href} onClick={closeAll} aria-current={pathname===href?"page":undefined}><Icon/>{label}<ChevronRight className="ms-auto rtl:rotate-180"/></Link>)}
          </nav>
        </>}
        <main key={pathname+(pathname==="/skills"?params.get("person"):params.toString())} className="work-body flex-1 min-h-0 flex flex-col overflow-hidden">{children}</main>
      </div>
    </div>
  );
}
