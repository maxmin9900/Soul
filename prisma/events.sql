-- Installed after schema sync. Committed with each source write, including REST imports.
BEGIN;
CREATE OR REPLACE FUNCTION soul_send(recipient text, fa text, en text, destination text,
                                    detail text DEFAULT NULL, english text DEFAULT NULL)
RETURNS void LANGUAGE sql AS $$
  INSERT INTO "Notification" (id,"userId",title,"titleEn",link,body,"bodyEn")
  SELECT gen_random_uuid()::text,id,fa,en,destination,detail,english
  FROM "User" WHERE id=recipient AND "isActive";
$$;

CREATE OR REPLACE FUNCTION soul_approval(a "RequestApproval") RETURNS void LANGUAGE plpgsql AS $$
DECLARE r "HiringRequest"; url text;
BEGIN
  SELECT * INTO r FROM "HiringRequest" WHERE id=a."requestId";
  url := '/talent?request='||r.id||'&approval='||a.id;
  IF r.status='PENDING' AND a.status='PENDING' THEN
    PERFORM soul_send(u.id,'درخواست جذب '||r.code||' در انتظار تأیید شماست',
      r.code||' needs your approval',url,r."positionTitle",r."positionTitleEn")
    FROM "User" u WHERE u.role=a.role AND (u.role<>'DEPARTMENT_MANAGER' OR u."departmentId"=r."departmentId")
    AND NOT EXISTS (SELECT FROM "Notification" WHERE "userId"=u.id AND link=url);
  ELSE
    UPDATE "Notification" SET read=true WHERE link=url AND NOT read;
  END IF;
END $$;

CREATE OR REPLACE FUNCTION soul_talent_event() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE r "HiringRequest"; fa text; en text; url text; rid text; interviewer text; activity_type text; candidate text;
BEGIN
  IF TG_TABLE_NAME='RequestApproval' THEN
    PERFORM soul_approval(NEW);
    RETURN NULL;
  ELSIF TG_TABLE_NAME='HiringRequest' THEN
    rid := NEW.id;
    IF NEW.status IS DISTINCT FROM OLD.status AND NEW.status<>'PENDING' THEN
      UPDATE "Notification" SET read=true WHERE starts_with(link,'/talent?request='||rid||'&approval=');
    END IF;
    IF NEW.status='LOCKED' THEN fa:='درخواست از چارت سازمانی لغو شد'; en:='Cancelled from organization chart';
    ELSIF NEW.status='CANCELLED' THEN fa:='درخواست لغو شد'; en:='Request cancelled';
    ELSIF NEW.status='REJECTED' THEN fa:='درخواست رد شد'; en:='Request rejected';
    ELSIF NEW.status='CLOSED' THEN fa:='قرارداد نهایی شد'; en:='Contract signed';
    ELSIF NEW.stage=2 THEN fa:='تأییدها تکمیل شد، شرح شغل را آماده کنید'; en:='Approved, ready for job description';
    ELSIF NEW.stage=3 AND OLD.stage=4 THEN fa:='بازگشت به غربالگری'; en:='Screening reopened';
    ELSIF NEW.stage=3 THEN fa:='آگهی منتشر شد'; en:='Job published';
    ELSIF NEW.stage=4 THEN fa:='آماده برنامه‌ریزی مصاحبه'; en:='Ready to schedule interviews';
    ELSIF NEW.stage=5 THEN fa:='نفر نهایی انتخاب شد، پیشنهاد همکاری را آماده کنید'; en:='Finalist selected, prepare offer';
    END IF;
  ELSIF TG_TABLE_NAME='Candidate' THEN
    rid:=NEW."requestId"; fa:='رزومه ارزیابی شد · '||NEW.name; en:='Résumé scored · '||NEW."nameEn";
  ELSIF TG_TABLE_NAME='CandidateEvent' THEN
    SELECT "requestId" INTO rid FROM "Candidate" WHERE id=NEW."candidateId";
    fa:=NEW.title; en:=NEW."titleEn";
  ELSIF TG_TABLE_NAME='Interview' THEN
    rid:=NEW."requestId";
    interviewer:=NEW."interviewerId"; candidate:=NEW."candidateId";
    CASE NEW.status
      WHEN 'SCHEDULED' THEN fa:='مصاحبه زمان‌بندی شد'; en:='Interview scheduled';
      WHEN 'COMPLETED' THEN fa:='نتیجه مصاحبه ثبت شد'; en:='Evaluation recorded';
      ELSE fa:='مصاحبه لغو شد'; en:='Interview cancelled';
    END CASE;
    IF NEW.result='NO_SHOW' THEN fa:='عدم حضور در مصاحبه'; en:='Interview no-show'; END IF;
  ELSIF TG_TABLE_NAME='Offer' THEN
    rid:=NEW."requestId"; fa:='پیشنهاد همکاری ثبت شد'; en:='Offer recorded';
  ELSE
    activity_type:=NEW.type;
    rid:=NEW."requestId"; fa:=NEW.message; en:=NEW."messageEn";
  END IF;
  IF fa IS NULL THEN RETURN NULL; END IF;
  SELECT * INTO r FROM "HiringRequest" WHERE id=rid;
  url:='/talent?request='||rid;
  IF candidate IS NOT NULL AND r.stage=4 THEN url:=url||'#candidate-'||candidate; END IF;
  IF activity_type='APPROVED' AND NOT EXISTS (SELECT FROM "RequestApproval" WHERE "requestId"=rid AND status='PENDING') THEN RETURN NULL; END IF;
  PERFORM soul_send(u.id,r.code||' · '||fa,r.code||' · '||en,url,r."positionTitle",r."positionTitleEn")
    FROM "User" u WHERE u.role='HR_MANAGER'
    OR (u.role IN ('CEO','DEPARTMENT_MANAGER') AND (u.role='CEO' OR u."departmentId"=r."departmentId")
       AND (u.id=r."requestedById" OR u."employeeId"=r."hiringOwnerId" OR u."employeeId"=interviewer OR u."departmentId"=r."departmentId"))
    OR (r.status IN ('REJECTED','CANCELLED','LOCKED') AND u.role IN ('CEO','FINANCE_MANAGER')
        AND EXISTS(SELECT FROM "RequestApproval" a WHERE a."requestId"=rid AND a.role=u.role));
  IF activity_type='OWNER_SET' OR interviewer IS NOT NULL THEN
    PERFORM soul_send(id,fa,en,'/me?tab=inbox'||CASE WHEN interviewer IS NULL THEN '#owner-'||rid
      WHEN to_jsonb(NEW)->>'status'='SCHEDULED' THEN '#interview-'||NEW.id ELSE '' END,r.code,r.code)
    FROM "User" WHERE "employeeId"=coalesce(interviewer,r."hiringOwnerId")
      AND (role IN ('EMPLOYEE','FINANCE_MANAGER') OR (role='DEPARTMENT_MANAGER' AND "departmentId" IS DISTINCT FROM r."departmentId"));
  END IF;
  RETURN NULL;
