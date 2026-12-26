"use client";
import {useState} from "react";
type Draft={activity:string,measure:string,target:number,mode:string,delta:number|null,rating:number|null};
export default function Coach({id,skillId,fa,apply}:{id:string,skillId:string,fa:boolean,apply:(draft:Draft)=>void}){
  const t=(a:string,b:string)=>fa?a:b;
  const [busy,wait]=useState(false),[draft,show]=useState<Draft>(),[error,setError]=useState(false);
  async function generate(){
    wait(true);setError(false);
    try{
      const r=await fetch("/api/ai",{method:"POST",headers:{"Content-Type":"application/json","X-Soul-AI":"1"},
        body:JSON.stringify({action:"coach",id,skillId,locale:fa?"fa":"en"})});
      if(!r.ok) throw Error();
      show(await r.json());
    }catch{setError(true);}finally{wait(false);}
  }
  return <div className="grid gap-2">
    <button type="button" disabled={busy} onClick={generate}>{busy?t("در حال آماده‌سازی…","Preparing…"):t("✦ پیشنهاد تمرین چهار هفته‌ای","✦ Suggest four weeks of practice")}</button>
    <small>{t("در حالت ابری فقط نام و دسته مهارت، سطح و هدف به مدل ارسال می‌شوند.","Cloud mode sends the skill name, category, level and target only.")}</small>
    {error&&<p role="alert">{t("پیشنهاد آماده نشد. کمی بعد دوباره تلاش کنید.","Suggestion unavailable. Retry shortly.")}</p>}
    {draft&&<div className="rounded-xl p-4 bg-[var(--soul-elevated)] space-y-3">
      <strong>{draft.mode==="model"?t("پیش‌نویس مدل","Model draft"):t("الگوی محلی","Local template")}</strong>
      <p>{t("سطح فعلی","Current")} {draft.rating??"—"} · {t("فاصله تا نیاز شغلی","Gap")} {draft.delta??"—"} · {t("هدف پیشنهادی","Suggested target")} {draft.target}</p>
      <p className="whitespace-pre-line">{draft.activity}</p><p>{draft.measure}</p>
      <button type="button" onClick={()=>apply(draft)}>{t("جایگزینی متن تمرین و معیار در فرم","Replace activity and measure in form")}</button>
    </div>}
  </div>;
}
