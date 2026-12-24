import {requireSession} from "@/server/auth";
import {getLocale} from "@/i18n/server";
import {db} from "@/server/db";
import {canManage} from "@/lib/accounts";
import Panel,{type Row} from "./panel";

export default async function Accounts(){
  const user=await requireSession();
  const fa=await getLocale()==="fa";
  const name=(e:{name:string,nameEn:string})=>fa?e.name:e.nameEn||e.name;
  const rows:Row[]=[];
  const admin=canManage(user.role,"EMPLOYEE");
  if(admin){
    const requests=await db.onboardingLink.findMany({
      where:{otpCode:{startsWith:"pending."},otpExpiresAt:{gt:new Date()},phoneVerified:false},
      select:{id:true,phone:true,otpCode:true,employee:{select:{id:true,name:true,nameEn:true,email:true,user:{select:{isActive:true,role:true}}}}},
      orderBy:{otpExpiresAt:"asc"}});
    for(const r of requests){
      const e=r.employee;
      if(e.id!==user.employeeId && e.user?.isActive!==false)
        rows.push({id:r.id,name:name(e),email:e.email,phone:r.phone!,ticket:r.otpCode!,actions:["issue"]});
    }
    const people=await db.employee.findMany({where:{status:"ACTIVE",user:null},select:{id:true,email:true,name:true,nameEn:true},orderBy:{name:"asc"}});
    for(const p of people) rows.push({id:p.id,name:name(p),email:p.email,actions:["create"]});
    const accounts=await db.user.findMany({select:{id:true,name:true,nameEn:true,email:true,isActive:true,role:true,employee:{select:{status:true}}},orderBy:{name:"asc"}});
    for(const a of accounts) if(a.id!==user.userId && canManage(user.role,a.role))
      rows.push({id:a.id,name:name(a),email:a.email,actions:a.isActive?["revoke","disable"]:a.employee?.status==="ACTIVE"?["enable"]:[]});
  }
  return <Panel fa={fa} admin={admin} rows={rows} self={{id:user.userId,email:user.email,name:name(user),actions:["password"]}}/>;
}
