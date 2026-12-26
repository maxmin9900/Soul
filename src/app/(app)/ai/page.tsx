import {workspaces,workspace} from "@/lib/workspace-ai";
import Link from "next/link";
import {getLocale} from "@/i18n/server";
import {requireSession} from "@/server/auth";
import {db} from "@/server/db";
import {defaultModel,dayStart} from "@/server/ai/meter";
import {defaults} from "@/lib/ai-core";
import {report} from "@/server/ai/reports";
import Settings from "./settings";
import "../skills/skills.css";

export default async function Center(){
  const u=await requireSession(),fa=await getLocale()==="fa";
  const t=(a:string,b:string)=>fa?a:b;
  const admin=u.role==="CEO"||u.role==="HR_MANAGER";
  const group=admin||u.role==="DEPARTMENT_MANAGER";
  const where={createdAt:{gte:dayStart()},...(admin?{}:{actorId:u.userId})};
  const cloud={...where,status:{not:"LOCAL"}};
  const [policy,totals,local,history,unpriced]=await Promise.all([
    db.aiPolicy.findUnique({where:{id:1}}),
    db.aiRun.aggregate({where:cloud,_sum:{inputTokens:true,outputTokens:true,reserved:true,estimatedCost:true},_count:true}),
    db.aiRun.count({where:{...where,status:"LOCAL"}}),
    db.aiRun.findMany({where,orderBy:{createdAt:"desc"},take:25}),
    db.aiRun.count({where:{...cloud,estimatedCost:null}})
  ]);
  const counts=await db.aiRun.groupBy({by:["feature","status"],where:{...where,feature:{startsWith:"workspace:"}},_count:true});
  const config=policy??defaults;
  const configured=!!process.env.AVALAI_API_KEY&&config.enabled;
  const topics=group?["how many employees","team skill gaps","learning plans",admin?"onboarding count":"hiring request count"]:
    ["my skill gaps","my learning plans","my review",...(u.role==="FINANCE_MANAGER"?["hiring request count"]:[])];
  const results=await Promise.all(topics.map(q=>report(u,q,!fa)));
  const labels:Record<string,string>={analytics:t("تحلیل منابع انسانی","People analytics"),jd:t("شرح شغل","Job description"),resume:t("رزومه","Résumé"),coaching:t("آموزش","Coaching"),
    report:t("گزارش","Report"),guide:t("راهنما","Guide"),documents:t("اسناد","Documents"),growth:t("رشد","Growth"),vision:t("مدارک","Vision")};
  const available=workspaces.filter(([path])=>workspace(path,u.role));
  for(const [path,label,english] of available) labels["workspace:"+path]=t(label,english);
  const role={CEO:t("مدیرعامل","CEO"),HR_MANAGER:t("منابع انسانی","HR"),DEPARTMENT_MANAGER:t("مدیر واحد","Department manager"),
    EMPLOYEE:t("کارمند","Employee"),FINANCE_MANAGER:t("مدیر مالی","Finance manager")}[u.role];
  return <div className="sk-root soul-scroll"><div className="sk-wrap">
    <header className="sk-line"><div><h1>{t("مرکز هوش مصنوعی","AI center")}</h1>
      <p>{role} · {configured?t("مدل ابری تنظیم شده","Cloud configured"):t("حالت محلی","Local mode")}</p></div>
      <Link href="/skills?tab=plans">{t("ساخت برنامه آموزشی","Build a learning plan")}</Link></header>
    <p>{t("در دستیار بالای صفحه درباره این گزارش‌ها سؤال کنید. اعداد از داده‌های قابل دسترسی شما محاسبه می‌شوند.","Ask about these reports in the top-bar assistant. Numbers come from records accessible to you.")}</p>
    <section className="sk-grid">{results.map((r,i)=>r&&<article key={i}>
      <p className="whitespace-pre-line">{r.answer}</p>
      {r.sources.map(s=><Link href={s.href} key={s.href}>{s.title} ↗</Link>)}</article>)}</section>
    <h2>{admin?t("مصرف سازمان","Organization usage"):t("مصرف شما","Your usage")} · {t("امروز","Today")} UTC</h2>
    <section className="sk-grid">
      <article><strong>{t("درخواست ابری","Cloud calls")} {totals._count}{admin?" / "+config.dailyCalls:""}</strong>
        <p>{t("پردازش محلی وب","Local web runs")} {local}</p>
        <p>{t("توکن ورودی و خروجی گزارش‌شده","Reported input and output tokens")} <bdi>{totals._sum.inputTokens??0} + {totals._sum.outputTokens??0}</bdi></p>
        {admin&&<p>{t("مصرف و رزرو","Used and reserved")} <bdi>{totals._sum.reserved??0} / {config.dailyTokens}</bdi></p>}</article>
      <article><strong>{t("هزینه تخمینی بخش قیمت‌گذاری‌شده","Estimated cost of priced runs")}</strong>
        <p dir="ltr">{totals._sum.estimatedCost===null?"—":totals._sum.estimatedCost.toFixed(6)+" USD"}</p>
        <p>{t("درخواست‌های بدون هزینه مشخص","Unpriced requests")} {unpriced}</p>
        <small>{t("اگر مصرف از سرویس نرسد، رزرو تخمینی تا پایان روز باقی می‌ماند.","If the provider omits usage, the estimate remains reserved until midnight UTC.")}</small></article>
    </section>
    <details>
      <summary className="cursor-pointer font-bold py-3">{t("راهنمای هوشمند هر بخش · امروز","Workspace assistant · today")}</summary>
      <p>{t("در هر صفحه، دستیار بالای صفحه را باز کنید و پیشنهاد همان بخش را بزنید. اعداد از سامانه خوانده می‌شوند و فقط موضوع کلی به مدل ارسال می‌شود.","Open the assistant on each page and choose its suggested task. Counts stay local. Only the workflow topic is sent to the model.")}</p>
      <section className="sk-grid">{available.map(([path])=>{
        const key="workspace:"+path;
        const count=(status:string)=>counts.find(c=>c.feature===key&&c.status===status)?._count??0;
        return <article key={path}><Link href={path}>{labels[key]} ↗</Link>
          <p>{t("پاسخ سرویس","Service responses")} {count("OK")} · {t("خطا","Errors")} {count("ERROR")} · {t("محلی","Local")} {count("LOCAL")}</p>
        </article>;
      })}</section>
    </details>
    {admin&&<Settings config={config} fa={fa} model={defaultModel()} configured={!!process.env.AVALAI_API_KEY}/>}
    <article><h2>{t("آخرین پردازش‌های وب","Recent web runs")}</h2>
      <small>{t("فقط فراداده ثبت می‌شود. زمان‌ها بر حسب UTC است.","Only metadata is logged. Times are UTC.")}</small>
      {!history.length&&<p>{t("امروز پردازشی ثبت نشده است.","No runs today.")}</p>}
      {history.map(h=><div className="sk-line" key={h.id}>
        <span>{h.createdAt.toISOString().slice(11,19)} · {labels[h.feature]??h.feature}</span>
        <bdi>{h.model} · {h.status}</bdi><span>{h.inputTokens===null?"—":h.inputTokens+(h.outputTokens??0)}</span>
      </div>)}</article>
  </div></div>;
}
