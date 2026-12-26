// Run with a local disposable DB, no cloud credentials and Next on port 6441.
const assert=require('node:assert/strict');
assert.equal(process.env.SOUL_QA,'1');
assert.equal(new URL(process.env.DATABASE_URL).hostname,"127.0.0.1");
const db=new(require('@prisma/client').PrismaClient)(),origin='http://127.0.0.1:6441';
const ids=[],users=[];
async function create(role){
 const tag=crypto.randomUUID(),email=tag+"@example.org";
 const e=await db.employee.create({data:{name:"تست کاربر",nameEn:"Test User",email,status:"ACTIVE",phone:"09121234567",avatar:""}});
 ids.push(e.id);
 const u=await db.user.create({data:{name:e.name,nameEn:e.nameEn,email,role,passwordHash:"disabled",employeeId:e.id,sessions:{create:{token:tag,expiresAt:new Date(Date.now()+300000)}}}});
 users.push(u.id);
 return {...u,cookie:"soul_session="+tag};
}
async function profile(user,fields){
 const body=new FormData();
 for(const [key,value] of Object.entries(fields))body.set(key,value);
 const res=await fetch(origin+'/api/profile',{method:'POST',headers:{origin,cookie:user.cookie,'x-soul-profile':'1'},body});
 const cookie=res.headers.get('set-cookie')?.split(';')[0];
 if(cookie)user.cookie+='; '+cookie;
 return res.json();
}
async function area(u,path,status){
 const res=await fetch(origin+'/api/assistant',{method:'POST',headers:{origin,cookie:u.cookie,'x-soul-account':u.id,'x-soul-assistant':'1','content-type':'application/json'},body:JSON.stringify({area:path,locale:'fa'})});
 assert.equal(res.status,status,path);
 if(status===200){
  const r=await res.json();
  assert.equal(r.mode,'workspace-local');
  assert.ok(r.sources[0].href.startsWith('/')&&r.answer.length>10);
 }
}
(async()=>{
 const a=await create("EMPLOYEE"),b=await create("CEO");
 const phone='09121234567',correct={action:'verify',phone,code:'123456'};
 const basic={action:'basic',firstName:'کاربر',lastName:'آزمایش',email:a.email,nameEn:'QA'};
 assert.equal((await profile(a,basic)).ok,false);
 assert.equal((await profile(a,{...correct,code:'000000'})).error,'BAD_CODE');
 assert.equal((await profile(a,{...correct,code:'۱۲۳۴۵۶'})).ok,true);
 assert.equal((await profile(a,basic)).ok,true);
 const link=await db.onboardingLink.findFirst({where:{employeeId:a.employeeId}});
 assert.equal(link.phoneVerified,false);
 assert.equal(link.otpCode,null);
 assert.equal((await profile({cookie:''},{...correct,token:link.token})).ok,false);
 assert.equal((await profile({cookie:b.cookie+'; '+a.cookie.split('; ')[1]},{...basic,email:b.email})).ok,false);
 assert.equal((await profile(b,correct)).ok,true);
 assert.equal((await profile(b,{...basic,email:b.email})).ok,true);
 console.log('PASS: self-service, Persian/Latin digits, public link isolation, session isolation');
 for(const path of ['/','/talent','/org','/hr','/onboarding','/reports','/accounts','/growth','/me','/skills','/settings','/ai']){
  await area(b,path,200);
  await area(a,path,['/talent','/org','/hr','/onboarding','/reports'].includes(path)?403:200);
 }
 console.log('PASS: 24 workspace/role combinations');
})().finally(async()=>{
 await db.session.deleteMany({where:{userId:{in:users}}});
 await db.user.deleteMany({where:{id:{in:users}}});
 await db.employee.deleteMany({where:{id:{in:ids}}});
 await db.$disconnect();
});
