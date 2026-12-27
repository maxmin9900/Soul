"use client";
import {DateField} from "@/components/ui/date-field";
import {useState} from "react";
import {useRouter} from "next/navigation";
import Link from "next/link";
import {Check, Sprout, Sparkles} from "lucide-react";
import {stages, fields, invalidFields, localDay, skills, type Stage} from "@/lib/growth";

type Person={id:string,name:string,stage:string};
type Detail=Person & {stage:Stage,role?:string,start?:string,months:number,edit:boolean,offline:boolean,disabled:boolean,recorded:boolean,
 values:Record<string,string|null|undefined>|null};
export default function Growth({fa,people,detail:d}:{fa:boolean,people:Person[],detail:Detail|null}) {
 const p=(a:string,b:string)=>fa?a:b;
 const names=fa?["هدف‌گذاری","خودارزیابی","بازخورد مدیر","برنامهٔ رشد","تکمیل‌شده"]:["Goal","Reflection","Manager review","Development","Completed"];
 const labels:Record<string,string>=fa?{goal:"هدف دوره",measure:"معیار قابل اندازه‌گیری موفقیت",due:"موعد ارزیابی",reflection:"دستاوردها و موانع",feedback:"بازخورد مدیر براساس شواهد",development:"تمرین عملی و معیار پیشرفت",followUp:"تاریخ پیگیری",outcome:"نتیجهٔ اجرای برنامه و شواهد پیشرفت"}:
 {goal:"Goal",measure:"Measurable success criterion",due:"Review date",reflection:"Achievements and obstacles",feedback:"Evidence-based feedback",development:"Practice plan and progress measure",followUp:"Follow-up date",outcome:"Outcome and evidence of progress"};
 const router=useRouter();
 const [query,search]=useState(""), [filter,setFilter]=useState("");
 const [data,set]=useState<Record<string,string>>({});
 const [busy,wait]=useState(false),[error,msg]=useState(""),[bad,flag]=useState<string[]>([]);
 const [skill,choose]=useState<string>(skills[0]),[draft,suggest]=useState("");
 const index=d?stages.indexOf(d.stage):0;
 const today=localDay();
 const earliest=d?.stage==="GOAL" && d.start && localDay(new Date(d.start))>today ? localDay(new Date(d.start)):today;
 const date=(v:string)=>new Date(v).toLocaleDateString(fa?"fa-IR":"en-GB",{dateStyle:"medium",timeZone:"Asia/Tehran"});
 const ctl="block w-full rounded-xl border border-line bg-elevated p-3 text-sm text-fg mt-1";
 const filtered=people.filter(x=>(!filter||filter===x.stage)&&x.name.toLowerCase().includes(query.trim().toLowerCase()));
 async function run(action:string){
  if(!d ||busy)return;
  msg("");flag([]);
  if(action==="save"){
    const errors=invalidFields(d.stage,data,earliest);
    if(errors.length){flag(errors);document.getElementById(errors[0])?.focus();return;}
  }
  wait(true);
  try{
    const r=await fetch("/api/growth",{method:"POST",headers:{"Content-Type":"application/json","X-Soul-Growth":"1"},
      body:JSON.stringify(action==="save"?{action,id:d.id,stage:d.stage,data}:{action,id:d.id,stage:d.stage,skill})});
    const result=await r.json();
    if(r.ok){
      if(action==="suggest")suggest(result.draft);
      else {router.refresh();return;}
    } else if(r.status===422) flag(result.invalid);
    else if(r.status===409){msg(p("وضعیت تغییر کرده است. صفحه را تازه کنید.","Status changed. Reload this page."));router.refresh();}
    else if(action==="suggest")msg(p("دستیار در دسترس نیست. می‌توانید برنامه را دستی بنویسید.","Assistant unavailable. Enter a plan manually."));
    else msg(p("ذخیره نشد. دسترسی و اتصال را بررسی کنید.","Could not save. Check your connection and permissions."));
  }catch{msg(p("ارتباط قطع شد. پیش از تلاش دوباره وضعیت را بررسی کنید.","Connection interrupted. Check status before retrying."));}
  wait(false);
 }
 return <div className="soul-scroll overflow-y-auto p-3 md:p-7">
 <div className="mx-auto max-w-6xl space-y-5">
 <header className="flex items-center gap-3"><span className="rounded-2xl bg-primary/10 p-3 text-primary"><Sprout/></span><div>
 <h1 className="text-xl font-bold">{p("عملکرد و رشد","Performance and growth")}</h1>
 <p className="text-sm text-fg-2">{p("اولین ارزیابی از شروع همکاری تا پیگیری رشد","First review from onboarding to follow-up")}</p></div></header>
 <div className="grid items-start gap-4 lg:grid-cols-[270px_minmax(0,1fr)]">
 <aside className="soul-card p-4">
 <h2 className="font-bold">{p("پرونده‌های فعال","Active records")} · {filtered.length}</h2>
 <input type="search" className={ctl} aria-label={p("جستجو","Search")} placeholder={p("جستجوی نام…","Search names…")} value={query} onChange={e=>search(e.target.value)}/>
 <select className={ctl} aria-label={p("مرحله","Stage")} value={filter} onChange={e=>setFilter(e.target.value)}>
 <option value="">{p("همهٔ مراحل","All stages")}</option>{stages.map((s,i)=><option value={s} key={s}>{names[i]}</option>)}</select>
 <div className="mt-3 max-h-36 overflow-auto lg:max-h-[54vh]">{filtered.map(x=><Link key={x.id} aria-current={x.id===d?.id?"page":undefined} className="block rounded-xl p-3 text-sm hover:bg-primary/5 aria-[current=page]:bg-primary/10" href={"/growth?person="+encodeURIComponent(x.id)}>
 <strong>{x.name}</strong><small className="block text-fg-2">{names[stages.indexOf(x.stage as Stage)]}</small></Link>)}</div>
 </aside>
 {!d?<div className="soul-card p-6">{p("پروندهٔ فعال در دسترس نیست. پس از تکمیل پروفایل و تخصیص سمت، پرونده نمایش داده می‌شود.","No accessible active record. Complete the profile and position assignment first.")}</div>:
 <section className="soul-card min-w-0 space-y-5 p-4 md:p-6">
 <div><h2 className="text-lg font-bold">{d.name}</h2>
 <Link className="underline" href={"/skills?person="+d.id}>{p("مهارت‌ها و نیاز آموزشی","Skills and training needs")}</Link>
 <p className="text-sm text-fg-2">{[d.role,d.start?p("شروع همکاری ","Started ")+date(d.start):"",d.months?d.months+p(" ماه آزمایشی"," months probation"):""].filter(Boolean).join(" · ")}</p></div>
 <ol className="grid grid-cols-5 gap-1">{names.map((n,i)=><li key={n} aria-current={i===index?"step":undefined} className="text-center text-[11px] sm:text-sm">
 <span className={"mb-2 block h-1 rounded-full "+(i<=index?"bg-primary":"bg-line")}/>{i<index&&<Check size={13} className="inline text-emerald-500"/>} {n}</li>)}</ol>
 {d.values && <dl className="grid gap-3 sm:grid-cols-2">{Object.entries(d.values).map(([k,v])=>v&&<div key={k} className="min-w-0 rounded-xl bg-elevated p-3">
 <dt className="text-xs text-fg-2">{labels[k]}{k==="reflection"&&d.recorded&&p(" · ثبت توسط ارزیاب"," · recorded by reviewer")}</dt>
 <dd className="mt-1 whitespace-pre-wrap text-sm leading-7 [overflow-wrap:anywhere]">{["due","followUp"].includes(k)?date(v):v}</dd></div>)}</dl>}
 {d.edit?<form noValidate onSubmit={e=>{e.preventDefault();run("save")}} className="space-y-4 border-t border-line pt-4">
 <h3 className="font-bold">{names[index]}</h3>
 {d.offline && <p className="text-sm text-fg-2">{p("حساب ورود متصل نیست. پاسخ‌های جلسه را به نام خودتان به‌عنوان ارزیاب ثبت کنید.","No linked account. Record meeting notes as the reviewer.")}</p>}
 {fields(d.stage).map(k=>{
 const day=k==="due"||k==="followUp";
 const attr={id:k,required:true,disabled:busy,value:data[k]??"",onChange:(e:React.ChangeEvent<HTMLInputElement|HTMLTextAreaElement>)=>{set({...data,[k]:e.target.value});flag(bad.filter(a=>a!==k))},className:ctl+(bad.includes(k)?" ring-2 ring-red-500":""),"aria-invalid":bad.includes(k)};
 return <div key={k}><label className="text-sm font-medium" htmlFor={k}>{labels[k]} *</label>
 {day?<DateField {...attr} type="date" min={earliest} dir="ltr"/>:<textarea {...attr} maxLength={1500} rows={3}/>}
 {bad.includes(k)&&<small role="alert" className="text-red-500">{day?p("یک تاریخ معتبر از "+date(earliest)+" به بعد انتخاب کنید.","Choose a valid date from "+date(earliest)):p("حداقل ۵ نویسه بنویسید.","Enter at least 5 characters.")}</small>}
 {k==="development"&&<div className="my-3 space-y-2 rounded-xl bg-primary/5 p-3 text-sm">
 <p>{p("برای پیش‌نویس چهار هفته‌ای فقط مهارت انتخابی و زبان به سرویس هوش مصنوعی ابری ارسال می‌شود.","Only the selected skill and language go to the cloud AI service for a four-week draft.")}</p>
 <select aria-label={p("مهارت","Skill")} className={ctl} disabled={busy} value={skill} onChange={e=>{choose(e.target.value);suggest("")}}>{skills.map((s,i)=><option key={s} value={s}>{fa?["ارتباط مؤثر","برنامه‌ریزی","همکاری","حل مسئله","مستندسازی"][i]:s}</option>)}</select>
 <button type="button" disabled={busy} className="soul-btn" onClick={()=>run("suggest")}><Sparkles size={16}/>{p("پیشنهاد دستیار","Get AI draft")}</button>
 {draft&&<><p className="whitespace-pre-wrap">{draft}</p><button type="button" className="soul-btn" onClick={()=>{set({...data,development:[data.development,draft].filter(Boolean).join("\n")});suggest("")}} disabled={busy||(data.development||"").length+draft.length>1499}>{p("افزودن به متن برای ویرایش","Append to editable plan")}</button></>}</div>}</div>})}
 <button disabled={busy} className="soul-btn soul-btn-primary">{busy?"…":p("تأیید و ثبت مرحله","Confirm and submit")}</button>
 {error&&<p role="alert">{error}</p>}</form>:
 <p className="rounded-xl bg-elevated p-4 text-sm">{index===4?p("چرخهٔ اول تکمیل شد.","First review completed."):d.disabled?p("حساب کارمند غیرفعال است.","Employee account disabled."):index%2?p("منتظر ثبت پاسخ کارمند","Waiting for employee response"):p("منتظر اقدام مدیر یا منابع انسانی","Waiting for a manager or HR")}</p>}
 </section>}</div></div></div>
}
