import {timingSafeEqual} from "node:crypto";
import {generateJD,analyzeResume} from "@/server/ai/gateway";
import {allowed} from "@/server/avalai";

// Internal container only. No arbitrary prompts or user/system messages accepted.
export async function POST(req:Request){
  const secret=process.env.SOUL_AI_BRIDGE;
  const bearer=Buffer.from(req.headers.get("authorization")??"");
  const expected=Buffer.from("Bearer "+secret);
  if(!secret||secret.length<32||bearer.length!==expected.length||!timingSafeEqual(bearer,expected))
    return new Response(null,{status:403});
  if(!allowed("internal:ai",30)) return new Response(null,{status:429});
  const size=Number(req.headers.get("content-length"));
  if(!Number.isInteger(size)||size<1||size>270000) return new Response(null,{status:400});
  const data=await req.json().catch(()=>null);
  const job=data?.jd;
  if(!job||typeof job.jobTitle!=="string"||!job.jobTitle.trim()||job.jobTitle.length>150||
     (job.skills!==undefined&&(!Array.isArray(job.skills)||job.skills.some((s:unknown)=>typeof s!=="string"))))
    return new Response(null,{status:422});
  const opts={headers:{"Cache-Control":"no-store"}};
  if(data.action==="jd") return Response.json(await generateJD(job,null),opts);
  if(data.action==="resume"&&typeof data.resumeText==="string")
    return Response.json(await analyzeResume(data.resumeText,job,null),opts);
  return new Response(null,{status:400});
}
