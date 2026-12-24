import Link from "next/link";
import {redirect} from "next/navigation";
import {requireSession} from "@/server/auth";
import {db} from "@/server/db";
import {can} from "@/lib/permissions";
import {getLocale} from "@/i18n/server";
import {nextStep} from "@/lib/handoff";
import {createOnboardingRecord} from "@/server/actions/hr";
import Invite from "./invite";

async function provision(data:FormData){
  "use server";
  const user=await requireSession();
  if(!can(user.role,"hr.onboarding.manage")) redirect("/");
  const employeeId=String(data.get("employee")??"");
  const link=await db.onboardingLink.findFirst({where:{employeeId,candidateId:{not:null}},select:{id:true}});
  if(!link) redirect("/onboarding");
  await createOnboardingRecord(employeeId);
  redirect("/onboarding?person="+encodeURIComponent(employeeId));
}

type Params={person?:string,candidate?:string,q?:string,view?:string};
export default async function Onboarding({searchParams}:{searchParams:Promise<Params>}){
  const u=await requireSession();
  if(!can(u.role,"hr.onboarding.manage")) redirect("/");
  const fa=await getLocale()==="fa";
  const t=(a:string,b:string)=>fa?a:b;
  const params=await searchParams;
  const str=(s?:string)=>typeof s==="string"?s.trim().slice(0,120):"";
  const person=str(params.person),candidate=str(params.candidate),q=str(params.q);
  const employees=await db.employee.findMany({
    where:{status:{in:["PENDING","ACTIVE"]},id:person||undefined,
      onboardingLinks:{some:{candidateId:candidate||{not:null}}},
      ...(q?{OR:[{name:{contains:q,mode:"insensitive"}},{nameEn:{contains:q,mode:"insensitive"}}]}:{})},
    select:{id:true,name:true,nameEn:true,status:true,startDate:true,
      position:{select:{title:true,titleEn:true}},user:{select:{isActive:true}},
      firstReview:{select:{stage:true}},
      onboardingLinks:{where:{candidateId:candidate||{not:null}},orderBy:{createdAt:"desc"},take:1,
        select:{status:true,token:!!(person||candidate)}},
      onboardingRecord:{select:{id:true,status:true,items:{select:{checked:true}}}}},
    orderBy:[{startDate:"desc"},{id:"asc"}]});
  const rows=employees.map(e=>{
    const record=e.onboardingRecord;
    const state={profile:e.status==="ACTIVE" && e.onboardingLinks[0]?.status==="COMPLETED",
      account:e.user?.isActive??null,checklist:record?.status==="COMPLETED",goal:!!e.firstReview};
    return {e,record,state,next:nextStep(state)};
  });
  const labels={profile:t("تکمیل پرونده","Profile"),account:t("حساب کاربری","Account"),
    checklist:t("تحویل و دسترسی‌ها","Handover"),goal:t("اولین هدف","First goal"),done:t("ورود تکمیل شد","Onboarded")};
  const shown=rows.filter(r=>params.view==="done"?r.next==="done":params.view==="open"?r.next!=="done":true);
  const open=rows.filter(r=>r.next!=="done").length;
  return <main className="overflow-auto p-4 sm:p-7">
    <div className="mx-auto max-w-5xl flex flex-col gap-5">
      <header className="flex flex-wrap gap-3 justify-between items-center">
        <h1 className="font-bold text-xl">{t("ورود نیروی جدید","New hires")}</h1>
        <Link href="/onboarding" className="underline">{t("همه استخدام‌ها","All hires")}</Link>
      </header>
      <form className="flex flex-wrap gap-2">
        <input name="q" defaultValue={q} aria-label={t("نام","Name")} placeholder={t("جست‌وجوی نام","Find by name")} className="min-w-0 flex-1 border rounded-xl p-3 bg-transparent"/>
        <select name="view" aria-label={t("وضعیت","Status")} defaultValue={str(params.view)} className="border rounded-xl p-2 bg-[var(--soul-card)]">
          <option value="">{t("همه","All")}</option><option value="open">{t("در جریان","In progress")}</option><option value="done">{labels.done}</option>
        </select>
        <button className="rounded-xl bg-[var(--soul-primary)] text-white px-5 py-2">{t("نمایش","Apply")}</button>
      </form>
      <p className="text-sm">{t("در جریان","In progress")} {open} · {labels.done} {rows.length-open}</p>
      {!shown.length && <p>{t("استخدامی با این مشخصات پیدا نشد.","No matching hires.")}</p>}
      {shown.map(({e,state,next,record})=>{
        const paths={profile:"/hr?employee="+e.id,account:"/accounts?person="+e.id,
          checklist:record?"/hr?onboarding="+record.id+"#on-"+record.id:"",goal:"/growth?person="+e.id};
        const keys=["profile","account","checklist","goal"] as const;
        return <article key={e.id} className="soul-card p-4 sm:p-5 grid gap-4">
          <div className="flex justify-between gap-2 flex-wrap">
            <div><h2 className="font-bold">{fa?e.name:e.nameEn||e.name}</h2>
            <p className="text-sm">{fa?e.position?.title:e.position?.titleEn} · {e.startDate?.toLocaleDateString(fa?"fa-IR":"en-GB",{timeZone:"Asia/Tehran"})}</p></div>
            <strong className="text-sm">{next==="done"?labels.done:t("گام بعدی","Next")+" · "+labels[next]}</strong>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-sm">
            {keys.map(k=>{
              const text=<>{state[k]?"✓ ":next===k?"◉ ":"○ "}{labels[k]}
                {k==="checklist" && record && <bdi> {record.items.filter(i=>i.checked).length}/{record.items.length}</bdi>}</>;
              const css="rounded-xl border p-3 "+(state[k]?"text-emerald-600":next===k?"border-[var(--soul-primary)]":"");
              return paths[k] && (state.profile || k==="profile" || k==="checklist") ?
                <Link className={css} key={k} href={paths[k]}>{text}</Link>:<span className={css} key={k}>{text}</span>;
            })}
          </div>
          {!state.profile && (e.onboardingLinks[0].token ?
            <Invite token={e.onboardingLinks[0].token} fa={fa}/>:
            <Link prefetch={false} href={"/onboarding?person="+e.id} className="underline">{t("دریافت لینک اختصاصی کارمند","Get private employee link")}</Link>)}
          {state.account===false && <p>{t("حساب تعلیق شده است.","Account suspended.")}</p>}
          {!record && <form action={provision}><input type="hidden" name="employee" value={e.id}/>
            <button className="underline">{t("ساخت چک‌لیست ورود","Create onboarding checklist")}</button></form>}
        </article>;
      })}
    </div>
  </main>;
}
