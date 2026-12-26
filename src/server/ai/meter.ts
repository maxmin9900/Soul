import {db} from "../db";
import {defaults,usage} from "@/lib/ai-core";

export type Feature="analytics"|`workspace:${import("@/lib/workspace-ai").Area}`|"guide"|"coaching"|"growth"|"vision"|"jd"|"resume"|"report"|"documents";
export const dayStart=()=>new Date(new Date().toISOString().slice(0,10)+"T00:00:00.000Z");
export const defaultModel=()=>process.env.AVALAI_MODEL||"gpt-6-luna";
export async function localRun(feature:Feature,actorId:string|null){
  await db.aiRun.create({data:{feature,actorId,model:"local",status:"LOCAL"}}).catch(()=>undefined);
}
export async function reserve(feature:Feature,actorId:string|null,reserved:number){
  return db.$transaction(async tx=>{
    // Serialize reservations across app replicas without holding a lock during inference.
    await tx.$queryRaw`SELECT 1 AS locked FROM pg_advisory_xact_lock(850471)`;
    const config=await tx.aiPolicy.findUnique({where:{id:1}})??defaults;
    if(!config.enabled) return null;
    const totals=await tx.aiRun.aggregate({where:{createdAt:{gte:dayStart()},status:{not:"LOCAL"}},
      _count:true,_sum:{reserved:true}});
    if(totals._count>=config.dailyCalls||(totals._sum.reserved??0)+reserved>config.dailyTokens) return null;
    const model=config.model||defaultModel();
    const run=await tx.aiRun.create({data:{feature,actorId,model,status:"PENDING",reserved}});
    return {run,config};
  });
}
export async function finish(ticket:NonNullable<Awaited<ReturnType<typeof reserve>>>,ok:boolean,raw?:unknown){
  const {run,config}=ticket;
  const measured=usage(raw,config.inputRate,config.outputRate);
  await db.aiRun.update({where:{id:run.id},data:{status:ok?"OK":"ERROR",...measured,
    reserved:measured?measured.inputTokens+measured.outputTokens:run.reserved}});
}
