import {redirect} from "next/navigation";
import {getLocale} from "@/i18n/server";
import {requireSession} from "@/server/auth";
import {managers} from "@/lib/people";
import {people,type Filters} from "@/server/people";
import Dashboard from "./dashboard";
import "./people.css";

export default async function Page({searchParams}:{searchParams:Promise<Filters>}){
  const u=await requireSession();
  if(!managers(u.role))redirect("/");
  const fa=await getLocale()==="fa";
  const board=await people(u,await searchParams,fa);
  if(!board)return <div className="p-8">{fa?"بازه یا واحد مجاز نیست. حداکثر ۳۶۶ روز تا امروز انتخاب کنید.":"Invalid scope or dates. Select up to 366 days ending no later than today."} <a className="underline" href="/analytics">{fa?"بازنشانی":"Reset"}</a></div>;
  return <Dashboard key={JSON.stringify([u.userId,board.filters,fa])} board={board} fa={fa} account={u.userId}/>;
}