END $$;

CREATE OR REPLACE TRIGGER soul_decision AFTER INSERT OR UPDATE OF status ON "RequestApproval"
FOR EACH ROW EXECUTE FUNCTION soul_talent_event();
CREATE OR REPLACE TRIGGER soul_stage AFTER UPDATE ON "HiringRequest"
FOR EACH ROW WHEN (OLD.status<>NEW.status OR OLD.stage<>NEW.stage) EXECUTE FUNCTION soul_talent_event();
CREATE OR REPLACE TRIGGER soul_activity AFTER INSERT ON "Activity"
FOR EACH ROW WHEN (NEW.type IN ('OWNER_SET','JD_UPDATED','JD_STATUS','APPROVED')) EXECUTE FUNCTION soul_talent_event();
CREATE OR REPLACE TRIGGER soul_resume AFTER INSERT ON "Candidate" FOR EACH ROW EXECUTE FUNCTION soul_talent_event();
CREATE OR REPLACE TRIGGER soul_choice AFTER INSERT ON "CandidateEvent"
FOR EACH ROW WHEN (NEW.type IN ('SELECT','REJECT','RESTORE')) EXECUTE FUNCTION soul_talent_event();
CREATE OR REPLACE TRIGGER soul_interview AFTER INSERT OR UPDATE OF status ON "Interview"
FOR EACH ROW EXECUTE FUNCTION soul_talent_event();
CREATE OR REPLACE TRIGGER soul_offer AFTER INSERT OR UPDATE OF salary,"startDate" ON "Offer"
FOR EACH ROW EXECUTE FUNCTION soul_talent_event();

