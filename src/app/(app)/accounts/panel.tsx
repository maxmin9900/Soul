"use client";
import {useRouter} from "next/navigation";
import {useState} from "react";

type Action="password"|"create"|"enable"|"disable"|"revoke"|"issue";
export type Row={name:string,email:string,id:string,actions:Action[],ticket?:string,phone?:string};
export default function Panel({fa,admin,rows,self}:{fa:boolean,admin:boolean,rows:Row[],self:Row}){
  const t=(a:string,b:string)=>fa?a:b;
  const [query,search]=useState("");
  const [selected,select]=useState<{row:Row,action:Action}|null>(null);
  const [busy,setBusy]=useState(false);
  const [notice,setNotice]=useState("");
  const [secret,setSecret]=useState("");
  const router=useRouter();
  const labels={password:t("تغییر رمز و خروج از همه مرورگرها","Change password and sign out everywhere on web"),
    create:t("ساخت حساب کارمند","Create employee account"),enable:t("فعال‌سازی","Activate"),disable:t("تعلیق","Suspend"),
    revoke:t("بستن نشست‌های وب","End web sessions"),issue:t("صدور کد","Issue code")};
  const button="rounded-xl px-3 py-2 text-sm border border-current disabled:opacity-50";
  const field="rounded-xl border p-3 w-full bg-transparent";
  async function submit(event:React.FormEvent<HTMLFormElement>){
    event.preventDefault();
    if(!selected || busy) return;
    const {row,action}=selected;
    const data=new FormData(event.currentTarget);
    if(action==="password" && data.get("next")!==data.get("repeat")) return setNotice(t("تکرار رمز یکسان نیست","Passwords differ"));
    setBusy(true);setNotice("");
    try{
      const response=await fetch("/api/accounts",{method:"POST",headers:{"Content-Type":"application/json","X-Soul-Accounts":"1"},
        body:JSON.stringify({id:row.id,email:row.email,phone:row.phone,ticket:row.ticket,action,
          password:data.get("password"),next:data.get("next"),checked:data.has("checked")})});
      if(response.status===401 || (response.ok && action==="password")) return location.replace("/login");
      if(!response.ok){
        setNotice(response.status===409?t("اطلاعات تغییر کرده یا ایمیل تکراری است. صفحه را تازه کنید.","Conflict or duplicate email. Refresh the list."):
          response.status===429?t("یک دقیقه صبر کنید.","Wait one minute."):t("رمز، دسترسی و شرایط عملیات را بررسی کنید.","Check your password, permissions and requirements."));
        return;
      }
      const result=await response.json();
      setSecret(result.initial||result.code||"");
      setNotice(result.initial?t("رمز اولیه را محرمانه تحویل دهید و بخواهید آن را تغییر دهد. فقط یک بار نمایش داده می‌شود.","Deliver this initial password privately and ask them to change it. Shown once."):
        result.code?t("کد را حضوری تحویل دهید. اعتبار از زمان صدور ۵ دقیقه است.","Deliver in person. Valid for five minutes from issue."):t("انجام شد.","Done."));
      if(!result.initial && !result.code) select(null);
      router.refresh();
    }catch{setNotice(t("اتصال را بررسی کنید.","Check your connection."));}
    finally{setBusy(false);}
  }
  return <section className="overflow-y-auto p-4 sm:p-7">
    <div className="mx-auto max-w-4xl grid gap-4">
      <h1 className="text-xl font-bold">{t("حساب و امنیت","Account security")}</h1>
      {selected?<article className="soul-card p-5 grid gap-4">
        <h2 className="font-bold">{labels[selected.action]} · {selected.row.name}</h2>
        <bdi className="break-all">{selected.row.email} {selected.row.phone}</bdi>
        {secret?<code dir="ltr" className="text-xl break-all select-all">{secret}</code>:
        <form onSubmit={submit} className="grid gap-4">
          {selected.action==="issue" && <label><input type="checkbox" name="checked" required/> {t("هویت فرد و مالکیت شماره را حضوری بررسی کردم.","I checked identity and phone ownership in person.")}</label>}
          <label>{t("رمز فعلی خودتان","Your current password")}<input className={field} name="password" autoComplete="current-password" type="password" required/></label>
          {selected.action==="password" && <>
            <label>{t("رمز جدید، ۱۲ تا ۱۲۸ کاراکتر شامل حرف و عدد","New password, 12–128 characters with a letter and digit")}<input className={field} name="next" autoComplete="new-password" type="password" minLength={12} maxLength={128} required/></label>
            <label>{t("تکرار رمز","Repeat password")}<input className={field} name="repeat" autoComplete="new-password" type="password" required/></label>
          </>}
          <button disabled={busy} className={button+" bg-blue-700 text-white"}>{t("تأیید","Confirm")}</button>
        </form>}
        <button className={button} disabled={busy} onClick={()=>{select(null);setSecret("");setNotice("");}}>{t("بازگشت","Back")}</button>
      </article>:<>
        {admin && <div className="grid gap-3">
          <p>{t("درخواست‌های احراز هویت در ابتدای فهرست قرار دارند.","Identity requests appear first.")}</p>
          <div className="flex gap-2"><input className={field} type="search" placeholder={t("نام، ایمیل یا شماره","Name, email or number")} value={query} onChange={e=>search(e.target.value)}/>
          <button className={button} onClick={()=>router.refresh()}>{t("تازه‌سازی","Refresh")}</button></div>
        </div>}
        {notice && <p role="status">{notice}</p>}
        {[self,...rows].filter(r=>[r.name,r.email,r.phone].join(" ").toLowerCase().includes(query.trim().toLowerCase())).map(r=>
          <article key={r.id+r.actions[0]} className="soul-card p-4 flex flex-wrap gap-3 items-center justify-between">
            <div className="min-w-0"><strong>{r.name}</strong><p dir="ltr" className="break-all text-sm">{r.email} {r.phone}</p></div>
            <div className="flex gap-2 flex-wrap">{r.actions.map(action=><button key={action} className={button}
              onClick={()=>{select({row:r,action});setNotice("");}}>{labels[action]}</button>)}
              {!r.actions.length && t("پرونده غیرفعال","Inactive employee")}</div>
          </article>)}
      </>}
      {selected && notice && <p role="status">{notice}</p>}
    </div>
  </section>;
}
