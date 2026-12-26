import "server-only";
import {db} from "../db";
import {complete} from "../avalai";
import {localRun,dayStart} from "./meter";
import {can,departmentScope,type SessionUser} from "@/lib/permissions";
import {localDay} from "@/lib/growth";
import {areaLabel,workspace,type Area} from "@/lib/workspace-ai";
import {sensitive} from "@/lib/ai-core";
import {chatLanguage} from "@/lib/conversation";

// Keep all counts, IDs and record contents local. Only a predefined workflow cue goes to the model.
async function snapshot(u:SessionUser,path:Area,en:boolean){
  const t=(fa:string,english:string)=>en?english:fa;
  const dept=departmentScope(u);
  const admin=u.role==="CEO"||u.role==="HR_MANAGER";
  const today=new Date(localDay()+"T00:00:00Z");
  const own=u.employeeId;
  const staff=dept?{position:{is:{OR:[{team:{departmentId:dept}},{teamId:null,departmentId:dept}]}}}:admin?{}:{id:own??"__none__"};
  function item(facts:string,cue:string,tip:string,href:string=path){return {facts,cue,tip,href};}
  const unlinked=()=>item(t("حساب به پروندهٔ پرسنلی متصل نیست.","No employee record is linked."),
    "Ask HR to check the account link",t("اتصال حساب را با منابع انسانی بررسی کنید.","Ask HR to check your account link."),"/accounts");
  switch(path){
    case "/":{
      const [unread,late]=await Promise.all([
        db.notification.count({where:{userId:u.userId,read:false}}),
        own?db.learningPlan.count({where:{employeeId:own,status:"OPEN",due:{lt:today}}}):0]);
      return item(t("اعلان خوانده‌نشده","Unread notifications")+" · "+unread+"\n"+t("تمرین عقب‌افتادهٔ من","My overdue activities")+" · "+late,
        late?"Reschedule an overdue practice with the manager":unread?"Triage unread notifications by urgency":"Prepare a daily focus plan",
        late?t("اولین تمرین عقب‌افتاده را مرور و زمان تحویل را هماهنگ کنید.","Review the earliest overdue practice and agree on a deadline."):
        t("اعلان‌ها را بررسی و یک اولویت روزانه تعیین کنید.","Check notifications and set a daily priority."),late?"/skills?tab=plans":"/");
    }
    case "/org":{
      const scope=dept?{OR:[{team:{departmentId:dept}},{teamId:null,departmentId:dept}]}:{};
      const [open,hiring]=await Promise.all(["VACANT","HIRING"].map(status=>db.position.count({where:{...scope,status}})));
      return item(t("جایگاه خالی","Vacancies")+" · "+open+"\n"+t("در حال جذب","Hiring")+" · "+hiring,
        open?"Prioritize vacancies by workload and dependencies":"Review coverage and team dependencies",
        t("پیش از درخواست جذب، مسئولیت‌های بدون متولی را با مدیر واحد مرور کنید.","Review uncovered duties with the department lead before requesting a hire."));
    }
    case "/talent":{
      const scope=dept?{departmentId:dept}:admin?{}:{approvals:{some:{role:u.role}}};
      const [pending,approved]=await Promise.all(["PENDING","APPROVED"].map(status=>db.hiringRequest.count({where:{...scope,status}})));
      return item(t("در انتظار تأیید","Awaiting approval")+" · "+pending+"\n"+t("تأییدشده","Approved")+" · "+approved,
        pending?"Prepare a neutral requisition approval checklist":approved?"Plan a structured skills-based interview":"Prepare a hiring need brief",
        t("شرح نیاز، معیار موفقیت و مسئول مرحله بعد را مشخص کنید.","Clarify the need, success criteria and next owner."));
    }
    case "/hr":{
      const n=await db.offboardingRequest.count({where:{status:"REQUESTED"}});
      return item(t("درخواست خروج در انتظار بررسی","Exit requests awaiting review")+" · "+n,
        n?"Prepare a respectful exit conversation":"Plan knowledge transfer before a departure",
        t("فهرست مسئولیت‌ها و جایگزین هر مسئولیت را با کارمند مرور کنید.","Review responsibilities and handover owners together."));
    }
    case "/onboarding":{
      const rows=await db.onboardingItem.groupBy({by:["type"],where:{checked:false,record:{status:"IN_PROGRESS",employee:{status:{in:["ACTIVE","PENDING"]}}}},_count:true});
      const n=(key:string)=>rows.find(r=>r.type===key)?._count??0;
      return item(t("ورودهای در جریان · موارد باز","Open onboarding items")+"\n"+t("دسترسی","Access")+" · "+n("SYSTEM")+" / "+t("تجهیزات","Equipment")+" · "+n("EQUIPMENT")+" / "+t("مدارک","Documents")+" · "+n("DOCUMENT"),
        n("SYSTEM")?"Coordinate first-day access with IT":n("EQUIPMENT")?"Plan signed equipment delivery":n("DOCUMENT")?"Follow up on onboarding documents securely":"Prepare a first-week welcome",
        t("برای هر مورد باز مسئول و زمان پیگیری مشخص کنید.","Assign an owner and follow-up date to each open item."));
    }
    case "/me":{
      if(!own) return unlinked();
      const e=await db.employee.findUnique({where:{id:own},select:{identityCheckedAt:true,bankAccount:true,sheba:true,cardHolder:true}});
      if(!e) return unlinked();
      const id=!!e.identityCheckedAt,bank=!!(e.bankAccount&&e.sheba&&e.cardHolder);
      return item(!id?t("بررسی مدارک تکمیل نشده است.","Document checks are incomplete."):!bank?t("اطلاعات بانکی ناقص است.","Bank details are incomplete."):t("مدارک بررسی و اطلاعات بانکی ثبت شده‌اند.","Documents checked and bank details recorded."),
        !id?"Prepare clear ID images privately":!bank?"Check bank details in the secure form only":"Review profile accuracy",
        t("اطلاعات و تصاویر را فقط در فرم پروفایل وارد کنید.","Enter details and images only in the profile form."),"/me?tab=profile");
    }
    case "/growth":{
      if(!own) return unlinked();
      const r=await db.firstReview.findUnique({where:{employeeId:own},select:{stage:true,due:true}});
      const stages:Record<string,[string,string,string]>={
        REFLECT:["خودارزیابی","Reflection","Draft a self-reflection template based on evidence"],
        REVIEW:["بازخورد مدیر","Manager review","Prepare questions for a feedback conversation"],
        PRACTICE:["تمرین","Practice","Plan practice and collect evidence"],
        DONE:["تکمیل‌شده","Completed","Prepare a retrospective and a new goal"]};
      const [fa,english,cue]=stages[r?.stage??""]??["تعریف هدف","Set goal","Draft a measurable goal template"];
      return item(t(fa,english)+(r?" · "+t("موعد هدف","Goal due")+" "+r.due.toISOString().slice(0,10):""),cue,
        t("یک نتیجهٔ قابل مشاهده، شاهد و گام بعدی را برای جلسه آماده کنید.","Prepare an observable result, evidence and next step."));
    }
    case "/skills":{
      if(!own) return unlinked();
      const [open,late]=await Promise.all([db.learningPlan.count({where:{employeeId:own,status:"OPEN"}}),
        db.learningPlan.count({where:{employeeId:own,status:"OPEN",due:{lt:today}}})]);
      return item(t("تمرین‌های باز من","My open activities")+" · "+open+" / "+t("عقب‌افتاده","Overdue")+" · "+late,
        late?"Break an overdue activity into manageable practice":open?"Collect observable evidence of practice":"Choose a skill and set a learning goal",
        t("یک تمرین کوچک با معیار نتیجه و تاریخ بازبینی تعیین کنید.","Set a short exercise with a measurable result and review date."),"/skills?tab=plans");
    }
    case "/reports":{
      if(!admin&&!dept) return item(t("دامنهٔ مالی","Finance scope"),"Review hiring approval trends without private figures",t("روند درخواست‌های مجاز جذب را بررسی کنید.","Check the trend in hiring requests you can access."),"/talent");
      const n=await db.firstReview.count({where:{employee:{is:{...staff,status:"ACTIVE"}},stage:"REVIEW"}});
      return item(t("در انتظار بازخورد مدیر در محدودهٔ شما","Awaiting manager feedback in your scope")+" · "+n,
        n?"Plan a feedback review backlog meeting":"Check performance report completeness",
        t("پیش از نتیجه‌گیری، دوره و دامنهٔ گزارش را کنترل کنید.","Verify the period and scope before interpreting the report."),"/growth");
    }
    case "/accounts":{
      const n=await db.session.count({where:{userId:u.userId,expiresAt:{gt:new Date()}}});
      return item(t("نشست‌های من با مهلت معتبر","My unexpired sessions")+" · "+n,"Give safe account hygiene advice without requesting credentials",
        t("در دستگاه مشترک از حساب خارج شوید. رمزتان را به اشتراک نگذارید.","Sign out on shared devices and keep passwords private."));
    }
    case "/settings":{
      if(!can(u.role,"set.manage")) return item(t("تنظیمات شخصی","Personal preferences"),"Review language preferences",t("زبان رابط را بررسی کنید.","Check the interface language."));
      const n=await db.connector.count({where:{status:"PENDING"}});
      return item(t("اتصال‌های در انتظار","Pending connections")+" · "+n,n?"Review pending integrations safely":"Plan a periodic integration review",
        t("مالک و نیاز هر اتصال را پیش از فعال‌سازی بررسی کنید.","Check the owner and need for each integration before enabling it."));
    }
    case "/ai":{
      const where={createdAt:{gte:dayStart()},...(admin?{}:{actorId:u.userId})};
      const [failed,local]=await Promise.all(["ERROR","LOCAL"].map(status=>db.aiRun.count({where:{...where,status}})));
      return item(t("امروز به وقت UTC · خطای سرویس","Today UTC · failed calls")+" · "+failed+" / "+t("پردازش محلی","Local runs")+" · "+local,
        failed?"Triage service errors without revealing secrets":"Check AI answer quality against primary sources",
        t("پاسخ را با منبع تطبیق دهید. پردازش محلی همیشه نشانهٔ خطا نیست.","Compare answers against sources. Local runs need not indicate errors."));
    }
  }
}

export async function workspaceAdvice(u:SessionUser,path:Area,en:boolean){
  if(!workspace(path,u.role)) throw Error("DENIED");
  const {facts,cue,tip,href}=await snapshot(u,path,en);
  const sources=[{href,title:areaLabel(path,en)}];
  const feature=`workspace:${path}` as const;
  try{
    const advice=(await complete("Give two short actionable suggestions in "+(en?"English":"Persian")+
      " for the following HR workflow. Plain text only. Use bullets without numbering. No numbers, URLs, personal details, invented facts or product controls. Never claim to perform actions or decide on employees. No requests for credentials or documents.",
      cue,feature,u.userId)).trim();
    if(advice.length<12||advice.length>1200||sensitive.test(advice)||/https?:|www\.|[0-9۰-۹٠-٩]/i.test(advice)||chatLanguage(advice,en?"en":"fa")!==(en?"en":"fa")) throw Error("INVALID");
    return {answer:facts+"\n\n"+advice,mode:"model-live",sources};
  }catch{
    await localRun(feature,u.userId);
    return {answer:facts+"\n\n"+tip,mode:"workspace-local",sources};
  }
}