-- Deferred so nested AnnouncementDepartment inserts are visible even for multiple departments.
CREATE OR REPLACE FUNCTION soul_announce(a "Announcement") RETURNS void LANGUAGE sql AS $$
  SELECT soul_send(u.id,a.title,a."titleEn",'/me?announcement='||a.id)
  FROM "User" u JOIN "Employee" e ON e.id=u."employeeId"
  LEFT JOIN "Position" p ON p.id=e."positionId" LEFT JOIN "Team" t ON t.id=p."teamId"
  WHERE e.status='ACTIVE' AND (a.scope='ALL' OR EXISTS (
    SELECT FROM "AnnouncementDepartment" d WHERE d."announcementId"=a.id
    AND d."departmentId"=coalesce(p."departmentId",t."departmentId")))
  AND NOT EXISTS (SELECT FROM "AnnouncementRead" WHERE "employeeId"=e.id AND "announcementId"=a.id)
  AND NOT EXISTS (SELECT FROM "Notification" WHERE "userId"=u.id AND link='/me?announcement='||a.id);
$$;
CREATE OR REPLACE FUNCTION soul_inbox() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP='DELETE' THEN
    DELETE FROM "Notification" WHERE link='/me?announcement='||OLD.id;
  ELSIF TG_TABLE_NAME='AnnouncementRead' THEN
    UPDATE "Notification" SET read=true WHERE link='/me?announcement='||NEW."announcementId"
      AND "userId" IN (SELECT id FROM "User" WHERE "employeeId"=NEW."employeeId");
  ELSE
    PERFORM soul_announce(NEW);
  END IF;
  RETURN NULL;
END $$;
DROP TRIGGER IF EXISTS soul_announcement ON "Announcement";
CREATE CONSTRAINT TRIGGER soul_announcement AFTER INSERT ON "Announcement" DEFERRABLE INITIALLY DEFERRED
FOR EACH ROW EXECUTE FUNCTION soul_inbox();
CREATE OR REPLACE TRIGGER soul_removed AFTER DELETE ON "Announcement" FOR EACH ROW EXECUTE FUNCTION soul_inbox();
CREATE OR REPLACE TRIGGER soul_read AFTER INSERT ON "AnnouncementRead" FOR EACH ROW EXECUTE FUNCTION soul_inbox();

CREATE OR REPLACE FUNCTION soul_people_event() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE emp text; fa text; en text; hr text; personal text; e "Employee";
BEGIN
  IF TG_TABLE_NAME='MaturityAction' THEN
    PERFORM soul_send(id,'برنامه بهبود به‌روز شد','Improvement plan updated','/reports?section=actions#action-'||NEW.id,NEW.action,NEW.action)
    FROM "User" WHERE role IN ('HR_MANAGER','CEO');
    RETURN NULL;
  ELSIF TG_TABLE_NAME='OrgDocumentDepartment' THEN
    PERFORM soul_send(u.id,'سند سازمانی جدید','New organization document','/me?tab=inbox#document-'||NEW."documentId")
    FROM "User" u JOIN "Employee" x ON x.id=u."employeeId" JOIN "Position" p ON p.id=x."positionId"
    LEFT JOIN "Team" t ON t.id=p."teamId"
    WHERE x.status='ACTIVE' AND coalesce(p."departmentId",t."departmentId")=NEW."departmentId";
    RETURN NULL;
  ELSIF TG_TABLE_NAME='Employee' THEN
    emp:=NEW.id;
  ELSE
    emp:=NEW."employeeId";
  END IF;
  SELECT * INTO e FROM "Employee" WHERE id=emp;
  hr:='/hr?employee='||emp;
  personal:='/me?tab=profile';
  CASE TG_TABLE_NAME
    WHEN 'Employee' THEN
      IF TG_OP='INSERT' THEN
        fa:='پرونده کارمند ایجاد شد'; en:='Employee profile created';
      ELSIF OLD.status='PENDING' AND NEW.status<>'PENDING' THEN
        fa:='پروفایل تکمیل شد'; en:='Profile completed';
      ELSIF OLD."positionId" IS DISTINCT FROM NEW."positionId" THEN
        fa:='جایگاه سازمانی تغییر کرد'; en:='Position changed';
      ELSE RETURN NULL;
      END IF;
    WHEN 'OnboardingLink' THEN
      fa:='لطفاً پروفایل خود را تکمیل کنید'; en:='Please complete your profile'; hr:=NULL;
    WHEN 'OnboardingRecord' THEN
      hr:='/hr?onboarding='||NEW.id||'#on-'||NEW.id; personal:='/me?tab=inbox';
      IF NEW.status='COMPLETED' THEN fa:='آنبوردینگ تکمیل شد'; en:='Onboarding complete';
      ELSE fa:='چک‌لیست آنبوردینگ آماده است'; en:='Onboarding checklist ready'; END IF;
    WHEN 'OffboardingRequest' THEN
      personal:='/me?tab=inbox';
      hr:='/hr?offboarding='||NEW.id||'#off-'||NEW.id;
      IF NEW.status='REQUESTED' THEN fa:='درخواست خروج ثبت شد'; en:='Exit requested';
      ELSIF NEW.status='APPROVED' THEN fa:='خروج تأیید شد و چک‌لیست آماده است'; en:='Exit approved, checklist ready';
      ELSE fa:='چک‌لیست خروج تکمیل شد'; en:='Exit checklist complete'; END IF;
    WHEN 'PayrollRow' THEN
      hr:=NULL; personal:='/me?tab=payments#payment-'||NEW.id;
      IF NEW.status='PAID' THEN fa:='پرداخت حقوق ثبت شد'; en:='Payment recorded';
      ELSE fa:='فیش حقوقی به‌روز شد'; en:='Payslip updated'; END IF;
    WHEN 'WorkReport' THEN
      hr:=hr||'&report='||NEW.id||'#report-'||NEW.id;
      fa:='گزارش کار جدید'; en:='New work report'; personal:=NULL;
    WHEN 'EmployeeDocument' THEN
      hr:=hr||'&document='||NEW.id||'#file-'||NEW.id;
      fa:='سند پرسنلی ثبت شد'; en:='Employee document added'; personal:=NULL;
  END CASE;
  IF hr IS NOT NULL THEN
    PERFORM soul_send(id,fa,en,hr,e.name,e."nameEn") FROM "User" WHERE role IN ('HR_MANAGER','CEO')
      AND (personal IS NULL OR "employeeId" IS DISTINCT FROM emp);
  END IF;
  IF personal IS NOT NULL THEN
    PERFORM soul_send(id,fa,en,personal) FROM "User" WHERE "employeeId"=emp;
  END IF;
  RETURN NULL;
