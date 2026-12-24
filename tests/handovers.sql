-- Requires a seeded test database with a stage 4 candidate. Run with psql -v ON_ERROR_STOP=1.
BEGIN;
DO $$
DECLARE
 e text; rid text; cid text; iid text:=gen_random_uuid()::text;
BEGIN
 SELECT "employeeId" INTO STRICT e FROM "User" WHERE email='emp@soul.ir';
 SELECT h.id,c.id INTO STRICT rid,cid FROM "HiringRequest" h JOIN "Candidate" c ON h.id=c."requestId" WHERE h.stage=4 LIMIT 1;
 UPDATE "HiringRequest" SET "hiringOwnerId"=e WHERE id=rid;
 INSERT INTO "Activity" (id,"requestId",type,message,"messageEn") VALUES(gen_random_uuid()::text,rid,'OWNER_SET','مسئول جذب','Recruiter');
 INSERT INTO "Interview" (id,"requestId","candidateId","stageName",type,"interviewerId",interviewer,date,"startTime","updatedAt")
 VALUES(iid,rid,cid,'First interview','PHONE',e,'Tester',now(),'12:00',now());
 IF NOT EXISTS (SELECT FROM "Notification" WHERE link='/me?tab=inbox#interview-'||iid) THEN RAISE EXCEPTION 'Missing interviewer notification'; END IF;
 UPDATE "Interview" SET status='COMPLETED' WHERE id=iid;
 UPDATE "Connector" SET status='PENDING' WHERE status='CONNECTED';
 INSERT INTO "MaturityAction" (id,dimension,recommendation,action,"ownerName",deadline,"baselineScore","updatedAt")
 VALUES(gen_random_uuid()::text,'test','test','test','Test',now(),0,now());
END $$;
ROLLBACK;
