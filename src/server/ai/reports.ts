import type {Prisma} from "@prisma/client";
import type {SessionUser} from "@/lib/permissions";
import {can,departmentScope} from "@/lib/permissions";
import {gap} from "@/lib/competencies";
import {localDay} from "@/lib/growth";
import {intent} from "@/lib/ai-core";
import {db} from "../db";

export async function report(u:SessionUser,q:string,en:boolean){
  const key=intent(q);
  if(!key) return null;
  const t=(fa:string,english:string)=>en?english:fa;
  const all=u.role==="CEO"||u.role==="HR_MANAGER";
  const dept=departmentScope(u);
  const personal=/\b(my|mine)\b|خودم|من($|\s|[؟?])/i.test(q) && !/تیم|واحد|team|department/i.test(q);
  const denied={mode:"live",answer:t("دامنهٔ حساب شما این گزارش را پوشش نمی‌دهد.","This report is outside your access scope."),sources:[]};
  const team=!!dept||all;
  const scope:Prisma.EmployeeWhereInput=dept?{position:{is:{OR:[
    {team:{departmentId:dept}},{teamId:null,departmentId:dept}]}}}:all?{}:{id:{in:[]}};
  const active={...scope,status:"ACTIVE"};
  const title=t(dept?"واحد شما":"کل سازمان",dept?"Your department":"Organization");
  const out=(answer:string,href:string,label:string)=>({mode:"live",answer,sources:[{href,title:label}]});
  if(key==="headcount"){
    if(!team) return denied;
    const count=await db.employee.count({where:active});
    return out(title+" · "+t("کارکنان فعال","Active employees")+" "+count,"/org",t("چارت سازمانی","Organization"));
  }
  if(key==="hiring"){
    if(!can(u.role,"ws.talent")) return denied;
    const count=await db.hiringRequest.count({where:{status:"APPROVED",...(dept?{departmentId:dept}:
      all?{}:{approvals:{some:{role:u.role}}})}});
    return out(t("درخواست‌های جذب تأییدشده و باز در دسترس شما","Accessible approved, open hiring requests")+" "+count,"/talent",t("جذب","Hiring"));
  }
  if(key==="onboarding"){
    if(!all) return denied;
    const count=await db.onboardingRecord.count({where:{status:"IN_PROGRESS",employee:{status:{in:["ACTIVE","PENDING"]}}}});
    return out(t("چک‌لیست‌های ورود در جریان","Open onboarding checklists")+" "+count,"/hr",t("ورود کارکنان","Onboarding"));
  }
  if(key==="review"){
    if(!u.employeeId) return denied;
    const r=await db.firstReview.findUnique({where:{employeeId:u.employeeId}});
    const labels:Record<string,string>={REFLECT:t("خودارزیابی","Self-assessment"),REVIEW:t("بازخورد مدیر","Manager feedback"),
      PRACTICE:t("اجرای برنامه","Practice"),DONE:t("تکمیل شده","Completed")};
    return out(r?labels[r.stage]||r.stage:t("هنوز هدفی ثبت نشده است.","No goal has been set."),"/growth",t("عملکرد","Performance"));
  }
  if(!team&&!personal && /تیم|سازمان|همکار|team|company|organization|everyone/i.test(q)) return denied;
  const mine=personal||!team;
  if(mine&&!u.employeeId) return denied;
  const where=mine?{id:u.employeeId!,status:"ACTIVE"}:active;
  const heading=mine?t("پرونده شما","Your profile"):title;
  if(key==="plans"){
    const plans=await db.learningPlan.findMany({where:{employee:{is:where},status:{not:"DONE"}},select:{
      due:true,status:true,skill:{select:{label:true}}},orderBy:{due:"asc"}});
    const today=localDay();
    const late=plans.filter(p=>p.due.toISOString().slice(0,10)<today).length;
    const review=plans.filter(p=>p.status==="SUBMITTED").length;
    return out([heading,t("برنامه‌های باز ","Open plans ")+plans.length,t("گذشته از موعد ","Overdue ")+late,
      t("منتظر بررسی ","Awaiting review ")+review,...(mine?plans.slice(0,5).map(p=>p.skill.label+" · "+p.due.toISOString().slice(0,10)):[])].join("\n"),
      "/skills?tab=plans",t("برنامه‌های یادگیری","Learning plans"));
  }
  const people=await db.employee.findMany({where,select:{skillRatings:{select:{skillId:true,verified:true}},
    position:{select:{requirements:{select:{skillId:true,level:true,skill:{select:{label:true}}}}}}}});
  const missing=new Map<string,number>();
  let unknown=0,requirements=0;
  for(const e of people) for(const r of e.position?.requirements??[]){
    requirements++;
    const delta=gap(r.level,e.skillRatings.find(s=>s.skillId===r.skillId)?.verified);
    if(delta===null) unknown++;
    else if(delta>0) missing.set(r.skill.label,(missing.get(r.skill.label)??0)+(mine?delta:1));
  }
  const details=[...missing].sort((a,b)=>b[1]-a[1]).slice(0,6).map(([s,n])=>s+" · "+n);
  return out([heading,requirements?t("ارزیابی نشده ","Unassessed ")+unknown:t("الگوی شغلی ثبت نشده است.","No requirements configured."),
    ...(details.length?[mine?t("فاصله تا سطح لازم","Levels below target"):t("تعداد افراد زیر سطح هدف","People below target"),...details]:
      [t("شکاف تأییدشده‌ای پیدا نشد.","No verified gaps found.")])].join("\n"),mine?"/skills":"/skills?tab=matrix",t("مهارت‌ها","Skills"));
}
