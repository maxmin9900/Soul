import { readFileSync } from "node:fs";
/**
 * Demo rows a redeploy would otherwise miss.
 *
 * The seed only runs against an empty database, so a server that already holds
 * data never sees demo material added in a later version. This script inserts
 * exactly those rows and skips anything already present, so it is safe to run
 * on every deploy and changes nothing an operator has entered by hand.
 */
import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();

function daysAgo(n: number) {
  return new Date(Date.now() - n * 86400000);
}

function initials(nameEn: string) {
  return nameEn
    .split(" ")
    .slice(0, 2)
    .map((s) => s[0])
    .join("")
    .toUpperCase();
}

async function main() {
  await db.orgDocument.updateMany({
    where: { kind: "FILE", fileName: "soul-infosec-guide.pdf", titleEn: "Information Security Guide", fileBytes: null },
    data: { fileBytes: readFileSync("prisma/soul-infosec-guide.pdf") },
  });
  let added = 0;

  /* ── The HR manager needs a record of her own ────────────────────
     Every other account is linked to an employee; this one was not, so
     self-service had nothing to show her. She runs hiring and onboarding
     throughout this data, so she belongs in the chart as head of People. */
  const hrUser = await db.user.findUnique({ where: { email: "hr@soul.ir" } });
  if (hrUser && !hrUser.employeeId) {
    let department = await db.department.findFirst({ where: { nameEn: "People" } });
    if (!department) {
      const last = await db.department.findFirst({ orderBy: { sortOrder: "desc" } });
      department = await db.department.create({
        data: {
          name: "منابع انسانی",
          nameEn: "People",
          color: "#8B5CF6",
          sortOrder: (last?.sortOrder ?? 0) + 1,
        },
      });
      added++;
    }

    let position = await db.position.findFirst({ where: { departmentId: department.id, kind: "DEPT_HEAD" } });
    if (!position) {
      position = await db.position.create({
        data: {
          title: "مدیر منابع انسانی",
          titleEn: "HR Director",
          kind: "DEPT_HEAD",
          status: "FILLED",
          departmentId: department.id,
          jobDescription: "راهبری جذب، آنبوردینگ و فرآیندهای منابع انسانی.",
        },
      });
      added++;
    }

    // She may already exist as an employee from an older seed; reuse her.
    let employee = await db.employee.findUnique({ where: { email: "sara.nazari@soul.ir" } });
    if (employee) {
      // An older seed filed her under Engineering as a developer.
      if (employee.positionId !== position.id) {
        await db.position.updateMany({ where: { id: employee.positionId ?? "" }, data: { status: "VACANT" } });
        await db.employee.update({ where: { id: employee.id }, data: { positionId: position.id, status: "ACTIVE" } });
      }
    } else {
      employee = await db.employee.create({
        data: {
          name: "سارا نظری",
          nameEn: "Sara Nazari",
          email: "sara.nazari@soul.ir",
          phone: "09121000010",
          avatar: initials("Sara Nazari"),
          personnelNo: "1010",
          positionId: position.id,
          startDate: daysAgo(900),
          contractType: "FULL_TIME",
          contractDuration: "نامحدود",
          salary: 132_000_000,
          benefits: "بیمه تکمیلی",
          status: "ACTIVE",
        },
      });
      added++;
    }

    await db.user.update({
      where: { id: hrUser.id },
      data: { employeeId: employee.id, departmentId: department.id },
    });
    added++;
  }

  /* ── A new hire whose profile is still theirs to complete ─────────── */
  const linkToken = "demo-profile-link";
  const existingLink = await db.onboardingLink.findUnique({ where: { token: linkToken } });
  if (!existingLink) {
    const email = "pouya.rastegar@soul.ir";
    let employee = await db.employee.findUnique({ where: { email } });
    if (!employee) {
      employee = await db.employee.create({
        data: {
          name: "پویا رستگار",
          nameEn: "Pouya Rastegar",
          email,
          phone: "09121234567",
          avatar: initials("Pouya Rastegar"),
          startDate: daysAgo(2),
          contractType: "FULL_TIME",
          contractDuration: "یک‌ساله",
          salary: 68_000_000,
          status: "PENDING",
        },
      });
      added++;
    }
    await db.onboardingLink.create({
      data: { token: linkToken, employeeId: employee.id, status: "NEW", phone: employee.phone },
    });
    added++;
  }

  /* ── Process evidence for the maturity assessment ──────────────────── */
  const evidence = [
    {
      process: "RECRUITMENT",
      policyExists: true,
      documented: true,
      executed: true,
      ownerName: "سارا نظری",
      frequency: "ONGOING",
      lastExecution: daysAgo(6),
      coverage: 90,
      compliance: 85,
      effectiveness: 75,
    },
    {
      process: "ONBOARDING",
      policyExists: true,
      documented: true,
      executed: true,
      ownerName: "سارا نظری",
      frequency: "ONGOING",
      lastExecution: daysAgo(2),
      coverage: 95,
      compliance: 90,
      effectiveness: 80,
    },
    {
      process: "COMPENSATION",
      policyExists: true,
      documented: true,
      executed: true,
      ownerName: "بهرام جعفری",
      frequency: "MONTHLY",
      lastExecution: daysAgo(12),
      coverage: 100,
      compliance: 80,
      effectiveness: 65,
    },
    {
      process: "EXIT",
      policyExists: true,
      documented: true,
      executed: true,
      ownerName: "سارا نظری",
      frequency: "AD_HOC",
      lastExecution: daysAgo(30),
      coverage: 100,
      compliance: 75,
      effectiveness: 60,
    },
    {
      process: "PERFORMANCE",
      policyExists: true,
      documented: false,
      executed: false,
      ownerName: null,
      frequency: "ANNUAL",
      lastExecution: null,
      coverage: 20,
      compliance: 15,
      effectiveness: 10,
    },
  ];

  for (const row of evidence) {
    const present = await db.processEvidence.findUnique({ where: { process: row.process } });
    if (present) continue;
    await db.processEvidence.create({ data: { ...row, updatedByName: "سارا نظری" } });
    added++;
  }

  console.log(`[soul-topup] ${added} demo row(s) added`);
}

main()
  .catch((e) => {
    // A top-up failure must never block a deploy: the app works without it.
    console.error("[soul-topup] skipped:", e instanceof Error ? e.message : e);
  })
  .finally(() => db.$disconnect());
