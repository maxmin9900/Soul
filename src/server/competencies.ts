import type {Prisma} from "@prisma/client";
import type {SessionUser} from "@/lib/permissions";
import {categories,level,skillKey,suggestions,transition} from "@/lib/competencies";
import {validDay,localDay} from "@/lib/growth";
import {db} from "./db";

function hr(u:SessionUser){return u.role==="CEO"||u.role==="HR_MANAGER";}
function positions(u:SessionUser):Prisma.PositionWhereInput {
  if(hr(u)) return {};
  if(u.role!=="DEPARTMENT_MANAGER" || !u.departmentId) return {id:{in:[]}};
  return {OR:[{team:{departmentId:u.departmentId}},{teamId:null,departmentId:u.departmentId}]};
}
function people(u:SessionUser):Prisma.EmployeeWhereInput{
  return hr(u)?{status:"ACTIVE"}:{status:"ACTIVE",OR:[
    ...(u.employeeId?[{id:u.employeeId}]:[]),{position:{is:positions(u)}}]};
}
const iso=(d:Date)=>d.toISOString().slice(0,10);
export async function skillBoard(u:SessionUser,selected?:string){
  const [catalog,jobs,staff,editable]=await Promise.all([
    db.competency.findMany({orderBy:{label:"asc"}}),
    db.position.findMany({select:{id:true,title:true,titleEn:true,requirements:true,
      department:{select:{name:true,nameEn:true}},team:{select:{name:true,nameEn:true}}},
      orderBy:{title:"asc"}}),
    db.employee.findMany({where:people(u),orderBy:{name:"asc"},select:{
      id:true,name:true,nameEn:true,positionId:true,skillRatings:{select:{skillId:true,verified:true}}}}),
    db.position.findMany({where:positions(u),select:{id:true}})
  ]);
  const person=staff.find(e=>e.id===(selected||u.employeeId))??(selected?null:staff[0]);
  const canEdit=editable.map(j=>j.id);
  const base={catalog,jobs,staff,canEdit,admin:hr(u)};
  if(!person) return {...base,detail:null};
  const e=await db.employee.findFirst({where:{...people(u),id:person.id},select:{
    id:true,positionId:true,skillRatings:true,careerTarget:true,
    user:{select:{isActive:true}},firstReview:{select:{feedback:true,development:true,followUp:true}},
    learningPlans:{orderBy:{updatedAt:"desc"}},
    onboardingLinks:{where:{candidateId:{not:null}},orderBy:{createdAt:"desc"},take:1,select:{candidateId:true}}
  }});
  if(!e) return {...base,detail:null};
  const candidateId=e.onboardingLinks[0]?.candidateId;
  const candidate=candidateId?await db.candidate.findFirst({where:{id:candidateId,status:"HIRED"},
    select:{skills:true,request:{select:{jobDescription:{select:{skills:true}},positionId:true}}}}):null;
  const own=e.id===u.employeeId;
  return {...base,detail:{id:e.id,own,review:!own && (hr(u)||canEdit.includes(e.positionId??"")),
    active:e.user?.isActive===true,positionId:e.positionId,
    ratings:e.skillRatings.map(({skillId,selfLevel,selfEvidence,verified,evidence,verifiedAt})=>({
      skillId,selfLevel,selfEvidence,verified,evidence,verifiedAt:verifiedAt?iso(verifiedAt):null})),
    career:e.careerTarget?{...e.careerTarget,due:iso(e.careerTarget.due)}:null,
    plans:e.learningPlans.map(p=>({...p,due:iso(p.due),updatedAt:p.updatedAt.toISOString()})),
    reviewData:e.firstReview?{...e.firstReview,followUp:e.firstReview.followUp?iso(e.firstReview.followUp):null}:null,
    resume:suggestions(candidate?.skills),jd:suggestions(candidate?.request.positionId===e.positionId?candidate?.request.jobDescription?.skills:null)
  }};
}

type Input=Record<string,unknown>;
const text=(v:unknown,max=800)=>typeof v==="string" && v.length<=max?v.trim():"";
function day(v:unknown){
  const d=text(v,10);
  return /^\d{4}-\d{2}-\d{2}$/.test(d) && validDay(d,localDay())?new Date(d):null;
}

