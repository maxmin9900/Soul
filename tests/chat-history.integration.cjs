// Run against a local QA build with a disposable PostgreSQL DB and no provider key.
const assert=require("node:assert/strict");
const {PrismaClient}=require("@prisma/client");
const origin="http://127.0.0.1:6439";
assert.equal(new URL(process.env.DATABASE_URL).hostname,"127.0.0.1");
assert.equal(process.env.SOUL_CHAT_QA,"1");
const db=new PrismaClient();
const ids=[];
async function account(){
 const token=crypto.randomUUID();
 const user=await db.user.create({data:{name:"کاربر آزمایش",nameEn:"Testing Chat",email:token+"@example.org",passwordHash:"disabled",role:"CEO",sessions:{create:{token,expiresAt:new Date(Date.now()+300000)}}}});
 ids.push(user.id);
 return {id:user.id,token};
}
async function call(u,method="GET",path="",status=200,question="سلام"){
 const response=await fetch(origin+"/api/assistant"+path,{method,headers:{origin,"content-type":"application/json","x-soul-assistant":"1","x-soul-account":u.id,cookie:"soul_session="+u.token},body:method==="POST"?JSON.stringify({question,locale:"fa"}):undefined});
 assert.equal(response.status,status,method+path);
 assert.match(response.headers.get("cache-control"),/no-store/);
 return response.json();
}
(async()=>{
 const a=await account(),b=await account();
 await call({...a,token:"invalid"},"GET","",401);
 const first=await call(a,"POST"),path="?chat="+first.chatId;
 await call(a,"POST",path,200,"سلام دوباره");
 await call(a,"POST","",200,"درود");
 assert.equal((await call(a)).chats.length,2);
 assert.equal((await call(b)).chats.length,0);
 for(const method of ["GET","DELETE","POST"]) await call(b,method,path,404);
 await call({...a,token:b.token},"GET",path,403);
 a.token=crypto.randomUUID();
 await db.session.create({data:{userId:a.id,token:a.token,expiresAt:new Date(Date.now()+300000)}});
 const history=await call(a,"GET",path);
 assert.deepEqual(history.turns.map(t=>t.question),["سلام","سلام دوباره"]);
 assert.equal(history.turns[0].answer,first.answer);
 await db.user.update({where:{id:a.id},data:{role:"EMPLOYEE"}});
 await call(a,"GET",path,404);
 await db.user.update({where:{id:a.id},data:{role:"CEO"}});
 await db.assistantTurn.createMany({data:Array.from({length:20},(_,i)=>({chatId:first.chatId,question:String(i),answer:"test",mode:"social",language:"fa",sources:[]}))});
 const latest=await call(a,"GET",path);
 assert.equal(latest.more,true);
 assert.equal((await call(a,"GET",path+"&before="+latest.turns[0].id)).turns.length,2);
 await call(a,"DELETE",path);
 await call(a,"GET",path,404);
 assert.equal(await db.assistantTurn.count({where:{chatId:first.chatId}}),0);
 assert.equal((await call(a)).chats.length,1);
 console.log("PASS: scoped read/write/delete, new session, role change, pagination, cascade");
})().finally(async()=>{
 await db.session.deleteMany({where:{userId:{in:ids}}});
 await db.user.deleteMany({where:{id:{in:ids}}});
 await db.$disconnect();
});
