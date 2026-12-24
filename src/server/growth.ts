import type { Prisma } from "@prisma/client";
import type { SessionUser } from "@/lib/permissions";
import { isReviewer, invalidFields, localDay, type Stage } from "@/lib/growth";
import { db } from "./db";

const select = {
  id:true,name:true,nameEn:true,startDate:true,probationMonths:true,
  position:{select:{title:true,titleEn:true,departmentId:true,team:{select:{departmentId:true}}}},
  user:{select:{id:true,isActive:true}},firstReview:true
} satisfies Prisma.EmployeeSelect;

function scope(u:SessionUser):Prisma.EmployeeWhereInput {
  if (u.role==="HR_MANAGER" || u.role==="CEO") return {status:"ACTIVE"};
  const OR:Prisma.EmployeeWhereInput[] = u.employeeId ? [{id:u.employeeId}] : [];
  if(u.role==="DEPARTMENT_MANAGER" && u.departmentId) {
    OR.push({position:{team:{departmentId:u.departmentId}}},
      {position:{teamId:null,departmentId:u.departmentId}});
  }
  return {status:"ACTIVE",OR};
}

function context(u:SessionUser,e:Prisma.EmployeeGetPayload<{select:typeof select}>) {
  const department=e.position?.team?.departmentId ?? e.position?.departmentId ?? null;
  const reviewer=isReviewer(u,e.id,department);
  const stage=(e.firstReview?.stage ?? "GOAL") as Stage;
  const offline=!e.user;
  const personal=stage==="REFLECT" || stage==="PRACTICE";
  const edit=personal ? (u.employeeId===e.id || (offline && reviewer)) : reviewer && stage!=="DONE";
  return {department,reviewer,stage,offline,edit};
}

export async function growthBoard(u:SessionUser,selected?:string) {
  const roster=await db.employee.findMany({where:scope(u),orderBy:[{name:"asc"},{id:"asc"}],
    select:{id:true,name:true,nameEn:true,firstReview:{select:{stage:true}}}});
  const id=selected ?? roster.find(e=>e.id===u.employeeId)?.id ?? roster[0]?.id;
  const person=id && roster.some(e=>e.id===id) ?
    await db.employee.findFirst({where:{...scope(u),id},select}):null;
  if (!person) return {roster,detail:null};
  const ctx=context(u,person);
  return {roster,detail:{person,...ctx}};
}

export async function saveReview(u:SessionUser,id:string,expected:string,data:Record<string,string>) {
  return db.$transaction(async tx=>{
    const e=await tx.employee.findFirst({where:{...scope(u),id},select});
    if(!e) return {status:403};
    const c=context(u,e);
    if(expected!==c.stage) return {status:409};
    if(!c.edit) return {status:403};
    const today=localDay();
    const earliest=c.stage==="GOAL" && e.startDate && localDay(e.startDate)>today ? localDay(e.startDate) : today;
    const invalid=invalidFields(c.stage,data,earliest);
    if(invalid.length) return {status:422,invalid};
    let next:Stage;
    if(c.stage==="GOAL"){
      next="REFLECT";
      await tx.notification.updateMany({where:{link:"/growth?person="+id,title:"هدف اولین ارزیابی را تعیین کنید",read:false},data:{read:true}});
      await tx.firstReview.create({data:{employeeId:id,goal:data.goal.trim(),measure:data.measure.trim(),due:new Date(data.due),stage:next}});
    }else{
      const change=c.stage==="REFLECT" ? {reflection:data.reflection.trim(),reflectionBy:u.userId} :
        c.stage==="REVIEW" ? {feedback:data.feedback.trim(),development:data.development.trim(),followUp:new Date(data.followUp)} :
        {outcome:data.outcome.trim()};
      next=c.stage==="REFLECT"?"REVIEW":c.stage==="REVIEW"?"PRACTICE":"DONE";
      const r=await tx.firstReview.updateMany({where:{employeeId:id,stage:c.stage},data:{...change,stage:next}});
      if(!r.count) return {status:409};
    }
    await tx.auditLog.create({data:{actorId:u.userId,entityType:"FirstReview",entityId:id,
      action:"growth."+next,details:JSON.stringify({from:c.stage,offline:c.offline})}});
    const notifyManagers=next==="REVIEW" || next==="DONE";
    const recipients=notifyManagers ? await tx.user.findMany({where:{isActive:true,OR:[
      {role:{in:["CEO","HR_MANAGER"]}},...(c.department?[{role:"DEPARTMENT_MANAGER",departmentId:c.department}]:[])
    ]},select:{id:true,employeeId:true}}) : e.user?.isActive ? [e.user] : [];
    const titles={
      REFLECT:["هدف ارزیابی شما ثبت شد","Your review goal is ready"],
      REVIEW:["خودارزیابی آمادهٔ بررسی است","Reflection ready for review"],
      PRACTICE:["برنامهٔ رشد شما ثبت شد","Your development plan is ready"],
      DONE:["نتیجهٔ برنامهٔ رشد ثبت شد","Development outcome recorded"]
    };
    const [title,titleEn]=titles[next];
    const notes=recipients.filter(r=>r.id!==u.userId && (!notifyManagers || r.id!==e.user?.id))
      .map(r=>({userId:r.id,title,titleEn,link:"/growth?person="+encodeURIComponent(id)}));
    if(notes.length) await tx.notification.createMany({data:notes});
    return {status:200};
  },{isolationLevel:"Serializable"});
}
