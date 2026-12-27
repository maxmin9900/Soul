"use client";
import {DateField} from "@/components/ui/date-field";
import {useRouter,useSearchParams} from "next/navigation";
import Link from "next/link";
import {useState,type FormEvent} from "react";
import type {skillBoard} from "@/server/competencies";
import {categories,gap,skillKey} from "@/lib/competencies";
import {localDay} from "@/lib/growth";
import "./skills.css";
import Coach from "./coach";

type Board=Awaited<ReturnType<typeof skillBoard>>;
type Tab="profile"|"career"|"plans"|"matrix"|"framework";
export default function Workspace({board,fa,first}:{board:Board,fa:boolean,first:Tab}){
  const showDay=(value:string)=>fa?new Date(value).toLocaleDateString("fa-IR-u-ca-persian",{year:"numeric",month:"long",day:"numeric",timeZone:"UTC"}):value;
  const t=(a:string,b:string)=>fa?a:b;
  const router=useRouter();
  const {catalog,jobs,staff,canEdit,admin,detail:d}=board;
  const name=(e:Board["staff"][number])=>fa?e.name:e.nameEn||e.name;
  const jobName=(p:Board["jobs"][number])=>{
    const unit=p.team??p.department;
    return [fa?p.title:p.titleEn||p.title,fa?unit?.name:unit?.nameEn||unit?.name].filter(Boolean).join(" · ");
  };
  const person=staff.find(e=>e.id===d?.id);
  const queryTab=useSearchParams().get("tab");
  const tab:Tab=queryTab==="framework"||queryTab==="matrix"?queryTab:!d?"framework":
    queryTab==="profile"||queryTab==="career"||queryTab==="plans"?queryTab:first;
  const [position,selectJob]=useState(d?.positionId||canEdit[0]||jobs[0]?.id||"");
  const [target,aim]=useState(d?.career?.positionId||"");
  const [filter,search]=useState("");
  const [chosen,choose]=useState("");
  const [label,prefill]=useState("");
  const [edit,editSkill]=useState("");
  const [plannedLevel,setPlannedLevel]=useState<number>();
  const [fromReview,useReview]=useState(false);
  const [busy,wait]=useState(false),[message,notice]=useState("");
  const today=localDay();
  const current=jobs.find(p=>p.id===d?.positionId);
  const job=jobs.find(p=>p.id===position);
  const future=jobs.find(p=>p.id===target);
  const edited=catalog.find(s=>s.id===edit);
  const scale=fa?["بدون تجربه","آشنایی","با راهنمایی","مستقل","پیشرفته","مربی"]:["No experience","Awareness","Guided","Independent","Advanced","Mentor"];
  const tabs:Record<Tab,string>={profile:t("مهارت‌های فرد","Assessment"),career:t("مسیر شغلی","Career path"),plans:t("برنامه توسعه","Learning plans"),matrix:t("ماتریس مهارت‌ها","Skills matrix"),framework:t("شایستگی شغل","Job framework")};
  const kinds=fa?["تخصصی","رفتاری","رهبری"]:["Technical","Behavioral","Leadership"];
  const save=t("ذخیره","Save");
  const level=(n?:number|null)=>n==null?t("ارزیابی نشده","Unassessed"):n+" · "+scale[n];
  const verified=(id:string)=>d?.ratings.find(r=>r.skillId===id)?.verified;
  const req=(id:string,p=current)=>p?.requirements.find(r=>r.skillId===id)?.level;
  const destination=jobs.find(j=>j.id===d?.career?.positionId);
  const activePlans=d?.plans.filter(p=>p.status!=="DONE")??[];
  const labelOf=(id:string)=>catalog.find(s=>s.id===id)?.label;
  function move(to:Tab){
    notice("");
    const url=new URL(window.location.href);
    url.searchParams.set("tab",to);
    window.history.replaceState(null,"",url.pathname+url.search);
  }
  function plan(id:string,review=false,required?:number){setPlannedLevel(required);choose(id);useReview(review);move("plans");}
  function suggest(value:string){
    const known=catalog.find(s=>s.key===skillKey(value));
    if(known){choose(known.id);move("profile");}
    else if(admin){editSkill("");prefill(value);move("framework");}
  }
  function submit(action:string,extra:Record<string,unknown>={}){
    return async(ev:FormEvent<HTMLFormElement>)=>{
      ev.preventDefault();if(busy) return;
      const form=ev.currentTarget;
      const values:Record<string,unknown>=Object.fromEntries(new FormData(form));
      if("level" in values) values.level=Number(values.level);
      wait(true);notice("");
      try{
        const response=await fetch("/api/skills",{method:"POST",headers:{"Content-Type":"application/json","X-Soul-Skills":"1"},
          body:JSON.stringify({...values,...extra,action,id:d?.id})});
        if(response.status===401){location.replace("/login");return;}
        if(!response.ok){
          notice(response.status===409?t("رکورد تکراری است یا اطلاعات تغییر کرده است. صفحه را تازه کنید.","Duplicate or stale data. Refresh the page."):
            response.status===403?t("دسترسی مجاز نیست.","Access denied."):response.status===429?t("یک دقیقه صبر کنید.","Wait one minute."):
            t("فیلدها، سطح تأییدشده و تاریخ را بررسی کنید.","Check the fields, verified level and date."));
          return;
        }
        if(action==="catalog"){prefill("");editSkill("");form.reset();}
        if(action==="plan"){form.reset();useReview(false);choose("");}
        notice(t("تغییرات ذخیره شد.","Changes saved."));router.refresh();
      }catch{notice(t("اتصال برقرار نشد. دوباره تلاش کنید.","Connection failed. Try again."));}
      finally{wait(false);}
    };
  }
  function skillPicker(value="",change=false){
    return <label>{t("مهارت","Skill")}<select name="skillId" required defaultValue={value} onChange={change?e=>{setPlannedLevel(undefined);choose(e.target.value);}:undefined}>
      <option value="">{t("انتخاب مهارت","Choose a skill")}</option>
      {catalog.map(s=><option key={s.id} value={s.id}>{s.label}</option>)}</select></label>;
  }
  function levels(value?:number|null,min=0){
    return <label>{t("سطح","Level")}<select name="level" defaultValue={value??""} required>
      <option value="" disabled>{t("انتخاب سطح","Select level")}</option>
      {scale.map((s,i)=>i>=min?<option key={i} value={i}>{i} · {s}</option>:null)}</select></label>;
  }
  function date(value?:string|null){
    return <label>{t("مهلت","Due date")}<DateField type="date" required name="due" min={today} defaultValue={value&&value>=today?value:""}/></label>;
  }
  function compare(p:typeof current){
    if(!p?.requirements.length) return <p>{t("برای این جایگاه هنوز سطح موردنیاز ثبت نشده است.","No requirements defined for this position.")}</p>;
    const complete=p.requirements.filter(r=>gap(r.level,verified(r.skillId))===0).length;
    return <>
      <p>{t("شایستگی‌های احرازشده","Requirements met")} <bdi>{complete}/{p.requirements.length}</bdi></p>
      <progress className="w-full" value={complete} max={p.requirements.length}/>
      {p.requirements.map(r=>{
        const actual=verified(r.skillId),delta=gap(r.level,actual);
        return <div key={r.skillId} className="sk-line">
          <strong>{labelOf(r.skillId)}</strong>
          <span>{t("فعلی","Verified")} {actual??"—"} · {t("نیاز","Required")} {r.level}</span>
          <span className={delta===0?"sk-ok":""}>{delta===null?level(null):delta?t("فاصله ","Gap ")+delta:t("احراز شد","Met")}</span>
          {activePlans.some(p=>p.skillId===r.skillId)?<button onClick={()=>move("plans")}>{t("ادامه برنامه","View active plan")}</button>:delta!==0&&<button onClick={()=>plan(r.skillId,false,r.level)}>{t("برنامه یادگیری","Plan learning")}</button>}
        </div>;
      })}
    </>;
  }
  const profileSkills=catalog.filter(s=>req(s.id)||d?.ratings.some(r=>r.skillId===s.id)||d?.resume.some(v=>skillKey(v)===s.key)||s.id===chosen||d?.plans.some(p=>p.skillId===s.id));
  const focus=chosen||profileSkills[0]?.id||"";
  const rating=d?.ratings.find(r=>r.skillId===focus);
  const review=d?.reviewData;
  const columns=catalog.filter(c=>!filter||skillKey(c.label).includes(skillKey(filter)));
  return <div className="soul-scroll sk-root">
    <div className="sk-wrap">
      <header className="sk-line">
        <div><h1>{t("مهارت‌ها و مسیر شغلی","Skills & career")}</h1>
          <p>{current?jobName(current):t("توسعه فردی","Individual development")}</p></div>
        {!!staff.length&&<label>{t("کارمند","Employee")}<select value={d?.id||""} onChange={e=>router.push("/skills?person="+encodeURIComponent(e.target.value))}>
          {!person&&<option value="">—</option>}{staff.map(e=><option key={e.id} value={e.id}>{name(e)}</option>)}</select></label>}
      </header>
      <nav className="sk-nav">{(Object.keys(tabs) as Tab[]).map(k=><button key={k} aria-pressed={tab===k} disabled={busy||(!d&&k!=="matrix"&&k!=="framework")} onClick={()=>{if(k==="plans") setPlannedLevel(undefined);move(k);}}>{tabs[k]}</button>)}</nav>
      {message&&<p role="status" className="sk-status">{message}</p>}
      {!d&&<p>{t("پرونده فعال در دسترس نیست.","No accessible active employee selected.")}</p>}
      {!catalog.length&&<p>{admin?t("از بخش شایستگی شغل اولین مهارت را تعریف کنید.","Add your first skill in Job framework."):t("هنوز مهارتی تعریف نشده است.","The skill catalog is empty.")}</p>}
      {d&&tab==="profile"&&<>
        <div className="sk-grid">
          <article><h2>{t("فاصله تا نیاز شغل فعلی","Current position gaps")}</h2>{compare(current)}</article>
          <article><h2>{t("پیشنهادهای استخدام","Hiring suggestions")}</h2>
            <p>{t("موارد رزومه و شرح شغل تا تأیید مدیر امتیاز ندارند.","Résumé and job description suggestions carry no rating until verified.")}</p>
            {[d.resume,d.jd].map((items,i)=><div key={i}><strong>{i?t("شرح شغل","Job description"):t("رزومه","Résumé")}</strong>
              <div className="sk-nav">{items.length?items.map(item=><button key={item} disabled={!admin&&!catalog.some(s=>s.key===skillKey(item))} onClick={()=>suggest(item)}>{item}</button>):"—"}</div></div>)}
            <Link href={"/growth?person="+d.id}>{t("مشاهده ارزیابی عملکرد","View performance review")}</Link>
          </article>
        </div>
        <article><h2>{t("ارزیابی با شواهد","Evidence-based assessment")}</h2>
          <div className="sk-nav">{profileSkills.map(s=><button key={s.id} aria-pressed={s.id===focus} onClick={()=>choose(s.id)}>{s.label} · {verified(s.id)??"—"}</button>)}</div>
          <div key={focus}>{skillPicker(focus,true)}</div>
          {focus&&<section key={focus+"rating"} className="grid gap-3">
            <p>{catalog.find(s=>s.id===focus)?.description}</p>
            <p>{t("خودارزیابی","Self-assessment")} · {level(rating?.selfLevel)} {rating?.selfEvidence}</p>
            <p>{t("تأیید مدیر","Manager assessment")} · {level(rating?.verified)} {rating?.verifiedAt} {rating?.evidence}</p>
            {(d.own||d.review)&&<form onSubmit={submit(d.own?"self":"verify",{skillId:focus})}>
              {levels(d.own?rating?.selfLevel:rating?.verified)}
              <label>{t("نمونه کار یا شواهد","Work example or evidence")}<textarea name="evidence" maxLength={800} required defaultValue={(d.own?rating?.selfEvidence:rating?.evidence)??""}/></label>
              <button disabled={busy}>{d.own?t("ثبت خودارزیابی","Submit self-assessment"):t("تأیید سطح","Verify level")}</button>
            </form>}
          </section>}
        </article>
      </>}
      {d&&tab==="career"&&<>
        <article><h2>{t("مقصد شغلی","Career destination")}</h2>
          {d.career&&<p>{destination&&jobName(destination)} · {showDay(d.career.due)} · {d.career.motivation}</p>}
          <form onSubmit={submit("career")}>
            <label>{t("جایگاه هدف","Target role")}<select required name="positionId" value={target} onChange={e=>aim(e.target.value)}>
              <option value="">{t("مقایسه با جایگاه دیگر","Compare with another position")}</option>
              {jobs.filter(p=>p.id!==d.positionId).map(p=><option key={p.id} value={p.id}>{jobName(p)}</option>)}</select></label>
            {date(d.career?.due)}
            <label>{t("دلیل انتخاب و گام بعد","Motivation and next step")}<textarea required name="evidence" maxLength={800} defaultValue={d.career?.motivation}/></label>
            <button disabled={busy}>{t("ثبت مقصد شغلی","Save career target")}</button>
          </form>
        </article>
        {future&&<article><h2>{jobName(future)}</h2>{compare(future)}</article>}
      </>}
      {d&&tab==="plans"&&<>
        {review?.development&&<article>
          <h2>{t("نیاز آموزشی از ارزیابی عملکرد","Training need from performance review")}</h2>
          <p>{review.feedback}</p><p>{review.development}</p>
          <button onClick={()=>plan(chosen,true)}>{t("انتقال به برنامه توسعه","Use review in plan")}</button>
        </article>}
        {!d.active&&<p>{t("برای ارسال نتیجه، حساب کارمند باید فعال شود.","Activate the employee account to submit outcomes.")}</p>}
        <article><h2>{t("برنامه توسعه فردی","Individual development plan")} · {activePlans.length} {t("باز","active")}</h2>
          {chosen&&<Coach key={chosen} id={d.id} skillId={chosen} fa={fa} apply={draft=>{
            const form=document.getElementById("learning-form") as HTMLFormElement;
            for(const field of ["activity","measure"] as const) (form.elements.namedItem(field) as HTMLTextAreaElement).value=draft[field];
            (form.elements.namedItem("level") as HTMLSelectElement).value=String(draft.target);
            form.scrollIntoView({block:"center"});
          }}/>}
          <form id="learning-form" key={String(fromReview)} onSubmit={submit("plan",{source:fromReview?"REVIEW":"SKILL"})}>
            {skillPicker(chosen,true)}
            <div key={chosen}>{levels(plannedLevel??req(chosen,future)??req(chosen),1)}</div>
            {date(fromReview?review?.followUp:null)}
            <label>{t("تمرین یا دوره آموزشی","Practice activity or course")}<textarea required maxLength={1500} name="activity" defaultValue={fromReview?review?.development??"":""}/></label>
            <label>{t("معیار قابل اندازه‌گیری","Success measure")}<textarea required maxLength={800} name="measure"/></label>
            <button disabled={busy}>{t("افزودن برنامه","Add plan")}</button>
          </form>
          {fromReview&&<button onClick={()=>useReview(false)}>{t("لغو انتقال ارزیابی","Clear review import")}</button>}
        </article>
        {d.plans.map(p=><article key={p.id+p.updatedAt}>
          <h2>{labelOf(p.skillId)} · {level(p.target)}</h2>
          <p>{p.source==="REVIEW"?t("از ارزیابی","From review"):t("توسعه مهارت","Skill development")} · {showDay(p.due)} · {p.status==="DONE"?t("تکمیل شد","Completed"):p.status==="SUBMITTED"?t("منتظر مدیر","Awaiting review"):p.due<today?t("عقب‌افتاده","Overdue"):t("در جریان","In progress")}</p>
          <button onClick={()=>{choose(p.skillId);move("profile");}}>{t("سطح تأییدشده","Verified level")} · {level(verified(p.skillId))}</button>
          <p>{p.activity}</p><p>{t("معیار","Measure")} · {p.measure}</p>
          {p.result&&<p>{t("نتیجه","Outcome")} · {p.result}</p>}
          {p.feedback&&<p>{t("بازخورد","Feedback")} · {p.feedback}</p>}
          {p.status==="OPEN"&&d.own&&<form onSubmit={submit("submit",{planId:p.id,version:p.updatedAt})}>
            <label>{t("نتیجه و شواهد","Outcome and evidence")}<textarea name="evidence" maxLength={800} required defaultValue={p.result??""}/></label>
            <button disabled={busy}>{t("ارسال برای مدیر","Submit for review")}</button>
          </form>}
          {p.status==="SUBMITTED"&&d.review&&<>
            {(verified(p.skillId)??0)<p.target&&<button onClick={()=>{choose(p.skillId);move("profile");}}>{t("پیش از بستن، سطح هدف را بررسی کنید","Review proficiency before closing")}</button>}
            <form onSubmit={e=>submit((e.nativeEvent as SubmitEvent).submitter?.getAttribute("value")==="complete"?"complete":"return",{planId:p.id,version:p.updatedAt})(e)}>
              <label>{t("بازخورد مدیر","Manager feedback")}<textarea name="evidence" maxLength={800} required/></label>
              <button value="return" disabled={busy}>{t("برگشت برای اصلاح","Request changes")}</button>
              <button value="complete" disabled={busy||(verified(p.skillId)??0)<p.target}>{t("تأیید و بستن","Approve and close")}</button>
            </form>
          </>}
        </article>)}
      </>}
      {tab==="matrix"&&<article>
        <h2>{t("سطح تأییدشده نسبت به نیاز شغل","Verified vs required proficiency")}</h2>
        <p>{t("عدد اول سطح فعلی و عدد دوم سطح موردنیاز است. خط تیره یعنی داده ثبت نشده است.","First value is verified, second is required. A dash indicates missing data.")}</p>
        <input type="search" aria-label={t("جست‌وجوی مهارت","Find skill")} placeholder={t("جست‌وجوی مهارت","Find skill")} value={filter} onChange={e=>search(e.target.value)}/>
        <div className="sk-table"><table><thead><tr><th>{t("کارمند","Employee")}</th>{columns.map(s=><th key={s.id}>{s.label}</th>)}</tr></thead>
          <tbody>{staff.map(e=><tr key={e.id}><th><Link onClick={()=>move("profile")} href={"/skills?person="+e.id}>{name(e)}</Link></th>
            {columns.map(s=>{
              const required=jobs.find(j=>j.id===e.positionId)?.requirements.find(r=>r.skillId===s.id)?.level;
              const actual=e.skillRatings.find(r=>r.skillId===s.id)?.verified;
              const delta=gap(required,actual);
              return <td key={s.id} className={delta===null?"":delta?"sk-gap":"sk-ok"}><bdi>{actual??"—"} / {required??"—"}</bdi>{delta?" ↓"+delta:""}</td>;
            })}</tr>)}</tbody></table></div>
      </article>}
      {tab==="framework"&&<>
        <article><h2>{t("سطح‌های شایستگی","Proficiency scale")}</h2>
          <p>{scale.map((s,i)=>i+" · "+s).join("   /   ")}</p>
          <label>{t("جایگاه","Position")}<select value={position} onChange={e=>selectJob(e.target.value)}>
            {jobs.map(p=><option key={p.id} value={p.id}>{jobName(p)}</option>)}</select></label>
          {job?.requirements.map(r=><div key={r.skillId} className="sk-line">
            <strong>{labelOf(r.skillId)}</strong> {level(r.level)}
            {canEdit.includes(position)&&<form onSubmit={submit("requirement",{positionId:position,skillId:r.skillId,level:0})}>
              <button disabled={busy}>{t("حذف از جایگاه","Remove requirement")}</button></form>}
          </div>)}
          {canEdit.includes(position)&&<form key={position} onSubmit={submit("requirement",{positionId:position})}>
            {skillPicker()}{levels(3,1)}
            <button disabled={busy}>{t("ثبت یا تغییر سطح موردنیاز","Set required level")}</button>
          </form>}
        </article>
        {admin&&<article><h2>{edited?t("ویرایش شایستگی","Edit competency"):t("شایستگی جدید","New competency")}</h2>
          <form key={edit+label} onSubmit={submit("catalog",{skillId:edit})}>
            <label>{t("عنوان","Skill name")}<input name="label" maxLength={80} required defaultValue={edited?.label??label}/></label>
            <label>{t("نوع","Type")}<select name="category" defaultValue={edited?.category}>{categories.map((k,i)=><option key={k} value={k}>{kinds[i]}</option>)}</select></label>
            <label>{t("تعریف و رفتار قابل مشاهده","Definition and observable behavior")}<textarea name="description" maxLength={500} required defaultValue={edited?.description}/></label>
            <button disabled={busy}>{save}</button>
          </form>
          {edited&&<button onClick={()=>editSkill("")}>{t("انصراف","Cancel")}</button>}
        </article>}
        {catalog.map(s=><article key={s.id}><h2>{s.label} · {kinds[categories.findIndex(k=>k===s.category)]}</h2>
          <p>{s.description}</p>{admin&&<button onClick={()=>{prefill("");editSkill(s.id);document.querySelector(".sk-root")?.scrollTo(0,0);}}>{t("ویرایش","Edit")}</button>}
        </article>)}
      </>}
    </div>
  </div>;
}
