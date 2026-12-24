-- Run on a seeded TEST database with psql -v ON_ERROR_STOP=1. All writes roll back.
BEGIN;
DO $$
DECLARE
  target text;
  emp text;
  dept text;
  aid text:=gen_random_uuid()::text;
  rid text:=gen_random_uuid()::text;
  offid text:=gen_random_uuid()::text;
  dest text:='/me?announcement='||aid;
BEGIN
  SELECT id,"employeeId","departmentId" INTO STRICT target,emp,dept FROM "User" WHERE email='emp@soul.ir';
  INSERT INTO "Announcement" (id,title,"titleEn",body,scope)
    VALUES (aid,'اعلان آزمون','Test announcement','Test','DEPARTMENT');
  INSERT INTO "AnnouncementDepartment" ("announcementId","departmentId") VALUES(aid,dept);
  SET CONSTRAINTS soul_announcement IMMEDIATE;
  IF NOT EXISTS (SELECT FROM "Notification" WHERE link=dest AND NOT read AND "userId"=target)
    OR EXISTS (SELECT FROM "Notification" n JOIN "User" u ON n."userId"=u.id WHERE link=dest AND u.email='finance@soul.ir')
    THEN RAISE EXCEPTION 'Invalid audience'; END IF;
  PERFORM soul_announce(a) FROM "Announcement" a WHERE a.id=aid;
  IF (SELECT count(*) FROM "Notification" WHERE link=dest AND "userId"=target)<>1 THEN RAISE EXCEPTION 'Duplicate on redeploy'; END IF;
  INSERT INTO "AnnouncementRead" ("announcementId","employeeId") VALUES (aid,emp);
  IF EXISTS (SELECT FROM "Notification" WHERE link=dest AND NOT read AND "userId"=target) THEN RAISE EXCEPTION 'Read mismatch'; END IF;
  DELETE FROM "Announcement" WHERE id=aid;
  IF EXISTS (SELECT FROM "Notification" WHERE link=dest) THEN RAISE EXCEPTION 'Dead link'; END IF;
  INSERT INTO "WorkReport" (id,"employeeId",title) VALUES (rid,emp,'Test');
  IF NOT EXISTS (SELECT FROM "Notification" n JOIN "User" u ON n."userId"=u.id WHERE u.role='HR_MANAGER'
      AND link='/hr?employee='||emp||'&report='||rid||'#report-'||rid) THEN RAISE EXCEPTION 'Missing HR report'; END IF;
  IF NOT EXISTS (SELECT FROM "OffboardingRequest" WHERE "employeeId"=emp) THEN
    INSERT INTO "OffboardingRequest" (id,"employeeId",source,"updatedAt") VALUES(offid,emp,'RESIGNATION',now());
    UPDATE "OffboardingRequest" SET status='APPROVED' WHERE id=offid;
    IF (SELECT count(*) FROM "Notification" n JOIN "User" u ON n."userId"=u.id
        WHERE u.email='hr@soul.ir' AND link='/hr?offboarding='||offid||'#off-'||offid)<>2 THEN RAISE EXCEPTION 'Missing exit handoff'; END IF;
  END IF;
  UPDATE "PayrollRow" SET "finalAmount"="finalAmount"+1 WHERE "employeeId"=emp;
  IF FOUND AND NOT EXISTS (SELECT FROM "Notification" WHERE "userId"=target AND link LIKE '/me?tab=payments#payment-%')
    THEN RAISE EXCEPTION 'Missing payroll link'; END IF;
END $$;
ROLLBACK;
