"use client";
import {DateField} from "@/components/ui/date-field";
import {useRef,useState} from "react";
import {ArrowDownToLine,ChartNoAxesCombined,SlidersHorizontal,Sparkles,X,ArrowUpRight,TriangleAlert} from "lucide-react";
import type {PeopleBoard} from "@/server/people";
import {shift} from "@/lib/people";
import type {Table} from "@/lib/people-export";

export default function Dashboard({board:b,fa,account}:{board:PeopleBoard;fa:boolean;account:string}){
  const showDay=(value:string)=>fa?new Date(value).toLocaleDateString("fa-IR-u-ca-persian",{year:"numeric",month:"long",day:"numeric",timeZone:"UTC"}):value;
  const t=(a:string,z:string)=>fa?a:z;
  const fmt=(v:number|null)=>v==null?"—":v.toLocaleString(fa?"fa-IR":"en-US",{maximumFractionDigits:1});
  const label=(v:{name:string;nameEn:string})=>fa?v.name:v.nameEn||v.name;
  const metric=(key:string)=>b.metrics.find(m=>m.key===key)!;
  type M=ReturnType<typeof metric>;
  const val=(m:M,v=m.value)=>fmt(v)+(v==null?"":" "+m.unit);
  const delta=(m:M)=>m.value==null||m.before==null?null:Math.round((m.value-m.before)*10)/10;
  const change=(m:M)=>{const d=delta(m);return d===null?"—":(d>0?"+":"")+fmt(d)+(m.unit==="%"?t(" واحد درصد"," pp"):"");};
  const [dept,setDept]=useState(b.filters.dept);
  const [team,setTeam]=useState(b.filters.team);
  const [from,setFrom]=useState(b.filters.from),[to,setTo]=useState(b.filters.to);
  const [view,viewAs]=useState("overview"),[busy,setBusy]=useState(false);
  const [insight,setInsight]=useState(""),[mode,setMode]=useState("");
  const [chosen,choose]=useState(b.metrics.map(m=>m.key));
  const [title,setTitle]=useState(t("گزارش مدیریتی","Executive report"));
  const [downloadError,setError]=useState("");
  const [detail,setDetail]=useState({title:"",rows:[] as string[],note:"",prior:[] as string[]});
  const [filter,search]=useState("");
  const modal=useRef<HTMLDialogElement>(null);
  const selected=b.metrics.filter(m=>chosen.includes(m.key));
  const activeUnit=b.departments.find(d=>d.id===dept);
  const [now,prior]=b.ranges.map(r=>showDay(r.from)+" — "+showDay(r.to));
  const blank=t("داده‌ای در این محدوده ثبت نشده است.","No records in this scope.");
  const tabs=[
    ["overview",t("نمای مدیریتی","Overview")],["workforce",t("نیروی انسانی و خروج","Workforce & exits")],
    ["talent",t("جذب و ورود","Hiring & onboarding")],["growth",t("عملکرد و یادگیری","Performance & learning")],
    ["skills",t("نقشه مهارت","Skill map")],["builder",t("گزارش‌ساز","Report builder")],
  ];
  function show(title:string,rows:string[],note="",previous:string[]=[]){
    setDetail({title,rows,note,prior:previous});search("");modal.current?.showModal();
  }
  function open(m:M){show(m.label+" · "+val(m),m.rows,[m.note,t("دوره قبل","Previous")+" "+val(m,m.before)].filter(Boolean).join(" · "),m.priorRows);}
  function cards(keys:string[]){
    return <div className="pa-kpis">{keys.map(metric).map(m=><button key={m.key} onClick={()=>open(m)}>
      <span>{m.label}<ArrowUpRight size={16}/></span>
      <strong dir="auto">{val(m)}</strong>
      <small>{t("قبلی","Prior")} <bdi>{val(m,m.before)}</bdi> · <bdi>{change(m)}</bdi></small>
    </button>)}</div>;
  }
  function plot(title:string,keys:string[]){
    const list=keys.map(metric),max=Math.max(1,...list.flatMap(m=>[m.value??0,m.before??0]));
    return <article><h2>{title}</h2><small><i className="pa-dot"/>{t("دوره انتخابی","Selected")}　<i className="pa-dot old"/>{t("دوره قبل","Prior")}</small>
      {list.map(m=><button key={m.key} className="pa-bar" onClick={()=>open(m)}>
        <span>{m.label}<bdi>{val(m)} / {val(m,m.before)}</bdi></span>
        <i style={{width:100*(m.value??0)/max+"%"}}/><i className="old" style={{width:100*(m.before??0)/max+"%"}}/>
      </button>)}</article>;
  }
  function split(title:string,items:PeopleBoard["units"]){
    const total=items.reduce((n,i)=>n+i.rows.length,0);
    return <article><h2>{title}</h2>{!total&&<p>{blank}</p>}
      {items.map(x=><button className="pa-bar" key={x.label} onClick={()=>show(x.label,x.rows)}>
        <span>{x.label}<bdi>{fmt(x.rows.length)} · {fmt(Math.round(x.rows.length*100/total))}%</bdi></span>
        <i style={{width:100*x.rows.length/total+"%"}}/>
      </button>)}</article>;
  }
  const peak=Math.max(1,...b.timeline.flatMap(d=>[d.joins,d.exits]));
  function trend(){
    return <article><h2>{t("روند ورود و خروج","Workforce movement")}</h2>
      <small><i className="pa-dot"/>{t("ورود","Starters")}　<i className="pa-dot old"/>{t("خروج","Exits")}</small>
      <div className="pa-trend" dir="ltr">{b.timeline.map(d=><button key={d.begin} onClick={()=>show(d.begin+" — "+d.finish,d.rows)}
        aria-label={d.begin+" — "+d.finish+" · +"+d.joins+" / −"+d.exits} title={d.begin+" — "+d.finish}>
        {[d.joins,d.exits].map((v,i)=><span key={i} style={{height:100*v/peak+"%"}}><b>{v?fmt(v):""}</b></span>)}
      </button>)}</div>
      <div className="pa-axis" dir="ltr"><small>{showDay(b.filters.from)}</small><small>{showDay(b.filters.to)}</small></div>
    </article>;
  }
  const groups=[["met",t("در سطح هدف","Met")],["one",t("یک سطح فاصله","One below")],["many",t("بیش از یک سطح","Further below")],["unknown",t("ارزیابی نشده","Unassessed")]];
  async function download(kind:"xlsx"|"pdf"|"csv",heat=false){
    const rows:Table=[
      [heat?tabs[4][1]:title,b.name],
      heat?[t("وضعیت فعلی","Current snapshot"),b.today]:[now,prior],
      heat?[t("مهارت","Skill"),...groups.map(g=>g[1])]:[t("شاخص","Metric"),t("انتخابی","Selected"),t("قبلی","Previous"),t("تغییر","Change"),t("واحد","Unit")],
      ...(heat?b.heat.map(r=>[r.label,...groups.map(([k])=>r.groups[k].length)]):selected.map(m=>[m.label,m.value,m.before,delta(m),m.unit==="%"?t("٪ / واحد درصد","% / pp"):m.unit]))
    ];
    setError("");
    try{
      const {csv,excel,pdf}=await import("@/lib/people-export");
      const blob=kind==="pdf"?await pdf(rows,fa):kind==="csv"?new Blob([csv(rows)],{type:"text/csv;charset=utf-8"}):excel(rows,fa);
      const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="Soul-"+(heat?"skills":"people")+"-"+(heat?b.today:b.filters.to)+"."+kind;
      document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
    }catch{setError(t("خطا در ساخت فایل","File creation failed"));}
  }
  function downloads(heat=false){
    return <div className="pa-tools">{(["xlsx","csv","pdf"] as const).map(k=><button className="pa-btn" key={k} disabled={heat?!b.heat.length:!selected.length||!title.trim()} onClick={()=>download(k,heat)}><ArrowDownToLine size={15}/>{k==="xlsx"?"Excel":k.toUpperCase()}</button>)}{downloadError&&<span role="alert">{downloadError}</span>}</div>;
  }
  const tips:Record<string,string>={
    onboardRate:t("موارد باز چک‌لیست و مسئول تحویل را مرور کنید.","Check open checklist items and their owners."),
    learningRate:t("معیارهای هدف را با شواهد تمرین مقایسه کنید.","Compare target criteria with exercise evidence."),
    reviewRate:t("زمان جلسات خودارزیابی و بازخورد را بازبینی کنید.","Review reflection and feedback schedules."),
    turnover:t("دلیل‌های خروج و اندازهٔ گروه را بررسی کنید.","Check cohort size and exit reasons."),
    conversion:t("ریزش مراحل قیف و زمان پیگیری را بررسی کنید.","Check funnel drop-off and follow-up time."),
    timeHire:t("فاصلهٔ میان مصاحبه و پیشنهاد را بازبینی کنید.","Review delays between interview and offer."),
    overdue:t("برای تمرین‌ها موعد پیگیری تعیین کنید.","Agree on follow-up dates for open practice."),
    reviewLate:t("با مدیر مربوط جلسهٔ بازخورد تنظیم کنید.","Schedule a manager feedback session."),
    onboardLate:t("دسترسی‌ها و تجهیزات تحویل‌نشده را پیگیری کنید.","Check outstanding access and equipment."),
  };
  async function analyze(){
    setBusy(true);
    try{
      const res=await fetch("/api/analytics",{method:"POST",headers:{"content-type":"application/json","x-soul-analytics":"1","x-soul-account":account},body:JSON.stringify({filters:b.filters,locale:fa?"fa":"en"})});
      if(!res.ok)throw Error();
      const data=await res.json();setMode(data.mode);
      const fallback=b.warnings.map(key=>tips[key]).filter(Boolean).slice(0,2);
      setInsight(data.answer??[t("راهنمای محلی","Local guidance"),...fallback,
        ...(!fallback.length?[t("پوشش تاریخ‌های شروع و داده‌های دوره قبل را بررسی کنید.","Check start dates and coverage in the prior period.")]:[])].join("\n"));
    }catch{setMode("error");setInsight("");}finally{setBusy(false);}
  }
  const values=(items:string[])=>items.filter(s=>s.toLowerCase().includes(filter.trim().toLowerCase()));
  return <div className="pa soul-scroll"><div className="pa-inner">
    <header><div><small>{t("گزارش مدیریت","Executive dashboard")}　/　{b.name}</small><h1>{t("تحلیل منابع انسانی","People analytics")}</h1></div>
      <div className="pa-tools"><a className="pa-btn" href="/reports">{t("سایر گزارش‌ها","Other reports")}</a><button className="pa-btn primary" onClick={()=>viewAs("builder")}><SlidersHorizontal size={16}/>{t("ساخت گزارش","Build report")}</button></div>
    </header>
    <form className="pa-filters" action="/analytics">
      <label>{t("واحد","Department")}<select name="dept" disabled={b.scope} value={dept} onChange={e=>{setDept(e.target.value);setTeam("");}}>
        {!b.scope&&<option value="">{t("همهٔ واحدها","All departments")}</option>}{b.departments.map(d=><option key={d.id} value={d.id}>{label(d)}</option>)}</select></label>
      <label>{t("تیم","Team")}<select name="team" value={team} disabled={!dept} onChange={e=>setTeam(e.target.value)}>
        <option value="">{t("همهٔ تیم‌ها","All teams")}</option>{activeUnit?.teams.map(g=><option key={g.id} value={g.id}>{label(g)}</option>)}</select></label>
      <label>{t("از تاریخ","From")}<DateField name="from" type="date" required value={from} min="1901-01-01" max={to} onChange={e=>setFrom(e.target.value)}/></label>
      <label>{t("تا تاریخ","To")}<DateField name="to" type="date" required value={to} min={from} max={b.today} onChange={e=>setTo(e.target.value)}/></label>
      <select aria-label={t("بازه آماده","Preset")} value="" onChange={e=>{if(e.target.value){setFrom(shift(b.today,1-Number(e.target.value)));setTo(b.today);}}}>
        <option value="">{t("بازهٔ آماده","Preset")}</option>{[30,90,365].map(d=><option key={d} value={d}>{fmt(d)} {t("روز اخیر","days")}</option>)}</select>
      <button className="pa-btn primary">{t("اعمال","Apply")}</button>
    </form>
    <small className="pa-period">{t("بازهٔ فعال","Applied")} <bdi>{now}</bdi>　{t("در مقایسه با","compared with")} <bdi>{prior}</bdi></small>
    <nav>{tabs.map(([k,title])=><button key={k} aria-pressed={view===k} onClick={()=>viewAs(k)}>{title}</button>)}</nav>
    {view==="overview"&&<>
      {cards(["headcount","growth","turnover","conversion"])}
      <div className="pa-pair">{trend()}
        <article className="pa-ai"><h2><Sparkles size={19}/> Soul AI</h2>
        <p>{insight||(mode==="error"?t("درخواست انجام نشد. دوباره تلاش کنید.","Request failed. Please try again."):mode==="local"?t("حالت محلی · پیشنهادهای هشدارها را بررسی کنید.","Local mode · review suggestions under alerts."):t("بر اساس تغییر شاخص‌ها، دو پیشنهاد مدیریتی دریافت کنید. فقط نوع هشدار به سرویس ابری ارسال می‌شود.","Get two management suggestions. Only predefined trend signals go to the cloud."))}</p>
        <button className="pa-btn" onClick={analyze} disabled={busy}>{busy?t("در حال تحلیل…","Analyzing…"):t("تحلیل این دوره","Analyze period")}</button></article>
      </div>
      <article><h2><TriangleAlert size={18}/>{t("هشدارهای مدیریتی","Management alerts")} · {fmt(b.warnings.length)}</h2>
        {!b.warnings.length&&<p>{t("هشداری با معیارهای فعلی ثبت نشده است.","No rule triggered for this scope.")}</p>}
        {b.warnings.map(metric).map(m=><button className="pa-alert" key={m.key} onClick={()=>open(m)}><b>{m.label} · {val(m)}</b><span>{tips[m.key]??t("موارد تکمیل‌نشده را مرور کنید.","Review unfinished records.")}</span><bdi>{change(m)}</bdi></button>)}
        <small>{t("آستانه‌ها · تغییر نامطلوب حداقل ۵ واحد درصد، افزایش ۵ روز در زمان جذب، یا وجود موارد عقب‌افتاده.","Triggers · adverse change of at least 5 percentage points, 5 additional hiring days, or overdue items.")}</small>
      </article>
    </>}
    {view==="workforce"&&<>{cards(["headcount","joins","growth","exits","turnover","retention"])}
      <div className="pa-pair">{plot(t("جریان نیروی انسانی","Workforce flow"),["joins","exits"])}{trend()}{split(t("ترکیب قراردادها","Contract mix"),b.contracts)}{split(t("توزیع نیرو","Headcount mix"),b.units)}
      {split(t("دلیل خروج","Exit reasons"),b.reasons)}{split(t("نوع خروج","Exit source"),b.sources)}</div></>}
    {view==="talent"&&<>{cards(["conversion","timeHire","timeFill","hires"])}
      <div className="pa-pair">{plot(t("قیف جذب","Hiring funnel"),["applications","interviews","offers","hires"])}
        <article><h2>{t("ورود کارکنان","Onboarding")}</h2>{cards(["onboarding","onboardRate","onboardTime","onboardLate"])}</article></div></>}
    {view==="growth"&&<>{cards(["reviews","reviewRate","learningRate","overdue"])}
      <div className="pa-pair">{plot(t("ارزیابی عملکرد","Performance cycle"),["reviews","reflection","feedback","practice","completedReviews","reviewLate"])}
      {plot(t("یادگیری","Learning"),["plans","submitted","attained","overdue"])}</div></>}
    {view==="skills"&&<article><h2>{t("فاصله تا سطح موردنیاز شغل","Gap to job requirements")}</h2>
      <p>{t("تصویر فعلی کارکنان فعال، مستقل از تاریخ انتخابی. فقط سطح تأییدشده لحاظ می‌شود.","Current active employees, independent of date range. Only verified levels count.")}</p>
      {downloads(true)}
      <div className="pa-table"><table><thead><tr><th>{t("مهارت","Skill")}</th>{groups.map(([k,v])=><th key={k}>{v}</th>)}</tr></thead>
      <tbody>{b.heat.map((r,i)=><tr key={i}><td>{r.label}</td>{groups.map(([k,v])=>{
        const n=r.groups[k].length;
        const total=Object.values(r.groups).flat().length;
        return <td key={k}><button className={"pa-cell "+k} disabled={!n} style={{backgroundColor:"color-mix(in srgb,var(--cell) "+(n?12+60*n/total:0)+"%, transparent)"}} onClick={()=>show(r.label+" · "+v,r.groups[k],t("سطح تأییدشده / هدف","Verified / required"))}>{fmt(n)}</button></td>;
      })}</tr>)}</tbody></table></div>{!b.heat.length&&<p>{blank} <a href="/skills">{t("تعریف شایستگی","Set requirements")}</a></p>}</article>}
    {view==="builder"&&<article><h2><ChartNoAxesCombined size={19}/>{t("انتخاب شاخص‌های گزارش","Select report metrics")}</h2>
      <div className="pa-tools"><input aria-label={t("نام گزارش","Report name")} value={title} maxLength={70} onChange={e=>setTitle(e.target.value)}/>
      <button className="pa-btn" onClick={()=>choose(chosen.length?[]:b.metrics.map(m=>m.key))}>{chosen.length?t("لغو انتخاب","Clear selection"):t("انتخاب همه","Select all")}</button>{downloads(false)}</div>
      <div className="pa-checks">{b.metrics.map(m=><label key={m.key}><input type="checkbox" checked={chosen.includes(m.key)} onChange={e=>choose(e.target.checked?[...chosen,m.key]:chosen.filter(v=>v!==m.key))}/>{m.label}</label>)}</div>
      <div className="pa-table"><table><thead><tr>{[title,t("انتخابی","Selected"),t("قبلی","Prior"),t("تغییر","Change")].map((s,i)=><th key={i}>{s}</th>)}</tr></thead>
      <tbody>{selected.map(m=><tr key={m.key}><td><button onClick={()=>open(m)}>{m.label} ↗</button></td><td>{val(m)}</td><td>{val(m,m.before)}</td><td><bdi>{change(m)}</bdi></td></tr>)}</tbody></table></div>
    </article>}
    <footer>
      {(!!b.unknown||!!b.unassigned)&&<p>{t("تاریخ شروع نامشخص","Missing starts")} · {fmt(b.unknown)}　{t("خروج بدون واحد ثبت‌شده","Exits without recorded unit")} · {fmt(b.unassigned)}</p>}
      <details><summary>{t("روش محاسبه و محدودیت داده‌ها","Methodology and data limits")}</summary>
        <p>{t("مبنای روز تهران است. تعداد نیرو از تاریخ شروع و خروج قطعی بازسازی می‌شود. رشد نسبت به ابتدای دوره، نرخ خروج نسبت به میانگین ابتدا و انتها و ماندگاری از بین اعضای ابتدای دوره است. تاریخ نامعلوم یا مخرج صفر می‌تواند باعث نمایش — شود. اطلاعات جابه‌جایی تاریخی در دسترس نیست؛ مبنا جایگاه فعلی یا واحد ثبت‌شده هنگام خروج است. خروج قدیمی فاقد واحد فقط در کل سازمان دیده می‌شود.","Days use Tehran time. Headcount is reconstructed from recorded starts and exits. Growth uses opening staff, turnover uses mean opening and closing staff, retention tracks the opening cohort. Missing dates or a zero denominator may yield —. Scope uses current assignment or recorded exit unit, not historical transfers. Unassigned exits appear only organization-wide.")}</p>
        <p>{t("گروه جذب با تاریخ ورود رزومه، ورود کارکنان با تاریخ آغاز و عملکرد و یادگیری با موعد هدف انتخاب می‌شوند. وضعیت گروه‌ها تا امروز است و دوره‌های جدید زمان کمتری برای تکمیل داشته‌اند. تحقق یادگیری از برنامه‌های بسته‌شده پس از تأیید سطح محاسبه می‌شود. تغییر نرخ‌ها بر حسب واحد درصد است.","Cohorts use application date, onboarding start, and review or practice due dates. Outcomes are current, so recent cohorts have less time to finish. Learning attainment counts plans closed after level verification. Rate differences are percentage points.")}</p>
      </details>
    </footer>
    <dialog ref={modal} onClick={e=>{if(e.target===modal.current)modal.current.close();}}>
      <section><header><h2>{detail.title}</h2><button className="pa-btn" aria-label={t("بستن","Close")} onClick={()=>modal.current?.close()}><X size={17}/></button></header>
        <p>{detail.note}</p><input placeholder={t("جست‌وجو در جزئیات","Search details")} value={filter} onChange={e=>search(e.target.value)}/>
        {[detail.rows,detail.prior].map((items,i)=>i&&!items.length?null:<div key={i}><h3>{i?t("دوره قبل","Prior"):t("دوره انتخابی","Selected")} · {fmt(values(items).length)}</h3>
          {values(items).map((s,j)=><p key={j}>{s}</p>)}{!values(items).length&&<p>{blank}</p>}</div>)}
      </section>
    </dialog>
  </div></div>;
}
