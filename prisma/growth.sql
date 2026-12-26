-- Additive upgrade for existing PostgreSQL installations. Does not seed or alter employees.
BEGIN;
SET LOCAL lock_timeout='5s';
CREATE TABLE IF NOT EXISTS "FirstReview" (
  "employeeId" text PRIMARY KEY REFERENCES "Employee"(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  stage text NOT NULL CHECK (stage IN ('REFLECT','REVIEW','PRACTICE','DONE')),
  goal text NOT NULL, measure text NOT NULL, due date NOT NULL,
  reflection text, "reflectionBy" text, feedback text, development text,
  "followUp" date, outcome text,
  "createdAt" timestamp(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" timestamp(3) NOT NULL
);
SELECT "employeeId", stage, goal, measure, due, reflection, "reflectionBy", feedback,
       development, "followUp", outcome, "createdAt", "updatedAt" FROM "FirstReview" LIMIT 0;
ALTER TABLE "OffboardingRequest" ADD COLUMN IF NOT EXISTS "exitDepartmentId" TEXT,
  ADD COLUMN IF NOT EXISTS "exitTeamId" TEXT, ADD COLUMN IF NOT EXISTS "exitReason" TEXT;
COMMIT;
