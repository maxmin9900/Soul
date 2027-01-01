-- Isolated, seeded integration database only.
BEGIN;
DO $$
DECLARE
 j text;
 dest text;
BEGIN
 SELECT id INTO STRICT j FROM "HiringRequest" WHERE status='APPROVED' AND stage=3 LIMIT 1;
 dest:='/resumes/discover?job='||j||'&pool=active';
 DELETE FROM "Notification" WHERE link=dest;
 INSERT INTO soul_sync.pool(person,category,actor) SELECT id,'available','qa' FROM soul_sync.person LIMIT 1
 ON CONFLICT(person) DO UPDATE SET category='available';
 FOR i IN 1..2 LOOP
  UPDATE "HiringRequest" SET stage=2 WHERE id=j;
  UPDATE "HiringRequest" SET stage=3 WHERE id=j;
 END LOOP;
 IF NOT EXISTS(SELECT FROM "Notification" WHERE link=dest) OR
 EXISTS(SELECT u.id FROM "User" u LEFT JOIN "Notification" n ON u.id=n."userId" AND n.link=dest
 GROUP BY u.id HAVING count(n.id)<>CASE WHEN u.role IN ('CEO','HR_MANAGER') AND u."isActive" THEN 1 ELSE 0 END)
 THEN RAISE EXCEPTION 'Missing, duplicate or unscoped notification'; END IF;
END $$;
ROLLBACK;