END $$;
CREATE OR REPLACE TRIGGER soul_employee AFTER INSERT OR UPDATE OF status,"positionId" ON "Employee"
FOR EACH ROW EXECUTE FUNCTION soul_people_event();
CREATE OR REPLACE TRIGGER soul_profile AFTER INSERT ON "OnboardingLink"
FOR EACH ROW WHEN (NEW.status='NEW') EXECUTE FUNCTION soul_people_event();
CREATE OR REPLACE TRIGGER soul_onboarding AFTER INSERT ON "OnboardingRecord" FOR EACH ROW EXECUTE FUNCTION soul_people_event();
CREATE OR REPLACE TRIGGER soul_progress AFTER UPDATE ON "OnboardingRecord"
FOR EACH ROW WHEN (OLD.status<>NEW.status) EXECUTE FUNCTION soul_people_event();
CREATE OR REPLACE TRIGGER soul_exit AFTER INSERT OR UPDATE OF status ON "OffboardingRequest" FOR EACH ROW EXECUTE FUNCTION soul_people_event();
CREATE OR REPLACE TRIGGER soul_payment AFTER INSERT ON "PayrollRow" FOR EACH ROW EXECUTE FUNCTION soul_people_event();
CREATE OR REPLACE TRIGGER soul_pay_change AFTER UPDATE ON "PayrollRow"
FOR EACH ROW WHEN (OLD.status<>NEW.status OR OLD."finalAmount"<>NEW."finalAmount") EXECUTE FUNCTION soul_people_event();
CREATE OR REPLACE TRIGGER soul_report AFTER INSERT ON "WorkReport" FOR EACH ROW EXECUTE FUNCTION soul_people_event();
CREATE OR REPLACE TRIGGER soul_file AFTER INSERT ON "EmployeeDocument" FOR EACH ROW EXECUTE FUNCTION soul_people_event();
CREATE OR REPLACE TRIGGER soul_document AFTER INSERT ON "OrgDocumentDepartment" FOR EACH ROW EXECUTE FUNCTION soul_people_event();
CREATE OR REPLACE TRIGGER soul_plan AFTER INSERT OR UPDATE OF status ON "MaturityAction" FOR EACH ROW EXECUTE FUNCTION soul_people_event();

CREATE OR REPLACE FUNCTION soul_settings_event() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_TABLE_NAME='Connector' THEN
    PERFORM soul_send(id,'وضعیت اتصال تغییر کرد','Connector status changed',
      '/settings?tab=connectors#connector-'||NEW.id,NEW.name,NEW."nameEn")
      FROM "User" WHERE role IN ('HR_MANAGER','CEO');
  ELSE
    PERFORM soul_send(id,'زنجیره تأیید جذب تغییر کرد','Hiring approval settings changed','/settings?tab=approval')
      FROM "User" WHERE role IN ('HR_MANAGER','CEO');
  END IF;
  RETURN NULL;
