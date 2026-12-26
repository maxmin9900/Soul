import type {Prisma} from "@prisma/client";
import {nextStep} from "@/lib/handoff";

type Tx=Prisma.TransactionClient;
export async function alertHR(tx:Tx,id:string,kind:"documents"|"hire"|"otp"|"account"){
  const [title,titleEn,link]={
    documents:["درخواست بررسی حضوری مدارک شناسایی","In-person document review requested","/accounts?person="+id+"&review=documents"],
    hire:["ورود نیروی جدید را پیگیری کنید","Follow up on a new hire","/onboarding?person="+id],
    otp:["درخواست احراز حضوری","Identity check requested","/accounts?person="+id],
    account:["پرونده تکمیل شد، حساب بسازید","Profile complete, create an account","/accounts?person="+id]
  }[kind];
  const users=await tx.user.findMany({where:{isActive:true,role:{in:["CEO","HR_MANAGER"]},
    OR:[{employeeId:null},{employeeId:{not:id}}]},select:{id:true}});
  if(kind==="documents" && !users.length) throw Error("NO_REVIEWER");
  for(const u of users){
    const where={userId:u.id,link,title,read:false};
    if(!await tx.notification.findFirst({where,select:{id:true}}))
      await tx.notification.create({data:{...where,titleEn}});
  }
}

// Serialize independent profile, account and checklist completions per employee.
export async function syncHandoff(tx:Tx,id:string){
  await tx.$queryRaw`SELECT id FROM "Employee" WHERE id=${id} FOR UPDATE`;
  const e=await tx.employee.findUnique({where:{id},select:{
    name:true,nameEn:true,status:true,user:{select:{isActive:true}},
    position:{select:{departmentId:true,team:{select:{departmentId:true}}}},
    onboardingLinks:{where:{candidateId:{not:null}},take:1,orderBy:{createdAt:"desc"},select:{status:true}},
    onboardingRecord:{select:{status:true}},firstReview:{select:{stage:true}}
  }});
  if(!e?.onboardingLinks.length) return;
  const step=nextStep({profile:e.status==="ACTIVE" && e.onboardingLinks[0].status==="COMPLETED",
    account:e.user?.isActive??null,checklist:e.onboardingRecord?.status==="COMPLETED",goal:!!e.firstReview});
  const link="/growth?person="+id;
  const title="هدف اولین ارزیابی را تعیین کنید";
  if(step!=="goal"){
    await tx.notification.updateMany({where:{link,title,read:false},data:{read:true}});
    if(step==="account" && !e.user) await alertHR(tx,id,"account");
    return;
  }
  const departmentId=e.position?.team?.departmentId??e.position?.departmentId;
  const managers=departmentId?await tx.user.findMany({where:{isActive:true,role:"DEPARTMENT_MANAGER",departmentId,
    OR:[{employeeId:null},{employeeId:{not:id}}]},select:{id:true}}):[];
  const owners=managers.length?managers:await tx.user.findMany({where:{isActive:true,role:{in:["CEO","HR_MANAGER"]},
    OR:[{employeeId:null},{employeeId:{not:id}}]},select:{id:true}});
  for(const owner of owners){
    const key={userId:owner.id,link,title};
    if(!await tx.notification.findFirst({where:key,select:{id:true}}))
      await tx.notification.create({data:{...key,titleEn:"Set the first review goal",body:e.name,bodyEn:e.nameEn}});
  }
}