export async function saveSkill(u:SessionUser,b:Input){
  const action=text(b.action,24),id=text(b.id,120),skillId=text(b.skillId,120),positionId=text(b.positionId,120);
  return db.$transaction(async tx=>{
    const actor=await tx.user.findUnique({where:{id:u.userId,isActive:true}});
    if(!actor || actor.role!==u.role || actor.employeeId!==u.employeeId || actor.departmentId!==u.departmentId) return 403;
    let entityId=id;
    if(action==="catalog"){
      if(!hr(u)) return 403;
      const label=text(b.label,80),key=skillKey(label),description=text(b.description,500);
      if(!key || !description || !categories.some(x=>x===b.category)) return 422;
      const data={label,key,description,category:String(b.category)};
      const skill=skillId?await tx.competency.update({where:{id:skillId},data}):await tx.competency.create({data});
      entityId=skill.id;
    }else if(action==="requirement"){
      if(!await tx.position.findFirst({where:{AND:[positions(u),{id:positionId}]}})) return 403;
      if(!level(b.level)||!skillId) return 422;
      const where={positionId_skillId:{positionId,skillId}};
      if(b.level===0) await tx.skillRequirement.delete({where});
      else await tx.skillRequirement.upsert({where,create:{positionId,skillId,level:b.level},update:{level:b.level}});
      entityId=positionId;
    }else{
      const e=await tx.employee.findFirst({where:{...people(u),id},select:{positionId:true,
        position:{select:{departmentId:true,team:{select:{departmentId:true}}}},
        user:{select:{id:true,isActive:true}},firstReview:{select:{development:true}}}});
      if(!e) return 403;
      const own=u.employeeId===id,review=!own && (hr(u)||u.role==="DEPARTMENT_MANAGER");
      const departmentId=e.position?.team?.departmentId??e.position?.departmentId;
      const due=day(b.due),evidence=text(b.evidence);
      let title:string,titleEn:string;
      if(action==="career"){
        if(!own&&!review) return 403;
        if(!due || !positionId || positionId===e.positionId || !evidence) return 422;
        const data={positionId,due,motivation:evidence};
        await tx.careerTarget.upsert({where:{employeeId:id},create:{employeeId:id,...data},update:data});
        title="مسیر شغلی به‌روز شد";titleEn="Career target updated";
      }else if(action==="self"||action==="verify"){
        if(action==="self"?!own:!review) return 403;
        if(!level(b.level)||!evidence||!skillId) return 422;
        const data=own?{selfLevel:b.level,selfEvidence:evidence}:
          {verified:b.level,reviewerId:u.userId,verifiedAt:new Date(),evidence};
        await tx.skillRating.upsert({where:{employeeId_skillId:{employeeId:id,skillId}},
          create:{employeeId:id,skillId,...data},update:data});
        title=own?"خودارزیابی مهارت ثبت شد":"سطح مهارت تأیید شد";
        titleEn=own?"Skill self-assessment submitted":"Skill level verified";
      }else if(action==="plan"){
        if(!review && !own) return 403;
        const activity=text(b.activity,1500),measure=text(b.measure);
        if(!due||!level(b.level,1)||!activity||!measure||!skillId) return 422;
        if(b.source==="REVIEW"&&!e.firstReview?.development) return 409;
        if(await tx.learningPlan.findFirst({where:{employeeId:id,skillId,status:{not:"DONE"}}})) return 409;
        const plan=await tx.learningPlan.create({data:{employeeId:id,skillId,target:b.level,activity,measure,due,
          source:b.source==="REVIEW"?"REVIEW":"SKILL"}});
        entityId=plan.id;
        title="برنامه یادگیری ثبت شد";titleEn="Learning plan created";
      }else{
        const plan=await tx.learningPlan.findFirst({where:{id:text(b.planId,120),employeeId:id}});
        if(!plan) return 404;
        const status=transition(plan.status,action,own,review);
        if(!status) return 403;
        if(!evidence) return 422;
        if(b.version!==plan.updatedAt.toISOString()) return 409;
        if(status==="DONE"){
          const rating=await tx.skillRating.findUnique({where:{employeeId_skillId:{employeeId:id,skillId:plan.skillId}}});
          if((rating?.verified??0)<plan.target) return 422;
        }
        await tx.learningPlan.update({where:{id:plan.id,updatedAt:plan.updatedAt},data:{
          status,...(own?{result:evidence}:{feedback:evidence})}});
        entityId=plan.id;
        title=own?"نتیجه یادگیری آماده بررسی است":status==="DONE"?"برنامه یادگیری تأیید شد":"برنامه نیازمند اصلاح است";
        titleEn=own?"Learning outcome ready for review":status==="DONE"?"Learning plan completed":"Learning plan needs revision";
      }
      const recipients=own?await tx.user.findMany({where:{isActive:true,OR:[{role:{in:["HR_MANAGER","CEO"]}},
        ...(departmentId?[{role:"DEPARTMENT_MANAGER",departmentId}]:[])]},select:{id:true}}):e.user?.isActive?[e.user]:[];
      const tab=action==="career"?"career":action==="self"||action==="verify"?"profile":"plans";
      const notes=recipients.filter(r=>r.id!==u.userId).map(r=>({userId:r.id,title,titleEn,link:"/skills?person="+id+"&tab="+tab}));
      if(notes.length) await tx.notification.createMany({data:notes});
    }
    await tx.auditLog.create({data:{actorId:u.userId,action:"skills."+action,entityType:"Competency",entityId,
      details:JSON.stringify({skillId,positionId})}});
    return 200;
  },{isolationLevel:"Serializable"});
}
