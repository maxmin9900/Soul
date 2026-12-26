import {requireSession} from "@/server/auth";
import {getLocale} from "@/i18n/server";
import {skillBoard} from "@/server/competencies";
import Workspace from "./workspace";
export default async function Skills({searchParams}:{searchParams:Promise<{person?:string,tab?:string}>}){
  const user=await requireSession();
  const {person,tab}=await searchParams;
  const board=await skillBoard(user,typeof person==="string"?person:undefined);
  return <Workspace key={board.detail?.id} first={tab==="plans"||tab==="career"||tab==="matrix"||tab==="framework"?tab:"profile"} board={board} fa={await getLocale()==="fa"}/>;
}
