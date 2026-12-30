import {useState} from "react";
import {ArrowRight, BriefcaseBusiness, ClipboardCheck, LineChart, Sparkles, Sprout, UserRoundPlus} from "lucide-react";

type Props={fa:boolean};
const local=(fa:boolean)=>(f:string,e:string)=>fa?f:e;

export function Journey({fa}:Props){
  const l=local(fa);
  const stages=[
    [BriefcaseBusiness,l("جذب نیرو","Hiring"),l("برای تیم محصول یک طراح می‌خواهید. درخواست جذب را ثبت کنید و نتیجهٔ مصاحبه‌ها را کنار هم ببینید.","Open a product designer role and compare feedback from the interview team.")],
    [UserRoundPlus,l("شروع همکاری","Onboarding"),l("سارا پیشنهاد را می‌پذیرد. او مشخصاتش را تکمیل می‌کند و منابع انسانی کارهای روز اول را پیگیری می‌کند.","Sara accepts the offer. She completes her profile while HR tracks her first-day tasks.")],
    [ClipboardCheck,l("ارزیابی عملکرد","Performance"),l("در اولین ارزیابی، سارا و مدیرش نتیجهٔ پروژه را مرور می‌کنند و برای مهارت ارائه بازخورد ثبت می‌کنند.","Sara and her manager review her first project and record feedback on her presentation skills.")],
    [Sprout,l("رشد مهارت","Development"),l("سارا برای جلسهٔ بعد یک هدف دارد. طرح تازه‌اش را به تیم ارائه کند و از همکاران بازخورد بگیرد.","Sara sets a goal for the next review. Present a new design to her team and collect feedback.")]
  ] as const;
  return <section id="journey" className="story journey">
    <div data-reveal="line" className="story-kicker">{l("مسیر یک همکار","Employee journey")}</div>
    <h2 data-reveal="lift">{l("از اولین مصاحبه تا اولین هدف رشد","From first interview to first growth goal")}</h2>
    <ol>{stages.map(([Icon,label,body],i)=><li key={label} data-reveal="step" style={{animationDelay:i*85+"ms"}}>
      <span><Icon size={24}/></span>
      <h3>{label}</h3><p>{body}</p>
    </li>)}</ol>
  </section>;
}

export function AssistantDemo({fa}:Props){
  const l=local(fa);
  const [active,setActive]=useState(0);
  const questions=[
    [l("جذب","Hiring"),l("برای مصاحبه با طراح محصول چه بپرسم؟","What should I ask a product designer?"),l("از یک تصمیم طراحی بپرس که بعد از بازخورد کاربران تغییر کرد. چه شواهدی داشت و چطور نتیجهٔ تغییر را سنجید؟","Ask about a design decision that changed after user feedback. What evidence informed it, and how did they measure the result?")],
    [l("بازخورد","Feedback"),l("چطور دربارهٔ ارائهٔ سارا بازخورد بدهم؟","How can I give Sara feedback on her presentation?"),l("با یک مشاهده شروع کن. «وقتی دو نسخه را کنار هم نشان دادی، تفاوتشان روشن شد. دفعهٔ بعد می‌توانی قبل از نمایش طرح‌ها مسئلهٔ کاربر را توضیح بدهی؟»","Start with an observation. “Showing both versions made the difference clear. Could you explain the user problem before showing the designs next time?”")],
    [l("رشد","Growth"),l("چطور پیشرفت سارا را پیگیری کنم؟","How do I follow Sara’s progress?"),l("برای ارائهٔ بعدی دو معیار توافق کنید. آیا مخاطب مسئله را فهمید؟ آیا دلیل انتخاب طرح روشن بود؟ بعد از جلسه پاسخ‌ها را با سارا مرور کن.","Agree on two questions. Did the audience understand the problem? Was the design choice clear? Review the answers with Sara after the meeting.")]
  ];
  return <section id="assistant" className="story story-pair">
    <div data-reveal="side"><div className="story-kicker"><Sparkles size={18}/>{l("دستیار سول","Soul assistant")}</div>
      <h2>{l("برای گفت‌وگوی بعدی آماده شوید","Prepare for your next conversation")}</h2>
      <p>{l("از سؤال مصاحبه تا برنامهٔ رشد، یک موضوع را انتخاب کنید و نمونهٔ پاسخ دستیار را ببینید.","Choose a topic to see a sample response, from interview questions to development plans.")}</p>
      <div className="story-options">{questions.map(([name],i)=><button key={name} aria-pressed={active===i} onClick={()=>setActive(i)}>{name}</button>)}</div>
    </div>
    <div className="story-chat" data-reveal="zoom">
      <small>{l("گفت‌وگوی نمونه","Sample conversation")}</small>
      <div aria-live="polite"><div key={active} className="story-turn">
        <p>{questions[active][1]}</p>
        <div><Sparkles size={21}/><p>{questions[active][2]}</p></div>
      </div></div>
    </div>
  </section>;
}

export function Insights({fa,onTour}:Props & {onTour:()=>void}){
  const l=local(fa);
  const [period,setPeriod]=useState(0);
  const num=(n:number)=>n.toLocaleString(fa?"fa-IR":"en");
  const labels=[l("رزومه","Applications"),l("مصاحبه","Interviews"),l("پیشنهاد","Offers"),l("پذیرش","Accepted")];
  const values=period?[96,48,16,12]:[120,36,12,9];
  return <section id="insights" className="story story-pair insights">
    <div data-reveal="lift">
      <div className="story-kicker"><LineChart size={18}/>{l("تحلیل منابع انسانی","People analytics")}</div>
      <h2>{l("کجای مسیر جذب نیاز به بررسی دارد؟","Where are candidates dropping out?")}</h2>
      <p aria-live="polite">{period?l("ماه قبل نیمی از متقاضیان به مصاحبه رسیدند. از ۱۶ پیشنهاد، ۱۲ مورد پذیرفته شد.","Last month, half of applicants reached interviews and 12 of 16 offers were accepted."):l("این ماه فقط ۳۰٪ متقاضیان به مصاحبه رسیدند. برای پیدا کردن علت، شرایط آگهی و معیارهای غربالگری را مرور کنید.","This month, only 30% reached interviews. Review the job description and screening criteria to understand why.")}</p>
      <button className="cta" onClick={onTour}>{l("آشنایی با گزارش‌ها","Explore reports")}<ArrowRight size={17}/></button>
    </div>
    <div className="story-chart" data-reveal="chart">
      <small>{l("قیف جذب · دادهٔ نمونه","Hiring funnel · Sample data")}</small>
      <div className="story-options">{[l("این ماه","This month"),l("ماه قبل","Last month")].map((label,i)=><button key={label} aria-pressed={period===i} onClick={()=>setPeriod(i)}>{label}</button>)}</div>
      {labels.map((label,i)=><div key={label} className="story-row">
        <span>{label}</span><b>{num(values[i])}</b>
        <div><i style={{width:100*values[i]/values[0]+"%",animationDelay:i*95+"ms"}}/></div>
      </div>)}
    </div>
  </section>;
}
