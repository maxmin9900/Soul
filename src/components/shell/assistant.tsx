"use client";
import { useRef, useState, useEffect } from "react";
import { Sparkles, Send, History, Plus, Trash2, X, BookOpen } from "lucide-react";
import {usePathname} from "next/navigation";
import {workspace} from "@/lib/workspace-ai";
import { useLocale } from "@/i18n/client";
import { chatLanguage } from "@/lib/conversation";
import { can, type Role } from "@/lib/permissions";

type Chat = {id:string;title:string;updatedAt:string};
type Turn = { id:number; createdAt:string; question:string; answer:string; mode:string; language:"fa"|"en"; sources:{title:string;href:string}[] };

export function Assistant({role,userId}: {role:Role; userId:string}) {
  const {pick,locale} = useLocale();
  const dialog = useRef<HTMLDialogElement>(null);
  const history = useRef<HTMLDivElement>(null);
  const [turns,setTurns] = useState<Turn[]>([]);
  const [pending,setPending] = useState("");
  const [text,setText] = useState("");
  const [error,setError] = useState("");
  const [chat,setChat]=useState("");
  const [listing,setListing]=useState(false);
  const [chats,setChats]=useState<Chat[]>([]);
  const [more,setMore]=useState(false);
  const [older,setOlder]=useState(false);
  const [loading,setLoading]=useState(false);
  const restoreHeight=useRef(0);
  const headers={"X-Soul-Assistant":"1","X-Soul-Account":userId};
  const date=(stamp:string)=>new Date(stamp).toLocaleString(locale==="fa"?"fa-IR":"en-US",{dateStyle:"medium",timeStyle:"short"});
  const area=workspace(usePathname(),role);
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
    if(box) box.scrollTop = listing?0:box.scrollHeight-restoreHeight.current;
    restoreHeight.current=0;
  },[turns,pending,error,listing]);

  function fresh(){
    setChat("");setTurns([]);setOlder(false);setError("");setText("");setListing(false);
  }
  async function load(id="",next=false,remove=false){
    if(loading||pending) return;
    if(remove&&!window.confirm(pick("این گفتگو برای همیشه حذف شود؟","Permanently delete this chat?"))) return;
    setLoading(true);setError("");
    try{
      const params=new URLSearchParams();
      if(id) params.set("chat",id);
      if(next) params.set(id?"before":"offset",String(id?turns[0].id:chats.length));
      const response=await fetch("/api/assistant?"+params,{headers,method:remove?"DELETE":"GET",cache:"no-store"});
      if(!response.ok) throw Error();
      const data=await response.json();
      if(remove){
        if(chat===id) fresh();
        setChats(items=>items.filter(c=>c.id!==id));
      }else if(id){
        if(next) restoreHeight.current=history.current?.scrollHeight??0;
        setTurns(next?[...data.turns,...turns]:data.turns);
        setOlder(data.more);setChat(id);setText("");setListing(false);
      }else{
        setChats(next?[...chats,...data.chats]:data.chats);
        setMore(data.more);setListing(true);
      }
    }catch{setError(pick("دسترسی به گفتگو ممکن نشد. صفحه را تازه کنید.","Cannot access chat. Refresh the page."));}
    finally{setLoading(false);}
  }

  async function send(question:string,context?:string) {
    if(loading || pending || !question.trim()) return;
    const lang = context?locale:chatLanguage(question,locale);
    const message = (fa:string,en:string)=>lang==="en" ? en : fa;
    setError(""); setPending(question); setText("");
    try {
      const response = await fetch("/api/assistant"+(chat?"?chat="+chat:""),{method:"POST",headers:{...headers,"Content-Type":"application/json"},
        body:JSON.stringify({question,locale:lang,area:context})});
      if(!response.ok) {
        setError(response.status===422 ? message("اطلاعات شخصی، شماره‌ها و کلیدها را حذف کنید.","Remove private numbers, email and keys.") :
          response.status===429 ? message("یک دقیقه دیگر تلاش کنید.","Try again in a minute.") :
          message("ارسال انجام نشد. دوباره تلاش کنید.","Unable to send. Please retry."));
        setText(question);
        return;
      }
      const result = await response.json();
      setChat(result.chatId);setTurns(prev=>[...prev,result]);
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
          <button type="button" className="p-2" aria-label={pick("بستن دستیار","Close assistant")} onClick={()=>dialog.current?.close()}><X size={20}/></button>
        </div>
        <div className="flex items-center gap-3 px-4 py-2 text-xs border-b border-[var(--soul-border)]">
          <button type="button" disabled={loading||!!pending} className="flex items-center gap-1 py-1" onClick={fresh}><Plus size={16}/>{pick("گفتگوی جدید","New chat")}</button>
          <button type="button" disabled={loading||!!pending} className="flex items-center gap-1 py-1" onClick={()=>listing?setListing(false):load()}><History size={16}/>{listing?pick("بازگشت","Back"):pick("تاریخچه","History")}</button>
          {chat&&!listing&&<button type="button" className="ms-auto p-1" disabled={loading||!!pending} aria-label={pick("حذف گفتگو","Delete chat")} onClick={()=>load(chat,false,true)}><Trash2 size={17}/></button>}
        </div>
        {!listing&&area&&<button type="button" disabled={loading||!!pending||!!text.trim()}
          className="mx-3 my-2 p-2 flex items-center gap-2 text-start rounded-xl border border-[var(--soul-border)] bg-[var(--soul-surface)] hover:bg-[var(--soul-surface-hover)] disabled:opacity-50"
          onClick={()=>send(pick(area[1],area[2]),area[0])}>
          <Sparkles size={17} aria-hidden className="shrink-0"/>
          <span><strong className="block text-xs">{pick(area[1],area[2])}</strong>
          <span className="text-xs text-fg-2">{pick("وضعیت فعلی و پیشنهاد دستیار","Live status and suggested next steps")}</span></span>
        </button>}
        {loading&&<p role="status" className="px-4">{pick("در حال دریافت…","Loading…")}</p>}
        <div ref={history} role="log" className="flex-1 overflow-y-auto min-h-0 p-4 space-y-4 leading-7 break-words">
          {listing?<section>
            <h3 className="font-semibold">{pick("گفتگوهای من","My chats")}</h3>
            {!chats.length&&<p>{pick("هنوز گفتگویی ذخیره نشده است.","No saved chats yet.")}</p>}
            {chats.map(c=><div key={c.id} className="flex gap-2 items-center border-b border-[var(--soul-border)]">
              <button type="button" disabled={loading} onClick={()=>load(c.id)} className="text-start flex-1 min-w-0 py-3 hover:underline">
                <span dir="auto" className="block truncate">{c.title}</span>
                <time className="text-xs text-fg-2" dateTime={c.updatedAt}>{date(c.updatedAt)}</time>
              </button>
              <button type="button" disabled={loading} className="p-3" aria-label={pick("حذف گفتگو","Delete chat")+" "+c.title} onClick={()=>load(c.id,false,true)}><Trash2 size={16}/></button>
            </div>)}
            {more&&<button type="button" className="underline py-3" disabled={loading} onClick={()=>load("",true)}>{pick("گفتگوهای بیشتر","More chats")}</button>}
          </section>:<>
          {older&&<button type="button" className="underline" disabled={loading||!!pending} onClick={()=>load(chat,true)}>{pick("پیام‌های قدیمی‌تر","Earlier messages")}</button>}
          {!turns.length&&<>
          <p>{pick("در کدام بخش به کمک نیاز دارید؟ از راهنمای سامانه و اسناد در دسترس شما پاسخ می‌دهم.","Ask about Soul features or your available documents.")}</p>
          {can(role,"ws.talent") && <p className="text-xs text-fg-2">{pick("برای پیگیری جذب، کد درخواست را بنویسید. مثلاً HR-024","For hiring status, enter a request code such as HR-024.")}</p>}
          <div className="flex flex-wrap gap-2">
            {suggestions.map(q=><button type="button" key={q} className="text-start rounded-xl text-xs px-3 py-2 leading-6 border border-[var(--soul-border)] hover:bg-[var(--soul-surface-hover)]" disabled={loading||!!pending} onClick={()=>send(q)}>{q}</button>)}
          </div>
          </>}
          {turns.map(turn=><div key={turn.id} className="space-y-3">
            <time className="block text-center text-xs text-fg-2" dateTime={turn.createdAt}>{date(turn.createdAt)}</time>
            <p dir="auto" className="ms-auto w-fit max-w-[90%] bg-primary text-white rounded-xl py-1.5 px-3">{turn.question}</p>
            <div className="rounded-xl p-3 bg-[var(--soul-surface)]">
              <p lang={turn.language} dir="auto" className="whitespace-pre-line">{turn.answer}</p>
              <small className="text-fg-2 block my-1">{turn.mode==="workspace-local"?pick("دادهٔ زنده و پیشنهاد محلی","Live data and local suggestion"):turn.mode==="model-live"?pick("Soul AI و داده زنده سامانه","Soul AI + live data"):turn.mode==="model-excerpt"?pick("بخش منتخب سند","Selected excerpt"):turn.mode.startsWith("model")?"Soul AI":pick("پاسخ محلی · مدل در دسترس نبود یا پاسخ معتبر نداد","Local fallback · model unavailable or invalid response")}</small>
              {turn.sources.map((s,j)=><a key={j} dir="auto" className="flex items-center gap-1 text-xs underline underline-offset-4 py-1.5" href={s.href}>
                <BookOpen size={14} className="shrink-0"/>{s.title}</a>)}
            </div>
          </div>)}
          {pending && <><p dir="auto">{pending}</p><p role="status">{pick("در حال بررسی منابع…","Checking sources…")}</p></>}
          </>}
          {error && <p role="alert">{error}</p>}
        </div>
        {!listing&&<form className="px-3 py-3 border-t border-[var(--soul-border)]" onSubmit={e=>{e.preventDefault();send(text);}}>
          <p className="text-[11px] leading-5 text-fg-2 mb-2">{pick("گفتگو در حساب شما ذخیره می‌شود. پرسش جاری و قبلی ممکن است به سرویس ابری ارسال شوند. اطلاعات محرمانه وارد نکنید.","Chats are saved to your account. Current and previous questions may go to a cloud service. Omit sensitive information.")}</p>
          <div className="flex gap-2">
            <input dir="auto" maxLength={600} disabled={loading||!!pending} placeholder={pick("سؤالتان را بنویسید…","Ask a question…")} aria-label={pick("سؤال","Question")} value={text}
              onChange={e=>setText(e.target.value)} className="min-w-0 flex-1 bg-[var(--soul-surface)] px-3 rounded-xl text-base"/>
            <button type="submit" disabled={loading||!text.trim() || !!pending} aria-label={pick("ارسال","Send")} className="w-11 h-11 flex justify-center items-center rounded-xl bg-primary text-white disabled:opacity-50"><Send size={18} className="rtl:-scale-x-100"/></button>
          </div>
        </form>}
      </div>
    </dialog>
  </>;
}
