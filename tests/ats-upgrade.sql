-- Run after events.sql on an isolated QA database. Verify all existing links,
-- including hidden applications, and that editing produces an immutable version.
BEGIN;
DO $$
DECLARE
  c "Candidate";
  old_cv text;
  new_cv text;
BEGIN
  IF EXISTS (SELECT FROM "Candidate" x LEFT JOIN soul_sync.application a ON x.id=a.candidate
    LEFT JOIN soul_sync.cv v ON v.id=a.cv LEFT JOIN soul_sync.person p ON p.id=v.person
    WHERE p.email IS DISTINCT FROM lower(trim(x.email)))
    THEN RAISE EXCEPTION 'Missing or incorrect ATS link'; END IF;
  SELECT * INTO STRICT c FROM "Candidate" LIMIT 1;
  SELECT cv INTO STRICT old_cv FROM soul_sync.application WHERE candidate=c.id;
  UPDATE "Candidate" SET "resumeText"='isolated ATS QA version' WHERE id=c.id;
  SELECT cv INTO STRICT new_cv FROM soul_sync.application WHERE candidate=c.id;
  IF old_cv=new_cv OR NOT EXISTS(SELECT FROM soul_sync.cv a JOIN soul_sync.cv b ON a.person=b.person
   WHERE a.id=old_cv AND b.id=new_cv AND a.content=coalesce(c."resumeText",''))
    THEN RAISE EXCEPTION 'Version mismatch'; END IF;
END $$;
ROLLBACK;
