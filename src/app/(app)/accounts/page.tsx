import {requireSession} from "@/server/auth";
import {getLocale} from "@/i18n/server";
import {db} from "@/server/db";
import {canManage} from "@/lib/accounts";
import Panel,{type Row} from "./panel";

export default async function Accounts({searchParams}:{searchParams:Promise<{person?:string;review?:string}>}){
  const user=await requireSession();
  const fa=await getLocale()==="fa";
  const name=(e:{name:string,nameEn:string})=>fa?e.name:e.nameEn||e.name;
  const rows:Row[]=[];
  const admin=canManage(user.role,"EMPLOYEE");
  const {person,review}=await searchParams;
  const filter=typeof person==="string" && person ? person : undefined;
  if(admin){
    const requests=await db.onboardingLink.findMany({
      where:{employeeId:filter,otpCode:{startsWith:"pending."},otpExpiresAt:{gt:new Date()},phoneVerified:false},
      select:{id:true,phone:true,otpCode:true,employee:{select:{id:true,name:true,nameEn:true,email:true,user:{select:{isActive:true,role:true}}}}},
      orderBy:{otpExpiresAt:"asc"}});
    for(const r of requests){
      const e=r.employee;
      if(e.id!==user.employeeId && e.user?.isActive!==false)
        rows.push({id:r.id,name:name(e),email:e.email,phone:r.phone!,ticket:r.otpCode!,actions:["issue"]});
    }
    const people=await db.employee.findMany({where:{id:filter,status:"ACTIVE",user:null},select:{id:true,email:true,name:true,nameEn:true},orderBy:{name:"asc"}});
    for(const p of people) rows.push({id:p.id,name:name(p),email:p.email,actions:["create"]});
    const accounts=await db.user.findMany({where:{employeeId:filter},select:{id:true,name:true,nameEn:true,email:true,isActive:true,role:true,employee:{select:{status:true}}},orderBy:{name:"asc"}});
    for(const a of accounts) if(a.id!==user.userId && canManage(user.role,a.role))
      rows.push({id:a.id,name:name(a),email:a.email,actions:a.isActive?["revoke","disable"]:a.employee?.status==="ACTIVE"?["enable"]:[]});
  }
  if(admin && filter && review==="documents" && filter!==user.employeeId){
    const ticket=await db.notification.findFirst({where:{userId:user.userId,link:"/accounts?person="+filter+"&review=documents"}});
    const employee=ticket && await db.employee.findUnique({where:{id:filter},select:{name:true,nameEn:true,email:true}});
    if(employee) return <section className="space-y-4 p-5">
      <h1 className="text-xl font-bold">{fa?"بررسی حضوری مدارک شناسایی":"In-person document review"}</h1>
      <p>{name(employee)} · {employee.email}</p>
      <p>{fa?"برای مشاهده اصل کارت ملی و شناسنامه با کارمند هماهنگ کنید. اطلاعات پرونده را با اصل مدارک تطبیق دهید و در ثبت تصویر خوانا به او کمک کنید. این درخواست به‌تنهایی تأیید هویت محسوب نمی‌شود.":"Arrange to see the original national card and birth certificate. Compare the employee details and assist with a clear scan. This request does not verify identity."}</p>
      <a className="underline" href="/accounts">{fa?"حساب‌ها":"Accounts"}</a>
    </section>;
  }
  if(admin && filter) return <div className="flex flex-col min-h-0">
    <a className="underline p-3" href="/accounts">{fa?"همه حساب‌ها":"All accounts"}</a>
    {!rows.length && <p className="p-3">{fa?"درخواستی در دسترس نیست یا مهلت آن گذشته است.":"No available request or the request has expired."}</p>}
    <Panel fa={fa} admin={admin} rows={rows} self={{id:user.userId,email:user.email,name:name(user),actions:["password"]}}/>
  </div>;
  return <Panel fa={fa} admin={admin} rows={rows} self={{id:user.userId,email:user.email,name:name(user),actions:["password"]}}/>;
}
