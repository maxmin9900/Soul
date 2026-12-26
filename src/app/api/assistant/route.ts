import {workspace} from "@/lib/workspace-ai";
import {workspaceAdvice} from "@/server/ai/workspace";
import { Prisma } from "@prisma/client";
import { getSession } from "@/server/auth";
import { db } from "@/server/db";
import { allowed } from "@/server/avalai";
import { sensitive } from "@/lib/ai-core";
import { languageSwitch } from "@/lib/conversation";
import { ask } from "@/server/assistant";

function reply(status: number, data: unknown = {}) {
  return Response.json(data,{status,headers:{"Cache-Control":"private, no-store"}});
}

async function handle(request: Request) {
  const h=request.headers,origin=h.get("origin"),host=h.get("host");
  if(h.get("x-soul-assistant")!=="1" || (h.has("sec-fetch-site")&&h.get("sec-fetch-site")!=="same-origin")
    || (request.method!=="GET" && (!origin||!host||!URL.canParse(origin)||![new URL(origin).host,new URL(origin).hostname].includes(host)))) return reply(403);
  const user=await getSession();
  if(!user) return reply(401);
  // Reject a stale tab after sign-in as a different account. Only the session grants access.
  if(h.get("x-soul-account")!==user.userId) return reply(403);
  const owner={ownerId:user.userId,scope:JSON.stringify([user.role,user.departmentId,user.employeeId])};
  const params=new URL(request.url).searchParams;
  const id=params.get("chat");
  if(id!==null&&!/^[a-z0-9]{10,40}$/.test(id)) return reply(400);
  const where={...owner,id:id??undefined};
  if(request.method==="DELETE"){
    if(!id) return reply(400);
    const result=await db.assistantChat.deleteMany({where});
    return reply(result.count?200:404);
  }
  if(request.method==="GET"){
    const offset=Number(params.get("offset")??0);
    if(!Number.isInteger(offset)||offset<0||offset>10000000) return reply(400);
    if(!id){
      const chats=await db.assistantChat.findMany({where:owner,orderBy:[{updatedAt:"desc"},{id:"desc"}],
        select:{id:true,title:true,updatedAt:true},skip:offset,take:21});
      return reply(200,{chats:chats.slice(0,20),more:chats.length>20});
    }
    const before=Number(params.get("before")??2147483647);
    if(!Number.isInteger(before)||before<1||before>2147483647) return reply(400);
    const chat=await db.assistantChat.findFirst({where,select:{turns:{
      where:{id:{lt:before}},orderBy:{id:"desc"},take:21
    }}});
    if(!chat) return reply(404);
    return reply(200,{turns:chat.turns.slice(0,20).reverse(),more:chat.turns.length>20});
  }
  if(!h.get("content-type")?.startsWith("application/json")||Number(h.get("content-length"))>9000) return reply(400);
  const data=await request.json().catch(()=>null);
  const area=workspace(data?.area,user.role);
  if(data?.area!==undefined&&!area) return reply(403);
  const question=area?area[data.locale==="en"?2:1]:typeof data?.question==="string"?data.question.trim():"";
  if(!question||question.length>600) return reply(400);
  if(!allowed("assistant:"+user.userId,15)) return reply(429);
  if(sensitive.test(question)) return reply(422);
  const chat=id?await db.assistantChat.findFirst({where,select:{turns:{
    orderBy:{id:"desc"},take:20,select:{question:true,mode:true}
  }}}):null;
  if(id&&!chat) return reply(404);
  const turns=chat?.turns??[];
  const previous=turns.find(t=>!languageSwitch(t.question)&&!t.mode.endsWith("social"))?.question??turns[0]?.question??"";
  const result=area?await workspaceAdvice(user,area[0],data.locale==="en"):await ask(user,question,previous,data.locale==="en");
  const turn={question,language:data.locale==="en"?"en":"fa",answer:result.answer.replace(/avalai/gi,"Soul AI"),
    mode:result.mode,sources:result.sources};
  const nested={turns:{create:turn}};
  const select={id:true,turns:{where:{question},orderBy:{id:"desc" as const},take:1}};
  try {
    const saved=id?await db.assistantChat.update({where:{...owner,id},data:{...nested,updatedAt:new Date()},select})
      :await db.assistantChat.create({data:{...owner,title:Array.from(question).slice(0,72).join(""),...nested},select});
    return reply(200,{...saved.turns[0],chatId:saved.id});
  } catch(e) {
    if(e instanceof Prisma.PrismaClientKnownRequestError&&e.code==="P2025") return reply(404);
    throw e;
  }
}

export {handle as GET, handle as POST, handle as DELETE};
