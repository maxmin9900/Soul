"use client";
import {useRouter} from "next/navigation";
import {useState} from "react";
import type {AiPolicy} from "@prisma/client";

export default function Settings({config,fa,model,configured}:{config:AiPolicy,fa:boolean,model:string,configured:boolean}){
  const t=(a:string,b:string)=>fa?a:b;
  const router=useRouter();
  const [busy,wait]=useState(false),[message,msg]=useState("");
  return <article>
    <h2>{t("تنظیمات سازمان","Organization settings")}</h2>
    <p>{configured?t("کلید روی سرور تنظیم شده است.","Server key configured."):t("کلید روی سرور تنظیم نشده است.","No key on server.")}</p>
    <small>{t("با خاموش کردن مدل، راهنمای محلی و گزارش‌ها فعال می‌مانند. اسکن ابری به اجازه کاربر و فعال بودن مدل نیاز دارد. تعرفه ورودی و خروجی را با هم وارد کنید یا هر دو را خالی بگذارید.","Turning cloud off preserves local guides and reports. Vision needs separate user consent and cloud access. Provide both prices or leave both blank.")}</small>
    <button type="button" disabled={busy} onClick={async()=>{
      wait(true);msg("");
      try{
        const r=await fetch("/api/ai",{method:"POST",headers:{"Content-Type":"application/json","X-Soul-AI":"1"},
          body:JSON.stringify({action:"probe"})});
        msg(r.ok?t("پاسخ واقعی هوش مصنوعی دریافت شد.","Verified a live response from the cloud AI service."):t("اتصال تأیید نشد. کلید، مدل و سقف مصرف را بررسی کنید.","Not verified. Check key, model and quota."));
        router.refresh();
      }catch{msg(t("اتصال برقرار نشد.","Connection failed."));}
      finally{wait(false);}
    }}>{t("آزمایش واقعی هوش مصنوعی (مصرف توکن)","Test the cloud AI service (uses tokens)")}</button>
    <form onSubmit={async e=>{
      e.preventDefault();if(busy)return;
      const form=e.currentTarget,data=new FormData(form);
      const num=(k:string)=>data.get(k)===""?null:Number(data.get(k));
      wait(true);msg("");
      try{
        const r=await fetch("/api/ai",{method:"POST",headers:{"Content-Type":"application/json","X-Soul-AI":"1"},
          body:JSON.stringify({action:"settings",enabled:data.has("enabled"),password:data.get("password"),model:data.get("model"),
            dailyCalls:num("dailyCalls"),dailyTokens:num("dailyTokens"),inputRate:num("inputRate"),outputRate:num("outputRate")})});
        msg(r.ok?t("تنظیمات ثبت شد.","Saved."):t("رمز، تعرفه‌ها و محدودیت‌ها را بررسی کنید.","Check your password, rates and limits."));
        if(r.ok) router.refresh();
      }catch{msg(t("ارتباط برقرار نشد.","Connection failed."));}
      finally{wait(false);(form.elements.namedItem("password") as HTMLInputElement).value="";}
    }}>
      <label>{t("فعال‌سازی مدل ابری","Enable cloud model")}<input name="enabled" type="checkbox" defaultChecked={config.enabled} style={{width:22}}/></label>
      <label>{t("مدل، خالی برای پیش‌فرض","Model, blank for default")}<input name="model" dir="ltr" maxLength={100} defaultValue={config.model} placeholder={model}/></label>
      <label>{t("سقف درخواست روزانه","Daily call limit")}<input name="dailyCalls" type="number" required min="1" max="100000" defaultValue={config.dailyCalls}/></label>
      <label>{t("بودجه روزانه توکن","Daily token budget")}<input name="dailyTokens" type="number" required min="1" max="100000000" defaultValue={config.dailyTokens}/></label>
      <label>{t("دلار برای میلیون توکن ورودی","USD per million input tokens")}<input name="inputRate" type="number" step="any" min="0" defaultValue={config.inputRate??""}/></label>
      <label>{t("دلار برای میلیون توکن خروجی","USD per million output tokens")}<input name="outputRate" type="number" step="any" min="0" defaultValue={config.outputRate??""}/></label>
      <label>{t("رمز فعلی شما","Your password")}<input required name="password" type="password" autoComplete="current-password"/></label>
      <button disabled={busy}>{t("تأیید و ذخیره","Confirm and save")}</button>
    </form>
    <p role="status">{message}</p>
  </article>;
}