END $$;
CREATE OR REPLACE TRIGGER soul_connector AFTER UPDATE ON "Connector"
FOR EACH ROW WHEN (OLD.status<>NEW.status) EXECUTE FUNCTION soul_settings_event();
CREATE OR REPLACE TRIGGER soul_config AFTER INSERT ON "ApprovalConfiguration" FOR EACH ROW EXECUTE FUNCTION soul_settings_event();

UPDATE "Notification" n SET link='/talent?request='||r.id||'&approval='||a.id
FROM "HiringRequest" r JOIN "RequestApproval" a ON a."requestId"=r.id
JOIN "User" u ON u.role=a.role
WHERE n.link='/talent' AND n."userId"=u.id
  AND n."titleEn"='Hiring request '||r.code||' needs your approval'
  AND (u.role<>'DEPARTMENT_MANAGER' OR u."departmentId"=r."departmentId");
UPDATE "Notification" n SET link='/talent?request='||r.id
FROM "HiringRequest" r WHERE n.link='/talent' AND n."titleEn"=r.code||' is ready for its job description';

-- Backfill outstanding work without resurrecting dismissed notifications.
SELECT soul_approval(a) FROM "RequestApproval" a;
SELECT soul_announce(a) FROM "Announcement" a;
COMMIT;

-- SOUL_LIVE_SYNC_V1
BEGIN;
SET LOCAL lock_timeout='5s';
CREATE SCHEMA IF NOT EXISTS soul_sync;

-- Transactional invalidation. Different writers normally touch different slots.
-- A rollback discards both the projections and the revision. No PII in the signal.
CREATE TABLE IF NOT EXISTS soul_sync.clock (
  slot smallint PRIMARY KEY, stamp uuid NOT NULL
);
CREATE OR REPLACE FUNCTION soul_sync.changed() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  INSERT INTO soul_sync.clock VALUES ((txid_current()%128)::smallint, gen_random_uuid())
  ON CONFLICT (slot) DO UPDATE SET stamp=excluded.stamp;
  PERFORM pg_notify('soul_changed',TG_TABLE_NAME);
  RETURN NULL;
END $$;

-- Employee owns display names. Login identity and role/scope are independent.
CREATE OR REPLACE FUNCTION soul_sync.account() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE person record;
BEGIN
  SELECT name,"nameEn" INTO person FROM "Employee" WHERE id=NEW."employeeId" FOR SHARE;
  IF FOUND THEN
    NEW.name:=person.name; NEW."nameEn":=person."nameEn";
  END IF;
  RETURN NEW;
END $$;
CREATE OR REPLACE TRIGGER soul_account_name BEFORE INSERT OR UPDATE OF "employeeId",name,"nameEn" ON "User"
FOR EACH ROW WHEN (NEW."employeeId" IS NOT NULL) EXECUTE FUNCTION soul_sync.account();

-- Open hiring requests use the directory. Keep closed records and signed offers frozen.
CREATE OR REPLACE FUNCTION soul_sync.request_labels() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE src record;
BEGIN
  IF NEW.status IN ('CLOSED','CANCELLED','REJECTED','LOCKED') THEN RETURN NEW; END IF;
  SELECT name,"nameEn" INTO src FROM "User" WHERE id=NEW."requestedById" FOR SHARE;
  IF FOUND THEN NEW."requestedByName":=src.name; NEW."requestedByNameEn":=src."nameEn"; END IF;
  SELECT name,"nameEn" INTO src FROM "Employee" WHERE id=NEW."hiringOwnerId" FOR SHARE;
  IF FOUND THEN NEW."hiringOwnerName":=src.name; NEW."hiringOwnerNameEn":=src."nameEn";
  ELSIF NEW."hiringOwnerId" IS NULL AND TG_OP='UPDATE' AND OLD."hiringOwnerId" IS NOT NULL THEN
    NEW."hiringOwnerName":=NULL; NEW."hiringOwnerNameEn":=NULL;
  END IF;
  SELECT p.title,p."titleEn", t.name AS team,t."nameEn" AS team_en,
         d.name AS dept,d."nameEn" AS dept_en, d.id AS dept_id
  INTO src FROM "Position" p LEFT JOIN "Team" t ON t.id=p."teamId"
  LEFT JOIN "Department" d ON d.id=coalesce(p."departmentId",t."departmentId")
  WHERE p.id=NEW."positionId";
  IF FOUND AND src.dept_id IS NOT DISTINCT FROM NEW."departmentId" THEN
    NEW."positionTitle":=src.title; NEW."positionTitleEn":=src."titleEn";
    NEW."teamName":=src.team; NEW."teamNameEn":=src.team_en;
    NEW."departmentName":=coalesce(src.dept,NEW."departmentName");
    NEW."departmentNameEn":=coalesce(src.dept_en,NEW."departmentNameEn");
  END IF;
  RETURN NEW;
