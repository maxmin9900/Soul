-- Run on a seeded test database after prisma/events.sql. All writes roll back.
BEGIN;
DO $$
DECLARE
  account "User";
  req "HiringRequest";
  old_clock jsonb;
  other_id text;
BEGIN
  SELECT * INTO STRICT account FROM "User" WHERE role='CEO' AND "employeeId" IS NOT NULL LIMIT 1;
  SELECT r.* INTO STRICT req FROM "HiringRequest" r JOIN "Position" p ON p.id=r."positionId"
    JOIN "Team" t ON t.id=p."teamId" AND t."departmentId"=r."departmentId"
    WHERE r.status NOT IN ('CLOSED','CANCELLED','REJECTED','LOCKED') LIMIT 1;
  SELECT id INTO STRICT other_id FROM "Employee" WHERE id<>account."employeeId" LIMIT 1;
  UPDATE "Employee" SET name=account.name WHERE id=other_id;
  UPDATE "HiringRequest" SET "requestedById"=account.id,"hiringOwnerId"=account."employeeId" WHERE id=req.id;
  INSERT INTO "Notification"(id,"userId",title,"titleEn",body,link,read)
    SELECT gen_random_uuid()::text, account.id,'sync-test','Profile completed','old','/hr?employee='||account."employeeId",r
    FROM (VALUES(true),(false)) AS flags(r);
  SELECT jsonb_object_agg(slot,stamp) INTO old_clock FROM soul_sync.clock;
  UPDATE "Employee" SET name='آزمایش', "nameEn"='Sync Test' WHERE id=account."employeeId";
  IF old_clock IS NOT DISTINCT FROM (SELECT jsonb_object_agg(slot,stamp) FROM soul_sync.clock)
    THEN RAISE EXCEPTION 'no invalidation'; END IF;
  IF NOT EXISTS (SELECT FROM "User" WHERE id=account.id AND name='آزمایش' AND "nameEn"='Sync Test'
    AND email=account.email AND role=account.role AND "passwordHash"=account."passwordHash")
    OR EXISTS (SELECT FROM "Employee" WHERE id=other_id AND name<>account.name)
    THEN RAISE EXCEPTION 'identity mismatch'; END IF;
  IF EXISTS (SELECT FROM "Notification" WHERE title='sync-test' AND body<>CASE WHEN read THEN 'old' ELSE 'آزمایش' END)
    THEN RAISE EXCEPTION 'notification mismatch'; END IF;
  UPDATE "Position" SET title='position-test' WHERE id=req."positionId";
  UPDATE "Team" SET name='team-test' WHERE id=(SELECT "teamId" FROM "Position" WHERE id=req."positionId");
  UPDATE "Department" SET name='department-test' WHERE id=req."departmentId";
  IF NOT EXISTS (SELECT FROM "HiringRequest" WHERE id=req.id AND "requestedByName"='آزمایش'
    AND "hiringOwnerNameEn"='Sync Test' AND "positionTitle"='position-test' AND "teamName"='team-test'
    AND "departmentName"='department-test') THEN RAISE EXCEPTION 'request mismatch'; END IF;
  UPDATE "HiringRequest" SET status='CLOSED' WHERE id=req.id;
  UPDATE "Employee" SET name='another' WHERE id=account."employeeId";
  IF EXISTS (SELECT FROM "HiringRequest" WHERE id=req.id AND "requestedByName"<>'آزمایش')
    THEN RAISE EXCEPTION 'history changed'; END IF;
END $$;
ROLLBACK;
