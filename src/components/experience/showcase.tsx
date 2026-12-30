"use client";

import {SoulOrb} from "./orb";
import Link from "next/link";
import {useEffect, useRef, useState} from "react";
import {ArrowRight, Bell, BriefcaseBusiness, CheckCircle2, ChevronDown, ChevronRight, ClipboardList, CreditCard, FileText, Globe2, Grid3X3, House, Menu, Network, Search, Settings, Sparkles, Users, X, ChartNoAxesCombined, CircleUserRound} from "lucide-react";
import type {Locale} from "@/i18n/locale";
import {setLocale} from "@/server/actions/prefs";
import {Ribbon,SoulMark} from "./brand";

export function Showcase({locale}:{locale:Locale}) {
  const fa=locale==="fa";
  const l=(f:string,e:string)=>fa?f:e;
  const [menu,setMenu]=useState(-1);
  const [mobile,setMobile]=useState(false);
  const [floating,setFloating]=useState(false);
  const [active,setActive]=useState(0);
  const content=useRef<HTMLElement>(null);
  const head=useRef<HTMLElement>(null);
  const demo=useRef<HTMLDialogElement>(null);
  const close=()=>{setMenu(-1);setMobile(false);};
  useEffect(()=>{
    const scroll=()=>setFloating(window.scrollY>42);
    const outside=(e:PointerEvent)=>{if(!head.current?.contains(e.target as Node))close();};
    const esc=(e:KeyboardEvent)=>{if(e.key==="Escape")close();};
    scroll();
    window.addEventListener("scroll",scroll,{passive:true});
    document.addEventListener("pointerdown",outside);
    document.addEventListener("keydown",esc);
    return ()=>{window.removeEventListener("scroll",scroll);document.removeEventListener("pointerdown",outside);document.removeEventListener("keydown",esc);};
  },[]);
  useEffect(()=>{
    const root=content.current;
    if (!root || !("IntersectionObserver" in window) || !Element.prototype.animate) return;
    const reduce=matchMedia("(prefers-reduced-motion: reduce)");
    const running=new Set<Animation>();
    const observer=new IntersectionObserver(entries=>{
      for(const {target,isIntersecting} of entries){
        if (!isIntersecting) continue;
        observer.unobserve(target);
        if (reduce.matches || target.contains(document.activeElement)) continue;
        const sample=target.classList.contains("app-sample");
        const motion=target.animate([
          {opacity:0.22,transform:sample?"perspective(900px) translateY(32px) rotateX(6deg) scale(.96)":"translateY(22px)"},
          {opacity:1,transform:"none"}
        ],{duration:sample?800:500,easing:"cubic-bezier(.18,.76,.26,1)"});
        running.add(motion);
        motion.onfinish=()=>running.delete(motion);
      }
    },{threshold:0.06});
    const stop=()=>{
      observer.disconnect();
      running.forEach(motion=>motion.cancel());
      running.clear();
    };
    const sync=()=>{
      stop();
      if(!reduce.matches) root.querySelectorAll(".app-sample,.explore h2,.explore-tabs,#about > *,#questions h2,details")
        .forEach(node=>observer.observe(node));
    };
    sync();
    reduce.addEventListener("change",sync);
    return ()=>{stop();reduce.removeEventListener("change",sync);};
  },[]);
  const modules=[
    {title:l("سازمان","Core HR"),icon:Network,lead:l("ساختار و کارکنان","People and structure"),copy:l("از چارت سازمانی شروع کنید. اعضای هر تیم، مدیر مستقیم و جایگاه‌های خالی را ببینید و برای جایگاه موردنظر درخواست جذب بسازید.","Explore departments, teams, reporting lines and open positions. Start a hiring request from a vacancy."),items:[l("چارت سازمانی","Org chart"),l("تیم‌ها و جایگاه‌ها","Teams and positions"),l("پرونده کارکنان","Employee records")]},
    {title:l("جذب نیرو","Hiring"),icon:BriefcaseBusiness,lead:l("از درخواست تا پیشنهاد","From vacancy to offer"),copy:l("شرح شغل را آماده کنید، تأیید مدیران را بگیرید و متقاضیان را از بررسی رزومه تا مصاحبه و پیشنهاد همکاری دنبال کنید.","Prepare the job description, collect approvals and follow candidates from application through interviews and offers."),items:[l("تأیید درخواست","Approvals"),l("بررسی رزومه","Candidate screening"),l("مصاحبه و پیشنهاد","Interviews and offers")]},
    {title:l("عملیات منابع انسانی","HR operations"),icon:Users,lead:l("همراه هر کارمند","Employee lifecycle"),copy:l("هنگام ورود کارکنان، دسترسی‌ها را از روی الگو پیگیری کنید. اطلاعات هر دورهٔ حقوق را مرور کنید و در پایان همکاری تحویل تجهیزات را ثبت کنید.","Track onboarding access from templates, review each payroll period and follow up on equipment returns when someone leaves."),items:[l("ورود و خروج کارکنان","Onboarding and offboarding"),l("حقوق و پرداخت","Payroll records"),l("اسناد کارکنان","Employee documents")]},
    {title:l("فضای شخصی","Self-service"),icon:CircleUserRound,lead:l("در دسترس کارکنان","For every employee"),copy:l("اطلاعات هویتی و بانکی را تکمیل کنید، اطلاعیه‌های تیم را بخوانید، گزارش کار بفرستید و سوابق دریافتی را بررسی کنید.","Update personal and banking details, read team announcements, submit work reports and check payment history."),items:[l("پروفایل من","My profile"),l("گزارش کار","Work reports"),l("تاریخچه دریافتی","Payment history")]},
    {title:l("گزارش‌ها","Analytics"),icon:ChartNoAxesCombined,lead:l("شاخص‌های منابع انسانی","Workforce insights"),copy:l("شاخص‌های سازمان، استخدام و پرداخت‌ها را به تفکیک واحد مرور کنید. برای بهبود فرایندها، شواهد ارزیابی بلوغ و اقدام‌های بعدی را کنار هم ببینید.","Review headcount, hiring and payroll by department. Compare maturity evidence and follow the actions agreed for each process."),items:[l("وضعیت سازمان","Headcount"),l("شاخص‌های استخدام","Hiring insights"),l("ارزیابی بلوغ","Maturity assessment")]},
    {title:l("دستیار سول","Soul assistant"),icon:Sparkles,lead:l("پرسش و پاسخ دوزبانه","Bilingual help"),copy:l("دربارهٔ مراحل استخدام، ثبت شبا یا گزارش کار به فارسی و انگلیسی سؤال کنید. پاسخ‌ها به راهنما و اسنادی که اجازهٔ دیدنشان را دارید پیوند دارند.","Ask in English or Persian about applications, bank details or reports. Follow references to the product guide and documents you can access."),items:[l("راهنمای سامانه","Product help"),l("جست‌وجو در اسناد","Document search"),l("پیگیری درخواست","Request status")]},
  ];
  const section=modules[active];
  const jump=(n:number)=>{
    setActive(n);close();
    document.getElementById("platform")?.scrollIntoView();
    document.querySelectorAll<HTMLButtonElement>(".explore-tabs button")[n]?.scrollIntoView({block:"nearest",inline:"center"});
  };
  const openTour=()=>{close();demo.current?.showModal();};
  const menus=[l("پلتفرم","Platform"),l("راهکارها","Solutions"),l("منابع","Resources")];
  const login=l("ورود","Login");
  const tour=l("نمایش محصول","Explore the demo");
  const links=[[l("مدیران سازمان","Business leaders"),4],[l("تیم منابع انسانی","HR teams"),2],[l("مدیران استخدام","Hiring managers"),1],[l("کارکنان","Employees"),3]] as const;
  const faq=[
    [l("چطور وارد محیط کارم شوم؟","How do I access my workspace?"),l("از گزینهٔ ورود استفاده کنید. ایمیل و رمز عبور حساب سازمانی خود را وارد کنید. اگر حساب ندارید با مدیر منابع انسانی تماس بگیرید.","Select Login and enter your work email and password. Ask your HR manager for an account if you don’t have one.")],
    [l("چه کسی به اطلاعات من دسترسی دارد؟","Who can access my information?"),l("هر نقش منوهای خودش را دارد. به‌عنوان کارمند، در فضای شخصی به اطلاعات و پرداخت‌های خودتان دسترسی دارید. دسترسی مدیران به نقش و واحد سازمانی آن‌ها بستگی دارد.","Employees see their own profile and payment history. Managers’ access depends on role and department.")],
    [l("دستیار چطور به سؤال‌ها جواب می‌دهد؟","How does the assistant answer questions?"),l("دستیار از راهنمای سول و اسناد قابل‌مشاهدهٔ شما کمک می‌گیرد. اطلاعات محرمانه و شماره‌های شناسایی را در گفتگو وارد نکنید.","It looks up the Soul guide and documents available to you. Keep confidential details and ID numbers out of chat.")],
  ];
  return <div className="showcase">
    <header ref={head} className={"public-header "+(floating||menu>=0||mobile?"floating ":"")+(mobile?"expanded":"")}>
      <div className="public-bar">
        <a href="#" onClick={close} aria-label="Soul"><SoulMark/></a>
        <nav className="public-nav">
          {menus.map((m,i)=><button type="button" key={m} aria-expanded={menu===i} onClick={()=>setMenu(menu===i?-1:i)}>{m}<ChevronDown size={14}/></button>)}
          <a onClick={close} href="#about">{l("درباره سول","About Soul")}</a>
          <a onClick={close} href="#questions">{l("پرسش‌های متداول","FAQ")}</a>
        </nav>
        <div className="public-tools">
          <Link href="/login">{login}</Link>
          <button type="button" className="lang-switch" aria-label={fa?"English":"فارسی"} title={fa?"English":"فارسی"} onClick={()=>{close();void setLocale(fa?"en":"fa");}}><Globe2 size={21}/></button>
          <button className="cta" onClick={openTour}>{tour}</button>
          <button type="button" className="burger" aria-label={l("منو","Menu")} aria-expanded={mobile} onClick={()=>{setMobile(!mobile);setMenu(-1);}}>{mobile?<X/>:<Menu/>}</button>
        </div>
      </div>
      {menu>=0&&<div className="public-drop">
        {menu===0?<><div className="mega">{modules.slice(0,4).map(({title,lead,icon:Icon,items},i)=><div key={title}>
          <button onClick={()=>jump(i)}><i><Icon/></i><span><b>{title} <ArrowRight size={14}/></b><small>{lead}</small></span></button>
          {items.map(item=><button key={item} onClick={()=>jump(i)}>{item}</button>)}
        </div>)}</div>
        <div className="mega-tail">{modules.slice(4).map(({title,lead,icon:Icon},i)=><button key={title} onClick={()=>jump(i+4)}><i><Icon/></i><span><b>{title} <ArrowRight size={14}/></b><small>{lead}</small></span></button>)}</div></>:
        menu===1?<div className="mega-tail">{links.map(([text,i])=><button key={text} onClick={()=>jump(i)}>{text}<ArrowRight size={16}/></button>)}</div>:
        <div className="mega-tail"><button onClick={openTour}>{tour}<ArrowRight size={16}/></button><button onClick={()=>jump(5)}>{modules[5].title}<ArrowRight size={16}/></button><a onClick={close} href="#questions">{l("راهنمای شروع","Getting started")}<ArrowRight size={16}/></a></div>}
      </div>}
    </header>
    <main ref={content}>
      <section className="splash">
        <div className="intro">
          <SoulOrb/>
          <a className="orbit-label" href="#platform"><Sparkles size={15}/>{l("منابع انسانی با هوش مصنوعی","AI for human resources")}</a>
          <h1>{l("از جذب تا رشد،","Hire great people.")}<br/>{l("همراه تیم شما","Help them grow.")}</h1>
          <p>{l("در سول نیرو جذب کنید، عملکرد هر نفر را بسنجید و با کمک هوش مصنوعی برای رشدش برنامه بریزید.","Bring hiring, performance reviews and AI-assisted development plans together in Soul.")}</p>
          <div className="hero-ctas"><Link className="cta" href="/login">{l("ورود به سول","Log in to Soul")}</Link><button className="cta soft" onClick={openTour}>{tour}</button></div>
        </div>
        <div className="app-sample" aria-hidden="true">
          <div className="sample-bar"><Grid3X3 size={15}/><SoulMark/><span><Search size={12}/>{l("جست‌وجوی افراد و جایگاه‌ها…","Search for people or positions…")}</span><Bell size={14}/><Sparkles size={16}/> Soul</div>
          <div className="sample-body"><div>{[House,Network,Users,ClipboardList,FileText,CreditCard,Settings].map((Icon,i)=><Icon size={16} key={i}/>)}</div>
            <div className="sample-content"><div className="welcome-strip"><Ribbon/><h2>{l("سلام سارا","Hi Sara,")}<br/>{l("خوش اومدی","glad you’re here")} 👋</h2></div>
              <div className="sample-cards"><div><strong>{l("کارهای من","Recently assigned")}</strong><span><ClipboardList/>{l("تکمیل اطلاعات پروفایل","Complete your profile")}<ChevronRight/></span><span><FileText/>{l("ارسال گزارش کار","Submit work report")}<ChevronRight/></span></div>
              <div><strong>{l("دسترسی سریع","Quick links")}</strong><span><Network/>{l("چارت سازمانی","Org chart")}</span><span><CreditCard/>{l("دریافتی‌های من","My payments")}</span></div></div>
            </div></div>
          <div className="sample-bot"><b><Sparkles size={16}/>{modules[5].title}</b><p>{l("فیش حقوقی‌ام کجاست؟","Where can I see my payslip?")}</p><div>{l("در فضای شخصی، تب «تاریخچه دریافتی» را باز کن.","Open Self-Service and select Payment history.")}</div><span>{l("تاریخچه دریافتی","Payment history")} <ArrowRight size={16}/></span></div>
        </div>
      </section>
      <section id="platform" className="explore">
        <h2>{l("سول برای تیم شما چه کار می‌کند؟","Explore the Soul platform")}</h2>
        <div className="explore-tabs">{modules.map((m,i)=><button key={i} aria-pressed={i===active} onClick={()=>setActive(i)}>{m.title}</button>)}</div>
        <article key={active}><div><h3>{section.lead}</h3><p>{section.copy}</p><button className="cta" onClick={openTour}>{tour}<ArrowRight size={16}/></button></div>
          <ul>{section.items.map(item=><li key={item}><CheckCircle2 size={20}/>{item}</li>)}</ul>
        </article>
      </section>
      <section id="about"><h2>{l("درباره سول","About Soul")}</h2><p>{l("سول محیط کاری مشترک تیم منابع انسانی، مدیران و کارکنان است. هر نفر با سطح دسترسی خودش به اطلاعات، وظایف و گزارش‌ها دسترسی دارد. می‌توانید در هر مرحله زبان محیط را بین فارسی و انگلیسی تغییر دهید.","Soul brings HR teams, managers and employees into one workspace. People see the records, tasks and reports available to their role. Switch between Persian and English at any time.")}</p></section>
      <section id="questions"><h2>{l("پرسش‌های متداول","Frequently asked questions")}</h2>{faq.map(([q,a])=><details key={q}><summary>{q}<ChevronDown/></summary><p>{a}</p></details>)}</section>
    </main>
    <footer><SoulMark/><a href="#platform">{menus[0]}</a><a href="#questions">{l("راهنما","Help")}</a><Link href="/login">{login}</Link></footer>
    <dialog ref={demo} className="guide-dialog" onClick={e=>{if(e.target===demo.current)demo.current.close();}} aria-label={tour}>
      <div><button className="exit-demo" aria-label={l("بستن","Close")} onClick={()=>demo.current?.close()}><X/></button>
      <div className="guide-progress">{modules.map(({title,icon:Icon},i)=><button title={title} aria-label={title} aria-pressed={i===active} key={i} onClick={()=>setActive(i)}><Icon size={19}/></button>)}</div>
      <h2>{section.title}</h2><p>{section.copy}</p>
      <div key={active} className="guide-steps">{section.items.map((item,i)=><div key={item}><b>{(i+1).toLocaleString(fa?"fa-IR":"en")}</b>{item}</div>)}</div>
      <div className="guide-actions"><button disabled={active===0} onClick={()=>setActive(active-1)}>{l("قبلی","Back")}</button>
        {active===modules.length-1?<Link className="cta" href="/login">{login}</Link>:<button className="cta" onClick={()=>setActive(active+1)}>{l("بعدی","Next")} <ArrowRight size={16}/></button>}
      </div></div>
    </dialog>
  </div>;
}