END $$;
CREATE OR REPLACE TRIGGER soul_request_labels BEFORE INSERT OR UPDATE ON "HiringRequest"
FOR EACH ROW EXECUTE FUNCTION soul_sync.request_labels();

-- Reproject only linked rows. No string replacement in free text or audit records.
CREATE OR REPLACE FUNCTION soul_sync.directory() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_TABLE_NAME='Employee' THEN
    UPDATE "User" SET name=NEW.name,"nameEn"=NEW."nameEn","updatedAt"=clock_timestamp()
    WHERE "employeeId"=NEW.id AND (name,"nameEn") IS DISTINCT FROM (NEW.name,NEW."nameEn");
    UPDATE "HiringRequest" SET "hiringOwnerName"=NEW.name
    WHERE "hiringOwnerId"=NEW.id AND status NOT IN ('CLOSED','CANCELLED','REJECTED','LOCKED');
  ELSIF TG_TABLE_NAME='User' THEN
    UPDATE "HiringRequest" SET "requestedByName"=NEW.name
    WHERE "requestedById"=NEW.id AND status NOT IN ('CLOSED','CANCELLED','REJECTED','LOCKED');
  ELSE
    UPDATE "HiringRequest" r SET "positionTitle"=p.title FROM "Position" p
    WHERE r."positionId"=p.id AND r.status NOT IN ('CLOSED','CANCELLED','REJECTED','LOCKED')
      AND CASE TG_TABLE_NAME WHEN 'Position' THEN p.id=NEW.id
        WHEN 'Team' THEN p."teamId"=NEW.id ELSE r."departmentId"=NEW.id END;
  END IF;
  RETURN NULL;
