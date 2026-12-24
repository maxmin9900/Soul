"use client";
import {useState} from "react";
export default function Invite({token,fa}:{token:string,fa:boolean}){
  const [url,setUrl]=useState("");
  const [copied,setCopied]=useState(false);
  return <div className="grid gap-2 text-sm">
    <button className="underline text-start" onClick={async()=>{
      const value=location.origin+"/welcome/"+encodeURIComponent(token);
      setUrl(value);
      try{await navigator.clipboard.writeText(value);setCopied(true);}catch{setCopied(false);}
    }}>{fa?"نمایش و کپی لینک محرمانه":"Reveal and copy private link"}</button>
    {url && <><input dir="ltr" readOnly aria-label="URL" className="w-full min-w-0 p-2 border rounded-lg bg-transparent" onFocus={e=>e.target.select()} value={url}/>
    <p role="status">{copied?(fa?"کپی شد.":"Copied."):(fa?"متن را انتخاب و کپی کنید.":"Select and copy the URL.")} {fa?"فقط به خود کارمند تحویل دهید.":"Share only with the employee."}</p></>}
  </div>;
}
