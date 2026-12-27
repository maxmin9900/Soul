"use client";

import {useEffect,useRef,useState,type InputHTMLAttributes} from "react";
import {createPortal} from "react-dom";
import {CalendarDays,ChevronLeft,ChevronRight} from "lucide-react";
import {useLocale} from "@/i18n/client";
import {fromJalali,toJalali,iranianWeekday,tehranDay,jalaliMonthLength,JALALI_MONTHS,JALALI_WEEKDAYS} from "@/lib/jalali";

type Props=InputHTMLAttributes<HTMLInputElement>;
const iso=(date:Date)=>date.toISOString().slice(0,10);

export function DateField(props:Props){
  const {locale}=useLocale();
  if(locale!=="fa")return <input {...props} type="date"/>;
  return <SolarField {...props}/>;
}

function SolarField(props:Props){
  const {num}=useLocale();
  const native=useRef<HTMLInputElement>(null);
  const dialog=useRef<HTMLDialogElement>(null);
  const [saved,setSaved]=useState(String(props.defaultValue??""));
  const [error,setError]=useState(false);
  const [open,setOpen]=useState(false);
  const value=String(props.value??saved);
  const selected=value?toJalali(new Date(value)):null;
  const [page,setPage]=useState({jy:1400,jm:1});
  const {jy,jm}=page;
  const min=String(props.min||"1800-01-01"),max=String(props.max||"2200-12-31");
  const first=toJalali(new Date(min)),last=toJalali(new Date(max));
  const allowed=(date:string)=>date>=min&&date<=max;
  useEffect(()=>{
    const form=native.current?.form;
    const reset=()=>{setSaved(String(props.defaultValue??""));setError(false)};
    form?.addEventListener("reset",reset);
    return ()=>form?.removeEventListener("reset",reset);
  },[props.defaultValue]);
  useEffect(()=>{if(open)dialog.current?.showModal()},[open]);
  function show(){
    const today=iso(tehranDay());
    const d=value||today;
    setPage(toJalali(new Date(d<min?min:d>max?max:d)));
    setOpen(true);
  }
  function choose(day:string){
    const input=native.current!;
    // Preserve the original date control and its form events, ISO payload and validation.
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value")!.set!.call(input,day);
    input.dispatchEvent(new Event("input",{bubbles:true}));
    setSaved(day);setError(false);dialog.current?.close();
  }
  function shift(by:number){
    const index=jm-1+by;
    setPage({jy:jy+Math.floor(index/12),jm:(index+12)%12+1});
  }
  const bad=error||props["aria-invalid"]===true||props["aria-invalid"]==="true";
  return <span className="relative block min-w-0 w-full">
    <input {...props} id={undefined} ref={native} type="date" tabIndex={-1} aria-hidden
      style={{position:"absolute",height:1,width:1,opacity:0,pointerEvents:"none",padding:0,border:0}}
      onFocus={()=>native.current?.parentElement?.querySelector("button")?.focus()} onInvalid={e=>{e.preventDefault();setError(true);props.onInvalid?.(e)}}/>
    <button type="button" dir="rtl" id={props.id} disabled={props.disabled} onClick={show}
      className={props.className||"soul-input"} aria-haspopup="dialog" aria-invalid={bad}
      aria-label={props["aria-label"]} style={{...props.style,display:"flex",alignItems:"center",justifyContent:"space-between",gap:6,width:"100%",minWidth:0,outline:bad?"2px solid #dc3545":undefined}}>
      <span>{selected?num(selected.jd)+" "+JALALI_MONTHS[selected.jm-1]+" "+num(selected.jy):"انتخاب تاریخ"}</span>
      <CalendarDays size={16} aria-hidden/>
    </button>
    {error&&<small role="alert" className="soul-field-error">یک تاریخ مجاز انتخاب کنید.</small>}
    {open&&createPortal(<dialog ref={dialog} dir="rtl" lang="fa" aria-label="تقویم شمسی"
      onKeyDown={e=>e.stopPropagation()} onClose={()=>setOpen(false)} onClick={e=>{e.stopPropagation();if(e.target===e.currentTarget)dialog.current?.close()}}
      style={{margin:"auto",width:"min(94vw,22rem)",maxHeight:"90dvh",padding:0,border:"1px solid var(--soul-border-strong)",borderRadius:16,backgroundColor:"var(--soul-elevated, #fff)",boxShadow:"0 18px 64px rgba(0,0,0,.36)",color:"var(--soul-text)"}} className="soul-calendar">
      <div className="space-y-3 p-4 text-sm">
        <div className="flex items-center justify-between gap-1">
          <button type="button" className="p-2 disabled:opacity-30" aria-label="ماه قبل" disabled={jy===first.jy&&jm<=first.jm} onClick={()=>shift(-1)}><ChevronRight size={18}/></button>
          <select className="rounded-lg bg-elevated p-2" aria-label="ماه" value={jm} onChange={e=>setPage({jy,jm:+e.target.value})}>
            {JALALI_MONTHS.map((m,i)=><option key={m} disabled={(jy===first.jy&&i+1<first.jm)||(jy===last.jy&&i+1>last.jm)} value={i+1}>{m}</option>)}
          </select>
          <select className="rounded-lg bg-elevated p-2" aria-label="سال" value={jy} onChange={e=>{
            const y=+e.target.value;
            setPage({jy:y,jm:y===first.jy&&jm<first.jm?first.jm:y===last.jy&&jm>last.jm?last.jm:jm});
          }}>
            {Array.from({length:last.jy-first.jy+1},(_,i)=>last.jy-i).map(y=><option key={y} value={y}>{num(y)}</option>)}
          </select>
          <button type="button" className="p-2 disabled:opacity-30" aria-label="ماه بعد" disabled={jy===last.jy&&jm>=last.jm} onClick={()=>shift(1)}><ChevronLeft size={18}/></button>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center">
          {JALALI_WEEKDAYS.map(w=><span key={w} title={w} className="py-1 text-xs text-fg-2">{w[0]}</span>)}
          {Array.from({length:iranianWeekday(fromJalali(jy,jm,1))},(_,i)=><span key={"s"+i}/>)}
          {Array.from({length:jalaliMonthLength(jy,jm)},(_,i)=>{
            const date=iso(fromJalali(jy,jm,i+1));
            return <button key={date} type="button" aria-pressed={date===value} disabled={!allowed(date)}
              className="h-9 rounded-lg hover:bg-primary/10 disabled:opacity-25 aria-pressed:bg-primary aria-pressed:text-white" onClick={()=>choose(date)}>{num(i+1)}</button>
          })}
        </div>
        <div className="flex justify-between">
          <button className="p-2" type="button" onClick={()=>dialog.current?.close()}>انصراف</button>
          {!props.required&&<button className="p-2" type="button" onClick={()=>choose("")}>پاک کردن</button>}
          {allowed(iso(tehranDay()))&&<button className="p-2 text-primary" type="button" onClick={()=>choose(iso(tehranDay()))}>امروز</button>}
        </div>
      </div>
    </dialog>,document.body)}
  </span>;
}
