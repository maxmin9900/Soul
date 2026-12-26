"use client";
import { useRef, useState, useEffect } from "react";
import { Sparkles, Send, Trash2, X, BookOpen } from "lucide-react";
import { useLocale } from "@/i18n/client";
import { chatLanguage, languageSwitch } from "@/lib/conversation";
import { can, type Role } from "@/lib/permissions";

type Turn = { question:string; answer:string; mode:string; language:"fa"|"en"; sources:{title:string;href:string}[] };

export function Assistant({role}: {role:Role}) {
  const {pick,locale} = useLocale();
  const dialog = useRef<HTMLDialogElement>(null);
  const history = useRef<HTMLDivElement>(null);
  const [turns,setTurns] = useState<Turn[]>([]);
  const [pending,setPending] = useState("");
  const [text,setText] = useState("");
  const [error,setError] = useState("");
  const title = pick("دستیار Soul","Soul assistant");
  const suggestions = [
    ...(role==="CEO"||role==="HR_MANAGER"||role==="DEPARTMENT_MANAGER"?[
      pick("تعداد کارکنان فعال","How many active employees?"),pick("شکاف مهارتی تیم","Team skill gaps")
    ]:role==="FINANCE_MANAGER"?[pick("تعداد درخواست جذب","How many hiring requests?")]:[
      pick("شکاف مهارتی من","My skill gaps"),pick("برنامه یادگیری من","My learning plans")]),
    pick("شبا را با IR وارد کنم یا بدون آن؟","How do I enter an IBAN?"),
    pick("چطور فایل PDF را دانلود کنم؟","How do I download a PDF?"),
    pick("چطور گزارش کار ثبت کنم؟","How do I submit a work report?"),
    can(role,"ta.jd.edit") ? pick("چرا جذب نیرو به مرحله سوم نمی‌رود؟","How do I publish a JD?") :
      pick("چرا عکس کارت ملی رد می‌شود؟","Why was my national ID photo rejected?"),
  ];
  useEffect(()=>{
    const box = history.current;
    if(box) box.scrollTop = box.scrollHeight;
  },[turns,pending,error]);

  async function send(question:string) {
    if(pending || !question.trim()) return;
    const lang = chatLanguage(question,locale);
    const previous = [...turns].reverse().find(t=>!languageSwitch(t.question) && !t.mode.endsWith("social"))?.question ?? turns[turns.length-1]?.question;
    const message = (fa:string,en:string)=>lang==="en" ? en : fa;
    setError(""); setPending(question); setText("");
    try {
      const response = await fetch("/api/assistant",{method:"POST",headers:{"Content-Type":"application/json","X-Soul-Assistant":"1"},
        body:JSON.stringify({question,previous,locale:lang})});
      if(!response.ok) {
        setError(response.status===422 ? message("اطلاعات شخصی، شماره‌ها و کلیدها را حذف کنید.","Remove private numbers, email and keys.") :
          response.status===429 ? message("یک دقیقه دیگر تلاش کنید.","Try again in a minute.") :
          message("ارسال انجام نشد. دوباره تلاش کنید.","Unable to send. Please retry."));
        setText(question);
        return;
      }
      const result = await response.json();
      setTurns(prev=>[...prev.slice(-19),{question,...result,language:lang}]);
    } catch { setText(question); setError(message("ارتباط برقرار نشد.","Could not connect.")); }
    finally { setPending(""); }
  }

  return <>
    <button type="button" aria-label={title} aria-haspopup="dialog" title={title}
      onClick={()=>dialog.current?.showModal()} className="companion">
      <Sparkles size={19}/><span className="hidden sm:inline">{title}</span>
    </button>
    <dialog ref={dialog} aria-label={title} onClick={e=>{if(e.target===dialog.current) dialog.current.close();}}
      className="soul-companion m-auto sm:ms-auto sm:me-5 p-0 w-[min(94vw,420px)] max-h-[94dvh] h-[min(94dvh,670px)] rounded-2xl bg-elevated text-fg border border-[var(--soul-border)] shadow-2xl backdrop:bg-black/50">
      <div className="flex flex-col h-full text-sm">
        <div className="flex items-center gap-2 p-3 border-b border-[var(--soul-border)]">
          <Sparkles size={20}/><strong className="flex-1">{title}</strong>
          <button type="button" className="p-2" disabled={!!pending} aria-label={pick("پاک کردن گفتگو","Clear chat")} onClick={()=>{setTurns([]);setError("");setText("");}}><Trash2 size={17}/></button>
          <button type="button" className="p-2" aria-label={pick("بستن دستیار","Close assistant")} onClick={()=>dialog.current?.close()}><X size={20}/></button>
        </div>
        <div ref={history} role="log" className="flex-1 overflow-y-auto min-h-0 p-4 space-y-4 leading-7 break-words">
          <p>{pick("در کدام بخش به کمک نیاز دارید؟ از راهنمای سامانه و اسناد در دسترس شما پاسخ می‌دهم.","Ask about Soul features or your available documents.")}</p>
          <small>{pick("متن پرسش برای AvalAI ارسال می‌شود. اطلاعات شخصی و محرمانه وارد نکنید.","Questions go to AvalAI. Omit personal and confidential information.")}</small>
          {can(role,"ws.talent") && <p className="text-xs text-fg-2">{pick("برای پیگیری جذب، کد درخواست را بنویسید. مثلاً HR-024","For hiring status, enter a request code such as HR-024.")}</p>}
          <div className="flex flex-wrap gap-2">
            {suggestions.map(q=><button type="button" key={q} className="text-start rounded-xl text-xs px-3 py-2 leading-6 border border-[var(--soul-border)] hover:bg-[var(--soul-surface-hover)]" disabled={!!pending} onClick={()=>send(q)}>{q}</button>)}
          </div>
          {turns.map((turn,i)=><div key={i} className="space-y-3">
            <p dir="auto" className="ms-auto w-fit max-w-[90%] bg-primary text-white rounded-xl py-1.5 px-3">{turn.question}</p>
            <div className="rounded-xl p-3 bg-[var(--soul-surface)]">
              <p lang={turn.language} dir="auto" className="whitespace-pre-line">{turn.answer}</p>
              <small className="text-fg-2 block my-1">{turn.mode==="model-live"?pick("AvalAI و داده زنده سامانه","AvalAI + live data"):turn.mode==="model-excerpt"?pick("بخش سند منتخب AvalAI","Excerpt selected by AvalAI"):turn.mode.startsWith("model")?"AvalAI":pick("پاسخ محلی · مدل در دسترس نبود یا پاسخ معتبر نداد","Local fallback · model unavailable or invalid response")}</small>
              {turn.sources.map((s,j)=><a key={j} dir="auto" className="flex items-center gap-1 text-xs underline underline-offset-4 py-1.5" href={s.href}>
                <BookOpen size={14} className="shrink-0"/>{s.title}</a>)}
            </div>
          </div>)}
          {pending && <><p dir="auto">{pending}</p><p role="status">{pick("در حال بررسی منابع…","Checking sources…")}</p></>}
          {error && <p role="alert">{error}</p>}
        </div>
        <form className="px-3 py-3 border-t border-[var(--soul-border)]" onSubmit={e=>{e.preventDefault();send(text);}}>
          <p className="text-[11px] leading-5 text-fg-2 mb-2">{pick("پرسش جاری و قبلی ممکن است برای AvalAI ارسال شوند. اطلاعات شخصی یا محرمانه ننویسید. پاسخ را با منبع بررسی کنید.","Your current and previous questions may go to AvalAI. Omit sensitive data. Check cited sources.")}</p>
          <div className="flex gap-2">
            <input dir="auto" maxLength={600} disabled={!!pending} placeholder={pick("سؤالتان را بنویسید…","Ask a question…")} aria-label={pick("سؤال","Question")} value={text}
              onChange={e=>setText(e.target.value)} className="min-w-0 flex-1 bg-[var(--soul-surface)] px-3 rounded-xl text-base"/>
            <button type="submit" disabled={!text.trim() || !!pending} aria-label={pick("ارسال","Send")} className="w-11 h-11 flex justify-center items-center rounded-xl bg-primary text-white disabled:opacity-50"><Send size={18} className="rtl:-scale-x-100"/></button>
          </div>
        </form>
      </div>
    </dialog>
  </>;
}
