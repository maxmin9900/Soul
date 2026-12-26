BEGIN;
SET LOCAL lock_timeout='5s';
-- CreateTable
CREATE TABLE IF NOT EXISTS "Competency" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "description" TEXT NOT NULL,

    CONSTRAINT "Competency_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "SkillRequirement" (
    "positionId" TEXT NOT NULL,
    "skillId" TEXT NOT NULL,
    "level" INTEGER NOT NULL CHECK ("level" BETWEEN 1 AND 5),

    CONSTRAINT "SkillRequirement_pkey" PRIMARY KEY ("positionId","skillId")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "SkillRating" (
    "employeeId" TEXT NOT NULL,
    "skillId" TEXT NOT NULL,
    "selfLevel" INTEGER CHECK ("selfLevel" BETWEEN 0 AND 5),
    "selfEvidence" TEXT,
    "verified" INTEGER CHECK ("verified" BETWEEN 0 AND 5),
    "evidence" TEXT,
    "reviewerId" TEXT,
    "verifiedAt" TIMESTAMP(3),

    CONSTRAINT "SkillRating_pkey" PRIMARY KEY ("employeeId","skillId")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "CareerTarget" (
    "employeeId" TEXT NOT NULL,
    "positionId" TEXT NOT NULL,
    "due" DATE NOT NULL,
    "motivation" TEXT NOT NULL,

    CONSTRAINT "CareerTarget_pkey" PRIMARY KEY ("employeeId")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "LearningPlan" (
    "id" TEXT NOT NULL,
    "employeeId" TEXT NOT NULL,
    "skillId" TEXT NOT NULL,
    "target" INTEGER NOT NULL CHECK ("target" BETWEEN 1 AND 5),
    "activity" TEXT NOT NULL,
    "measure" TEXT NOT NULL,
    "due" DATE NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'OPEN',
    "result" TEXT,
    "feedback" TEXT,
    "source" TEXT NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LearningPlan_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "Competency_key_key" ON "Competency"("key");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "LearningPlan_employeeId_status_idx" ON "LearningPlan"("employeeId", "status");

-- AddForeignKey
DO $$ BEGIN
  IF NOT EXISTS (SELECT FROM pg_constraint WHERE conrelid='"SkillRequirement"'::regclass AND conname='SkillRequirement_positionId_fkey') THEN
    ALTER TABLE "SkillRequirement" ADD CONSTRAINT "SkillRequirement_positionId_fkey" FOREIGN KEY ("positionId") REFERENCES "Position"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

-- AddForeignKey
DO $$ BEGIN
  IF NOT EXISTS (SELECT FROM pg_constraint WHERE conrelid='"SkillRequirement"'::regclass AND conname='SkillRequirement_skillId_fkey') THEN
    ALTER TABLE "SkillRequirement" ADD CONSTRAINT "SkillRequirement_skillId_fkey" FOREIGN KEY ("skillId") REFERENCES "Competency"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
END $$;

-- AddForeignKey
DO $$ BEGIN
  IF NOT EXISTS (SELECT FROM pg_constraint WHERE conrelid='"SkillRating"'::regclass AND conname='SkillRating_employeeId_fkey') THEN
    ALTER TABLE "SkillRating" ADD CONSTRAINT "SkillRating_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "Employee"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

-- AddForeignKey
DO $$ BEGIN
  IF NOT EXISTS (SELECT FROM pg_constraint WHERE conrelid='"SkillRating"'::regclass AND conname='SkillRating_skillId_fkey') THEN
    ALTER TABLE "SkillRating" ADD CONSTRAINT "SkillRating_skillId_fkey" FOREIGN KEY ("skillId") REFERENCES "Competency"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
END $$;

-- AddForeignKey
DO $$ BEGIN
  IF NOT EXISTS (SELECT FROM pg_constraint WHERE conrelid='"CareerTarget"'::regclass AND conname='CareerTarget_employeeId_fkey') THEN
    ALTER TABLE "CareerTarget" ADD CONSTRAINT "CareerTarget_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "Employee"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

-- AddForeignKey
DO $$ BEGIN
  IF NOT EXISTS (SELECT FROM pg_constraint WHERE conrelid='"CareerTarget"'::regclass AND conname='CareerTarget_positionId_fkey') THEN
    ALTER TABLE "CareerTarget" ADD CONSTRAINT "CareerTarget_positionId_fkey" FOREIGN KEY ("positionId") REFERENCES "Position"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

-- AddForeignKey
DO $$ BEGIN
  IF NOT EXISTS (SELECT FROM pg_constraint WHERE conrelid='"LearningPlan"'::regclass AND conname='LearningPlan_employeeId_fkey') THEN
    ALTER TABLE "LearningPlan" ADD CONSTRAINT "LearningPlan_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "Employee"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

-- AddForeignKey
DO $$ BEGIN
  IF NOT EXISTS (SELECT FROM pg_constraint WHERE conrelid='"LearningPlan"'::regclass AND conname='LearningPlan_skillId_fkey') THEN
    ALTER TABLE "LearningPlan" ADD CONSTRAINT "LearningPlan_skillId_fkey" FOREIGN KEY ("skillId") REFERENCES "Competency"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
END $$;

COMMIT;
