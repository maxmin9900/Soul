// Run only from a private SSH terminal. Generated passwords go to stdout once.
const { PrismaClient }=require("@prisma/client");
const { randomBytes,scryptSync }=require("node:crypto");
const db=new PrismaClient();
async function rotate(){
  const accounts=await db.user.findMany({where:{email:{in:["ceo","hr","dept","finance","emp"].map(name=>name+"@soul.ir")}}});
  for(const u of accounts){
    const [old,hash]=u.passwordHash.split(":");
    if(!old || scryptSync("soul1234",old,64).toString("hex")!==hash) continue;
    const password=randomBytes(21).toString("base64url");
    const salt=randomBytes(16).toString("hex");
    const passwordHash=salt+":"+scryptSync(password,salt,64).toString("hex");
    await db.$transaction([
      db.user.update({where:{id:u.id,passwordHash:u.passwordHash},data:{passwordHash}}),
      db.session.deleteMany({where:{userId:u.id}}),
      db.auditLog.create({data:{actorId:null,action:"account.rotateDemo",entityType:"User",entityId:u.id}}),
    ]);
    console.log(u.email,password);
  }
  console.log("Finished checking demo passwords.");
}
rotate().catch(()=>{console.error("Rotation failed. Preserve any passwords already shown.");process.exitCode=1;}).finally(()=>db.$disconnect());
