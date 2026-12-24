import { requireSession } from "@/server/auth";
import { getLocale } from "@/i18n/server";
import { growthBoard } from "@/server/growth";
import Growth from "./workspace";

export default async function GrowthPage({searchParams}:{searchParams:Promise<{person?:string}>}) {
  const user=await requireSession();
  const {person}=await searchParams;
  const locale=await getLocale();
  const {roster,detail}=await growthBoard(user,typeof person==="string"?person:undefined);
  const names=(e:{name:string,nameEn:string})=>locale==="fa"?e.name:e.nameEn||e.name;
  const e=detail?.person;
  const r=e?.firstReview;
  return <Growth key={(e?.id??"")+detail?.stage} fa={locale==="fa"}
    people={roster.map(x=>({id:x.id,name:names(x),stage:x.firstReview?.stage??"GOAL"}))}
    detail={detail && e ? {
      id:e.id,name:names(e),role:locale==="fa"?e.position?.title:e.position?.titleEn,
      start:e.startDate?.toISOString(),months:e.probationMonths,
      stage:detail.stage,edit:detail.edit,offline:detail.offline,disabled:e.user?.isActive===false,
      recorded:!!r?.reflectionBy && r.reflectionBy!==e.user?.id,
      values:r?{goal:r.goal,measure:r.measure,due:r.due.toISOString().slice(0,10),reflection:r.reflection,
        feedback:r.feedback,development:r.development,followUp:r.followUp?.toISOString().slice(0,10),outcome:r.outcome}:null
    }:null}/>
}
