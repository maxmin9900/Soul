import {managers} from "@/lib/people";
import { UserRound as ProfileIcon } from "lucide-react";
import Link from "next/link";
import { ArrowRight, Bell, BriefcaseBusiness, CheckCheck, ChevronRight, ClipboardList, CreditCard, FileText, Inbox, Megaphone, Network, UsersRound, ChartColumn, UserRound, Settings } from "lucide-react";
import { getSession } from "@/server/auth";
import { can } from "@/lib/permissions";
import { getEssBoard } from "@/server/queries/ess";
import { notificationFeed } from "@/server/queries/notifications";
import { getLocale } from "@/i18n/server";
import { translator, pick, faNum, type TKey } from "@/i18n/locale";
import { Ribbon } from "@/components/experience/brand";
import { Showcase } from "@/components/experience/showcase";

export default async function HomePage() {
  const [user,locale] = await Promise.all([getSession(),getLocale()]);
  if (!user) return <Showcase locale={locale}/>;
  const t=translator(locale);
  const p=(fa:string,en:string|null)=>pick(locale,fa,en);
  const [board,feed]=await Promise.all([
    user.employeeId && can(user.role,"ws.ess") ? getEssBoard(user.employeeId) : null,
    notificationFeed(user,5)
  ]);
  const tasks=board?.tasks.filter(item=>item.status==="OPEN") ?? [];
  const name=p(user.name,user.nameEn);
  const news=board?.announcements.slice(0,4) ?? [];
  const shortcuts=[
    ...(managers(user.role)?[{href:"/analytics",text:p("تحلیل منابع انسانی","People analytics"),icon:ChartColumn}]:[]),
    {href:"/growth",text:p("عملکرد و رشد","Performance and growth"),icon:ChartColumn},
    {href:"/skills",text:p("مهارت‌ها و مسیر شغلی","Skills and career"),icon:Network},
    {href:"/me?tab=reports",text:p("گزارش کار","Work reports"),icon:FileText},
    {href:"/me?tab=payments",text:p("تاریخچه دریافتی","Payment history"),icon:CreditCard},
    ...(can(user.role,"ws.org")?[{href:"/org",text:p("چارت سازمانی","Org chart"),icon:Network}]:[]),
    ...(can(user.role,"ws.talent")?[{href:"/talent",text:t("ws.talent"),icon:BriefcaseBusiness}]:[]),
    ...(can(user.role,"ws.hr")?[{href:"/hr?tab=employees",text:p("پرونده کارکنان","Employee records"),icon:UsersRound}]:[]),
    ...(can(user.role,"ws.reports")?[{href:"/reports",text:t("ws.reports"),icon:ChartColumn}]:[]),
    {href:"/settings",text:t("ws.settings"),icon:Settings}
  ];
  return <div className="soul-scroll desk">
    <section className="welcome-strip">
      <Ribbon/>
      <h1>{p("سلام ","Hi ")}{name}{locale==="en"?",":""}<br/>{p("خوش اومدی","glad you’re here")} <span>👋</span></h1>
    </section>
    <div className="desk-grid">
      <div className="desk-stack">
        <section className="soul-card">
          <h2>{p("کارهای من","Recently assigned")}<Link href="/me?tab=inbox">{p("صندوق ورودی","Inbox")}<ArrowRight size={15}/></Link></h2>
          {tasks.slice(0,5).map(a=><Link className="desk-row" key={a.id} href={a.id.startsWith("profile-")?"/me?tab=profile":a.href.startsWith("#")?"/me?tab=inbox"+a.href:a.href}>
            <ClipboardList/>{p(a.title,a.titleEn)}<small>{p(a.source,a.sourceEn)}</small><ChevronRight/>
          </Link>)}
          {!tasks.length && <div className="desk-row"><CheckCheck/>{p("کار بازی ندارید.","You’re all caught up.")}</div>}
          <Link className="desk-row" href="/me?tab=inbox"><Inbox/>{p("اطلاعیه‌های خوانده‌نشده","Unread announcements")}<small>{faNum(board?.announcements.filter(a=>!a.read).length ?? 0,locale)}</small><ChevronRight/></Link>
        </section>
        <section className="soul-card">
          <h2>{p("تابلوی اعلانات","Company feed")}{can(user.role,"set.manage") && <Link href="/settings?tab=documents#announcements">{p("مدیریت اطلاعیه‌ها","Manage announcements")}<ArrowRight size={15}/></Link>}</h2>
          {news.map(a=><Link className="desk-story" href={"/me?announcement="+a.id+"#announcement-"+a.id} key={a.id}>
            <i><Megaphone size={19}/></i><div><strong>{p(a.title,a.titleEn)}</strong>
              <small>{a.authorName} · {new Date(a.createdAt).toLocaleDateString(locale==="fa"?"fa-IR":"en-US",{dateStyle:"medium"})}</small>
              <p>{p(a.body,a.bodyEn)}</p></div><ChevronRight size={17}/>
          </Link>)}
          {!news.length && <p className="desk-row">{p("هنوز اطلاعیه‌ای برای شما منتشر نشده.","No announcements yet.")}</p>}
        </section>
      </div>
      <div className="desk-stack">
        <section className="soul-card my-card">
          <div className="profile-summary"><span><ProfileIcon aria-hidden size={25}/></span>
            <div><h3>{name}</h3><p>{t(("role."+user.role) as TKey)}</p></div></div>
          <Link className="soul-btn soul-btn-primary" href="/me?tab=profile"><UserRound size={16}/>{p("پروفایل من","My profile")}</Link>
        </section>
        <section className="soul-card"><h2>{p("دسترسی سریع","Quick links")}</h2>
          {shortcuts.map(({href,text,icon:Icon})=><Link className="desk-row" key={href} href={href}><Icon/>{text}<ChevronRight/></Link>)}
        </section>
        {feed.items.length>0&&<section className="soul-card"><h2>{t("notifications")}</h2>{feed.items.map(n=>{
          const content=<><Bell/>{p(n.title,n.titleEn)}{!n.read&&<b className="text-primary">●</b>}</>;
          return n.link?<Link className="desk-row" href={n.link} key={n.id}>{content}</Link>:<div className="desk-row" key={n.id}>{content}</div>;
        })}</section>}
      </div>
    </div>
  </div>;
}