END $$;
DO $$
DECLARE entity text;
BEGIN
  FOREACH entity IN ARRAY ARRAY['Employee','User','Department','Team'] LOOP
    EXECUTE format('CREATE OR REPLACE TRIGGER soul_labels AFTER UPDATE ON %I
      FOR EACH ROW WHEN ((OLD.name,OLD."nameEn") IS DISTINCT FROM (NEW.name,NEW."nameEn"))
      EXECUTE FUNCTION soul_sync.directory()',entity);
  END LOOP;
END $$;
CREATE OR REPLACE TRIGGER soul_labels AFTER UPDATE ON "Position"
FOR EACH ROW WHEN ((OLD.title,OLD."titleEn",OLD."teamId",OLD."departmentId")
 IS DISTINCT FROM (NEW.title,NEW."titleEn",NEW."teamId",NEW."departmentId"))
EXECUTE FUNCTION soul_sync.directory();

-- Resolve the person behind an unread, generated notification by its exact route.
CREATE OR REPLACE VIEW soul_sync.inbox AS
 SELECT n.id,e.id AS person,e.name,e."nameEn" FROM "Notification" n
 LEFT JOIN "OnboardingRecord" o ON n.link='/hr?onboarding='||o.id||'#on-'||o.id
 LEFT JOIN "OffboardingRequest" f ON n.link='/hr?offboarding='||f.id||'#off-'||f.id
 JOIN "Employee" e ON e.id=coalesce(o."employeeId",f."employeeId",
   substring(n.link from '^/hr[?]employee=([a-zA-Z0-9_-]+)(&|$)'),
   CASE WHEN n."titleEn"='Set the first review goal' THEN substring(n.link from '^/growth[?]person=([a-zA-Z0-9_-]+)$') END)
 WHERE NOT n.read AND n.body IS NOT NULL AND n."titleEn" IN
 ('Employee profile created','Profile completed','Position changed','Onboarding complete',
 'Onboarding checklist ready','Exit requested','Exit approved, checklist ready','Exit checklist complete',
 'New work report','Employee document added','Set the first review goal');
CREATE OR REPLACE FUNCTION soul_sync.inbox_name() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  UPDATE "Notification" n SET body=NEW.name,"bodyEn"=NEW."nameEn"
  FROM soul_sync.inbox v WHERE v.id=n.id AND v.person=NEW.id AND NOT n.read;
  RETURN NULL;
END $$;
CREATE OR REPLACE TRIGGER soul_inbox_name AFTER UPDATE ON "Employee"
FOR EACH ROW WHEN ((OLD.name,OLD."nameEn") IS DISTINCT FROM (NEW.name,NEW."nameEn"))
EXECUTE FUNCTION soul_sync.inbox_name();

-- Reconcile existing installations without sending a second business notification.
UPDATE "User" u SET name=e.name,"nameEn"=e."nameEn","updatedAt"=clock_timestamp()
FROM "Employee" e WHERE e.id=u."employeeId" AND (u.name,u."nameEn") IS DISTINCT FROM (e.name,e."nameEn");
UPDATE "HiringRequest" SET "positionTitle"="positionTitle"
 WHERE status NOT IN ('CLOSED','CANCELLED','REJECTED','LOCKED');
UPDATE "Notification" n SET body=v.name,"bodyEn"=v."nameEn" FROM soul_sync.inbox v
 WHERE v.id=n.id AND NOT n.read AND (n.body,n."bodyEn") IS DISTINCT FROM (v.name,v."nameEn");

DO $$
DECLARE entity text;
BEGIN
  FOREACH entity IN ARRAY ARRAY['Employee','User','Position','Department','Team','HiringRequest',
    'RequestApproval','Candidate','Interview','Offer','JobDescription','OnboardingRecord','OnboardingItem',
    'OffboardingRequest','OffboardingItem','Announcement','OrgDocument','EmployeeDocument','WorkReport',
    'PayrollPeriod','PayrollRow','FirstReview','SkillRating','Competency','SkillRequirement','CareerTarget',
    'LearningPlan','Connector','MessageTemplate','StatusDefinition','ProcessEvidence','MaturityAction'] LOOP
    EXECUTE format('CREATE OR REPLACE TRIGGER soul_changed AFTER INSERT OR UPDATE OR DELETE ON %I
      FOR EACH ROW EXECUTE FUNCTION soul_sync.changed()',entity);
  END LOOP;
END $$;
COMMIT;
-- SOUL_ATS_07
BEGIN;
SET LOCAL lock_timeout='8s';
-- Internal tables live outside Prisma's managed public schema.
CREATE TABLE IF NOT EXISTS soul_sync.person(
 id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
 email text NOT NULL UNIQUE, name text NOT NULL, phone text NOT NULL DEFAULT '',
 created timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS person_phone ON soul_sync.person(phone);
CREATE TABLE IF NOT EXISTS soul_sync.cv(
 id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
 person text REFERENCES soul_sync.person,
 target text REFERENCES "HiringRequest"(id) ON DELETE SET NULL,
 actor text, filename text NOT NULL, ext text NOT NULL, digest text UNIQUE,
 payload bytea, content text NOT NULL DEFAULT '', fields jsonb NOT NULL DEFAULT '{}',
 state text NOT NULL CHECK(state IN ('queued','working','review','failed','ready')),
 lease timestamptz, attempts int NOT NULL DEFAULT 0, created timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE INDEX IF NOT EXISTS cv_person ON soul_sync.cv(person,created DESC);
CREATE INDEX IF NOT EXISTS cv_state ON soul_sync.cv(state,created);
CREATE TABLE IF NOT EXISTS soul_sync.application(
 candidate text PRIMARY KEY REFERENCES "Candidate"(id) ON DELETE CASCADE,
 cv text NOT NULL REFERENCES soul_sync.cv
);
CREATE INDEX IF NOT EXISTS application_cv ON soul_sync.application(cv);
-- Preserve existing applications and versions on edit. No matching by name.
CREATE OR REPLACE FUNCTION soul_sync.capture(c "Candidate", chosen text) RETURNS void LANGUAGE plpgsql AS $$
DECLARE p text; v text; mail text:=lower(trim(c.email)); tel text:=right(regexp_replace(coalesce(c.phone,''),'[^0-9]','','g'),10);
BEGIN
 IF chosen IS NOT NULL AND chosen<>'' THEN
  SELECT x.id INTO STRICT v FROM soul_sync.cv x JOIN soul_sync.person a ON a.id=x.person
    WHERE x.id=chosen AND a.email=mail AND x.state='ready';
 ELSE
  INSERT INTO soul_sync.person(email,name,phone) VALUES(mail,c.name,tel)
    ON CONFLICT(email) DO UPDATE SET email=excluded.email RETURNING id INTO p;
  INSERT INTO soul_sync.cv(person,filename,ext,content,fields,state,created)
    VALUES(p,'Manual','txt',coalesce(c."resumeText",''),jsonb_build_object('name',c.name,'email',mail,'phone',c.phone,
      'skills',c.skills,'education',c.education,'experience',c.experience),'ready',now()) RETURNING id INTO v;
 END IF;
 INSERT INTO soul_sync.application(candidate,cv) VALUES(c.id,v)
   ON CONFLICT(candidate) DO UPDATE SET cv=excluded.cv;
END $$;
CREATE OR REPLACE FUNCTION soul_sync.capture_candidate() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 PERFORM soul_sync.capture(NEW,current_setting('soul.cv',true));
 RETURN NULL;
END $$;
CREATE OR REPLACE TRIGGER ats_intake AFTER INSERT OR UPDATE OF name,email,phone,"resumeText" ON "Candidate"
FOR EACH ROW EXECUTE FUNCTION soul_sync.capture_candidate();
DO $$
DECLARE c "Candidate";
BEGIN
 FOR c IN SELECT * FROM "Candidate" x WHERE NOT EXISTS(SELECT FROM soul_sync.application a WHERE a.candidate=x.id) ORDER BY x."createdAt"
 LOOP PERFORM soul_sync.capture(c,NULL); END LOOP;
END $$;
CREATE OR REPLACE TRIGGER ats_ready AFTER UPDATE OF state ON soul_sync.cv
FOR EACH ROW WHEN(NEW.state='ready') EXECUTE FUNCTION soul_sync.changed();
COMMIT;
-- SOUL_ATS_08
BEGIN;
SET LOCAL lock_timeout='5s';
CREATE TABLE IF NOT EXISTS soul_sync.pool(
 person text PRIMARY KEY REFERENCES soul_sync.person(id) ON DELETE CASCADE,
 category text NOT NULL CHECK (category IN ('future','available','other','revisit','archived')),
 tags text NOT NULL DEFAULT '',note text NOT NULL DEFAULT '',
 due date, actor text NOT NULL, revision text NOT NULL DEFAULT gen_random_uuid()::text,
 updated timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS pool_reminder ON soul_sync.pool(category,due);
CREATE INDEX IF NOT EXISTS cv_latest ON soul_sync.cv(person,created DESC,id DESC) WHERE state='ready';
CREATE OR REPLACE TRIGGER pool_change AFTER INSERT OR UPDATE OR DELETE ON soul_sync.pool
FOR EACH ROW EXECUTE FUNCTION soul_sync.changed();

-- A newly published job opens a scoped rediscovery view; never apply on behalf of someone.
CREATE OR REPLACE FUNCTION soul_sync.rediscover() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF EXISTS(SELECT FROM soul_sync.pool WHERE category<>'archived') THEN
   INSERT INTO "Notification" (id,"userId",title,"titleEn",link,body,"bodyEn")
   SELECT gen_random_uuid()::text,u.id,'بررسی بانک استعدادها','Review talent pool',
     '/resumes/discover?job='||NEW.id||'&pool=active', NEW.code||' · '||NEW."positionTitle",
     NEW.code||' · '||NEW."positionTitleEn"
   FROM "User" u WHERE u.role IN ('CEO','HR_MANAGER') AND u."isActive"
    AND NOT EXISTS(SELECT FROM "Notification" n WHERE n."userId"=u.id AND n.link='/resumes/discover?job='||NEW.id||'&pool=active');
 END IF;
 RETURN NULL;
END $$;
CREATE OR REPLACE TRIGGER pool_job AFTER UPDATE OF stage ON "HiringRequest"
FOR EACH ROW WHEN(OLD.stage=2 AND NEW.stage=3 AND NEW.status='APPROVED') EXECUTE FUNCTION soul_sync.rediscover();
COMMIT;

-- SOUL_ATS_09
BEGIN;
SET LOCAL lock_timeout='5s';
CREATE INDEX IF NOT EXISTS soul_scheduled_day ON "Interview"(date,"interviewerId") WHERE status='SCHEDULED';
CREATE OR REPLACE FUNCTION soul_sync.close_interviews() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 UPDATE "Interview" SET status='CANCELLED',"updatedAt"=now()
 WHERE "requestId"=NEW.id AND status='SCHEDULED';
 RETURN NULL;
END $$;
CREATE OR REPLACE TRIGGER soul_close_interviews AFTER UPDATE ON "HiringRequest"
FOR EACH ROW WHEN(OLD.stage=4 AND (NEW.stage<>4 OR NEW.status<>'APPROVED')) EXECUTE FUNCTION soul_sync.close_interviews();
COMMIT;
