import { readFileSync } from "node:fs";
/**
 * Demo data for Soul — mirrors the Figma reference organization exactly
 * (3 departments, 5 teams, 21 positions) so the UI matches the design review.
 *
 * Idempotent: wipes and rebuilds. Only ever run against a demo database.
 */
import { PrismaClient } from "@prisma/client";
import { randomBytes, scryptSync } from "crypto";

const db = new PrismaClient();

function hash(password: string) {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${scryptSync(password, salt, 64).toString("hex")}`;
}

const PW = hash("soul1234");

function daysAgo(n: number) {
  return new Date(Date.now() - n * 86400000);
}
function daysAhead(n: number) {
  return new Date(Date.now() + n * 86400000);
}

/* ── The reference organization ────────────────────────────────────────── */

type Pos = {
  titleEn: string;
  title: string;
  status: "FILLED" | "HIRING" | "VACANT";
  emp?: { nameEn: string; name: string; email: string; salary: number };
};

type TeamSpec = { nameEn: string; name: string; lead: Pos; members: Pos[] };
type DeptSpec = { key: string; nameEn: string; name: string; color: string; head: Pos; teams: TeamSpec[] };

const ORG: DeptSpec[] = [
  {
    key: "hr",
    nameEn: "People",
    name: "منابع انسانی",
    color: "#8B5CF6",
    head: {
      titleEn: "HR Director",
      title: "مدیر منابع انسانی",
      status: "FILLED",
      emp: { nameEn: "Sara Nazari", name: "سارا نظری", email: "sara.nazari@soul.ir", salary: 132_000_000 },
    },
    teams: [],
  },
  {
    key: "eng",
    nameEn: "Engineering",
    name: "مهندسی",
    color: "#2563EB",
    head: {
      titleEn: "Chief Technology Officer",
      title: "مدیر فناوری",
      status: "FILLED",
      emp: { nameEn: "Sina Ahmadi", name: "سینا احمدی", email: "sina.ahmadi@soul.ir", salary: 145_000_000 },
    },
    teams: [
      {
        nameEn: "Frontend Team",
        name: "تیم فرانت‌اند",
        lead: {
          titleEn: "Frontend Lead",
          title: "سرپرست فرانت‌اند",
          status: "FILLED",
          emp: { nameEn: "Negar Hosseini", name: "نگار حسینی", email: "negar.hosseini@soul.ir", salary: 98_000_000 },
        },
        members: [
          {
            titleEn: "React Developer",
            title: "توسعه‌دهنده React",
            status: "FILLED",
            emp: { nameEn: "Reza Moradi", name: "رضا مرادی", email: "reza.moradi@soul.ir", salary: 72_000_000 },
          },
          {
            titleEn: "React Developer",
            title: "توسعه‌دهنده React",
            status: "FILLED",
            emp: { nameEn: "Nima Sharifi", name: "نیما شریفی", email: "nima.sharifi@soul.ir", salary: 70_000_000 },
          },
          { titleEn: "UI/UX Designer", title: "طراح UI/UX", status: "HIRING" },
        ],
      },
      {
        nameEn: "Backend Team",
        name: "تیم بک‌اند",
        lead: {
          titleEn: "Backend Lead",
          title: "سرپرست بک‌اند",
          status: "FILLED",
          emp: { nameEn: "Dariush Fard", name: "داریوش فرد", email: "dariush.fard@soul.ir", salary: 102_000_000 },
        },
        members: [
          {
            titleEn: "Node.js Developer",
            title: "توسعه‌دهنده Node.js",
            status: "FILLED",
            emp: { nameEn: "Maryam Jalili", name: "مریم جلیلی", email: "maryam.jalili@soul.ir", salary: 76_000_000 },
          },
          { titleEn: "DevOps Engineer", title: "مهندس DevOps", status: "VACANT" },
          {
            titleEn: "QA Engineer",
            title: "مهندس QA",
            status: "FILLED",
            emp: { nameEn: "Ali Rezaei", name: "علی رضایی", email: "ali.rezaei@soul.ir", salary: 64_000_000 },
          },
        ],
      },
    ],
  },
  {
    key: "marketing",
    nameEn: "Marketing",
    name: "بازاریابی",
    color: "#F59E0B",
    head: { titleEn: "Marketing Director", title: "مدیر بازاریابی", status: "HIRING" },
    teams: [
      {
        nameEn: "Content Team",
        name: "تیم محتوا",
        lead: {
          titleEn: "Content Lead",
          title: "سرپرست محتوا",
          status: "FILLED",
          emp: { nameEn: "Leila Shirazi", name: "لیلا شیرازی", email: "leila.shirazi@soul.ir", salary: 82_000_000 },
        },
        members: [
          {
            titleEn: "Content Writer",
            title: "نویسنده محتوا",
            status: "FILLED",
            emp: { nameEn: "Parisa Tehrani", name: "پریسا تهرانی", email: "parisa.tehrani@soul.ir", salary: 52_000_000 },
          },
          { titleEn: "SEO Specialist", title: "متخصص سئو", status: "HIRING" },
        ],
      },
      {
        nameEn: "Brand Team",
        name: "تیم برند",
        lead: {
          titleEn: "Brand Lead",
          title: "سرپرست برند",
          status: "FILLED",
          emp: { nameEn: "Kamran Sadeghi", name: "کامران صادقی", email: "kamran.sadeghi@soul.ir", salary: 84_000_000 },
        },
        members: [
          { titleEn: "Graphic Designer", title: "طراح گرافیک", status: "HIRING" },
          {
            titleEn: "Social Media Manager",
            title: "مدیر شبکه‌های اجتماعی",
            status: "FILLED",
            emp: { nameEn: "Fatemeh Moosavi", name: "فاطمه موسوی", email: "fatemeh.moosavi@soul.ir", salary: 58_000_000 },
          },
        ],
      },
    ],
  },
  {
    key: "finance",
    nameEn: "Finance",
    name: "مالی",
    color: "#8B5CF6",
    head: {
      titleEn: "Chief Financial Officer",
      title: "مدیر مالی",
      status: "FILLED",
      emp: { nameEn: "Bahram Jafari", name: "بهرام جعفری", email: "bahram.jafari@soul.ir", salary: 138_000_000 },
    },
    teams: [
      {
        nameEn: "Accounting Team",
        name: "تیم حسابداری",
        lead: {
          titleEn: "Accounting Lead",
          title: "سرپرست حسابداری",
          status: "FILLED",
          emp: { nameEn: "Hamed Rostami", name: "حامد رستمی", email: "hamed.rostami@soul.ir", salary: 88_000_000 },
        },
        members: [
          {
            titleEn: "Senior Accountant",
            title: "حسابدار ارشد",
            status: "FILLED",
            emp: { nameEn: "Zahra Mousavi", name: "زهرا موسوی", email: "zahra.mousavi@soul.ir", salary: 66_000_000 },
          },
          { titleEn: "Accountant", title: "حسابدار", status: "VACANT" },
        ],
      },
    ],
  },
];

function initials(nameEn: string) {
  return nameEn
    .split(" ")
    .slice(0, 2)
    .map((s) => s[0])
    .join("")
    .toUpperCase();
}

async function main() {
  console.log("· clearing");
  // Order matters: children before parents.
  await db.$transaction([
    db.announcementRead.deleteMany(),
    db.announcement.deleteMany(),
    db.orgDocumentDepartment.deleteMany(),
    db.orgDocumentPosition.deleteMany(),
    db.orgDocument.deleteMany(),
    db.messageTemplate.deleteMany(),
    db.statusDefinition.deleteMany(),
    db.connector.deleteMany(),
    db.workReport.deleteMany(),
    db.maturityAction.deleteMany(),
    db.maturityAssessment.deleteMany(),
    db.processEvidence.deleteMany(),
    db.onboardingLink.deleteMany(),
    db.employeeDocument.deleteMany(),
    db.payrollRow.deleteMany(),
    db.payrollPeriod.deleteMany(),
    db.offboardingItem.deleteMany(),
    db.offboardingRequest.deleteMany(),
    db.onboardingItem.deleteMany(),
    db.onboardingRecord.deleteMany(),
    db.templateItem.deleteMany(),
    db.accessProvisioningTemplate.deleteMany(),
    db.activity.deleteMany(),
    db.notification.deleteMany(),
    db.offer.deleteMany(),
    db.interview.deleteMany(),
    db.candidateTask.deleteMany(),
    db.candidateEvent.deleteMany(),
    db.candidate.deleteMany(),
    db.jobDescription.deleteMany(),
    db.requestApproval.deleteMany(),
    db.hiringRequest.deleteMany(),
    db.approvalConfiguration.deleteMany(),
    db.auditLog.deleteMany(),
    db.session.deleteMany(),
    db.user.deleteMany(),
    db.employee.deleteMany(),
    db.position.deleteMany(),
    db.team.deleteMany(),
    db.department.deleteMany(),
  ]);

  /* ── CEO ─────────────────────────────────────────────────────────────── */
  console.log("· organization");
  const ceoPos = await db.position.create({
    data: {
      title: "مدیرعامل",
      titleEn: "Chief Executive Officer",
      kind: "CEO",
      status: "FILLED",
      jobDescription: "هدایت کلان سازمان، تعیین استراتژی و تأیید نهایی ساختار سازمانی.",
    },
  });
  const ceoEmp = await db.employee.create({
    data: {
      name: "آرش کریمی",
      nameEn: "Arash Karimi",
      email: "arash.karimi@soul.ir",
      phone: "09121000001",
      avatar: "AK",
      personnelNo: "1001",
      positionId: ceoPos.id,
      startDate: daysAgo(1500),
      contractType: "FULL_TIME",
      contractDuration: "نامحدود",
      salary: 220_000_000,
      benefits: "بیمه تکمیلی، خودرو سازمانی",
      status: "ACTIVE",
      nationalId: "0012345679",
      bankAccount: "1234567890",
      sheba: "IR670570028780010957775101",
      cardHolder: "آرش کریمی",
    },
  });

  const employeesByEmail = new Map<string, string>();
  employeesByEmail.set(ceoEmp.email, ceoEmp.id);

  const deptIds: Record<string, string> = {};
  const positionsByTitle = new Map<string, { id: string; deptKey: string }>();
  let sort = 0;

  for (const spec of ORG) {
    const dept = await db.department.create({
      data: { name: spec.name, nameEn: spec.nameEn, color: spec.color, sortOrder: sort++ },
    });
    deptIds[spec.key] = dept.id;

    // Department head — lives inside the department node (kind = DEPT_HEAD).
    const headPos = await db.position.create({
      data: {
        title: spec.head.title,
        titleEn: spec.head.titleEn,
        kind: "DEPT_HEAD",
        status: spec.head.status,
        departmentId: dept.id,
        jobDescription: `راهبری دپارتمان ${spec.name} و مالکیت اهداف آن.`,
      },
    });
    positionsByTitle.set(`${spec.key}:${spec.head.titleEn}`, { id: headPos.id, deptKey: spec.key });
    if (spec.head.emp) {
      const e = await db.employee.create({
        data: {
          name: spec.head.emp.name,
          nameEn: spec.head.emp.nameEn,
          email: spec.head.emp.email,
          phone: "0912" + Math.floor(1000000 + Math.random() * 8999999),
          avatar: initials(spec.head.emp.nameEn),
          personnelNo: String(1100 + employeesByEmail.size),
          positionId: headPos.id,
          startDate: daysAgo(900),
          contractType: "FULL_TIME",
          contractDuration: "نامحدود",
          salary: spec.head.emp.salary,
          benefits: "بیمه تکمیلی",
          status: "ACTIVE",
        },
      });
      employeesByEmail.set(e.email, e.id);
    }

    let teamSort = 0;
    for (const teamSpec of spec.teams) {
      const team = await db.team.create({
        data: { name: teamSpec.name, nameEn: teamSpec.nameEn, departmentId: dept.id, sortOrder: teamSort++ },
      });

      // Team lead — lives inside the team node (kind = TEAM_LEAD).
      const leadPos = await db.position.create({
        data: {
          title: teamSpec.lead.title,
          titleEn: teamSpec.lead.titleEn,
          kind: "TEAM_LEAD",
          status: teamSpec.lead.status,
          teamId: team.id,
          jobDescription: `سرپرستی ${teamSpec.name} و مدیریت روزانه اعضا.`,
        },
      });
      positionsByTitle.set(`${spec.key}:${teamSpec.lead.titleEn}`, { id: leadPos.id, deptKey: spec.key });
      if (teamSpec.lead.emp) {
        const e = await db.employee.create({
          data: {
            name: teamSpec.lead.emp.name,
            nameEn: teamSpec.lead.emp.nameEn,
            email: teamSpec.lead.emp.email,
            phone: "0912" + Math.floor(1000000 + Math.random() * 8999999),
            avatar: initials(teamSpec.lead.emp.nameEn),
            personnelNo: String(1100 + employeesByEmail.size),
            positionId: leadPos.id,
            startDate: daysAgo(700),
            contractType: "FULL_TIME",
            contractDuration: "نامحدود",
            salary: teamSpec.lead.emp.salary,
            status: "ACTIVE",
          },
        });
        employeesByEmail.set(e.email, e.id);
      }
      await db.team.update({ where: { id: team.id }, data: { leadNote: teamSpec.lead.title } });

      let memberSort = 0;
      for (const member of teamSpec.members) {
        const pos = await db.position.create({
          data: {
            title: member.title,
            titleEn: member.titleEn,
            kind: "MEMBER",
            status: member.status,
            teamId: team.id,
            sortOrder: memberSort++,
            jobDescription: `مسئولیت‌های ${member.title} در ${teamSpec.name}.`,
          },
        });
        positionsByTitle.set(`${spec.key}:${member.titleEn}`, { id: pos.id, deptKey: spec.key });
        if (member.emp) {
          const e = await db.employee.create({
            data: {
              name: member.emp.name,
              nameEn: member.emp.nameEn,
              email: member.emp.email,
              phone: "0912" + Math.floor(1000000 + Math.random() * 8999999),
              avatar: initials(member.emp.nameEn),
              personnelNo: String(1100 + employeesByEmail.size),
              positionId: pos.id,
              startDate: daysAgo(120 + memberSort * 40),
              contractType: "FULL_TIME",
              contractDuration: "یک‌ساله",
              contractEndDate: daysAhead(200 - memberSort * 30),
              salary: member.emp.salary,
              probationSalary: Math.round(member.emp.salary * 0.85),
              probationMonths: 3,
              status: "ACTIVE",
            },
          });
          employeesByEmail.set(e.email, e.id);
        }
      }
    }
  }

  /* ── People between roles ────────────────────────────────────────────────
     Employees who hold no position. They are the pool the Organization
     workspace offers when assigning someone to a vacant seat. */
  const bench = [
    { name: "شیوا رضوانی", nameEn: "Shiva Rezvani", email: "shiva.rezvani@soul.ir", salary: 74_000_000, national: "0024681350" },
    { name: "بهنام قاسمی", nameEn: "Behnam Ghasemi", email: "behnam.ghasemi@soul.ir", salary: 61_000_000, national: "0013579241" },
  ];
  for (const b of bench) {
    const e = await db.employee.create({
      data: {
        name: b.name,
        nameEn: b.nameEn,
        email: b.email,
        phone: "0912" + Math.floor(1000000 + Math.random() * 8999999),
        avatar: initials(b.nameEn),
        personnelNo: String(1200 + employeesByEmail.size),
        startDate: daysAgo(400),
        contractType: "FULL_TIME",
        contractDuration: "یک‌ساله",
        salary: b.salary,
        status: "INACTIVE",
        nationalId: b.national,
        bankAccount: "0" + Math.floor(100000000 + Math.random() * 899999999),
        sheba: "IR" + String(Math.floor(100000000000000000000000 + Math.random() * 8e23)).slice(0, 24),
      },
    });
    employeesByEmail.set(e.email, e.id);
  }

  /* ── A new hire who has not filled in their own details yet ────────────
     Everything HR can know is here; identity and bank data are deliberately
     blank, because only the person can enter them — through the unique link
     below, which opens the profile wizard at step 1. */
  const newHire = await db.employee.create({
    data: {
      name: "پویا رستگار",
      nameEn: "Pouya Rastegar",
      email: "pouya.rastegar@soul.ir",
      phone: "09121234567",
      avatar: initials("Pouya Rastegar"),
      personnelNo: String(1300 + employeesByEmail.size),
      startDate: daysAgo(2),
      contractType: "FULL_TIME",
      contractDuration: "یک‌ساله",
      salary: 68_000_000,
      status: "PENDING",
    },
  });
  employeesByEmail.set(newHire.email, newHire.id);
  await db.onboardingLink.create({
    data: {
      token: "demo-profile-link",
      employeeId: newHire.id,
      status: "NEW",
      phone: newHire.phone,
    },
  });

  /* ── Users ───────────────────────────────────────────────────────────── */
  console.log("· users");
  const ctoEmpId = employeesByEmail.get("sina.ahmadi@soul.ir")!;
  const cfoEmpId = employeesByEmail.get("bahram.jafari@soul.ir")!;
  const devEmpId = employeesByEmail.get("reza.moradi@soul.ir")!;
  const hrEmpId = employeesByEmail.get("sara.nazari@soul.ir")!;

  await db.user.createMany({
    data: [
      { email: "ceo@soul.ir", passwordHash: PW, name: "آرش کریمی", nameEn: "Arash Karimi", role: "CEO", employeeId: ceoEmp.id },
      { email: "hr@soul.ir", passwordHash: PW, name: "سارا نظری", nameEn: "Sara Nazari", role: "HR_MANAGER", employeeId: hrEmpId },
      { email: "dept@soul.ir", passwordHash: PW, name: "سینا احمدی", nameEn: "Sina Ahmadi", role: "DEPARTMENT_MANAGER", employeeId: ctoEmpId, departmentId: deptIds.eng },
      { email: "finance@soul.ir", passwordHash: PW, name: "بهرام جعفری", nameEn: "Bahram Jafari", role: "FINANCE_MANAGER", employeeId: cfoEmpId, departmentId: deptIds.finance },
      { email: "emp@soul.ir", passwordHash: PW, name: "رضا مرادی", nameEn: "Reza Moradi", role: "EMPLOYEE", employeeId: devEmpId, departmentId: deptIds.eng },
    ],
  });

  /* ── Approval configuration ──────────────────────────────────────────── */
  await db.approvalConfiguration.create({
    data: { roles: JSON.stringify(["CEO", "FINANCE_MANAGER"]) },
  });

  /* ── Connectors (Settings) ───────────────────────────────────────────── */
  console.log("· settings");
  await db.connector.createMany({
    data: [
      { key: "internal", name: "صفحه فرصت‌های شغلی داخلی", nameEn: "Internal Careers Page", category: "JOB_BOARD", method: "NUMBER_ID", status: "CONNECTED", connectedAt: daysAgo(200) },
      { key: "jobvision", name: "جاب‌ویژن", nameEn: "JobVision", category: "JOB_BOARD", method: "NUMBER_ID", status: "CONNECTED", externalId: "SOUL-88412", connectedAt: daysAgo(120) },
      { key: "jobinja", name: "جابینجا", nameEn: "Jobinja", category: "JOB_BOARD", method: "NUMBER_ID", status: "CONNECTED", externalId: "SOUL-2291", connectedAt: daysAgo(90) },
      { key: "irantalent", name: "ایران‌تلنت", nameEn: "IranTalent", category: "JOB_BOARD", method: "QR_CODE", status: "PENDING" },
      { key: "eestekhdam", name: "ای‌استخدام", nameEn: "E-Estekhdam", category: "JOB_BOARD", method: "NUMBER_ID", status: "DISCONNECTED" },
      { key: "yektanet", name: "پنل یکتانت", nameEn: "Yektanet Panel", category: "ONBOARDING", method: "NUMBER_ID", status: "CONNECTED", externalId: "YN-5521", connectedAt: daysAgo(300) },
      { key: "smsir", name: "پنل SMS.ir", nameEn: "SMS.ir Panel", category: "ONBOARDING", method: "NUMBER_ID", status: "CONNECTED", externalId: "SMS-7710", connectedAt: daysAgo(300) },
      { key: "crm", name: "سی‌آر‌ام سازمانی", nameEn: "Company CRM", category: "ONBOARDING", method: "QR_CODE", status: "PENDING" },
    ],
  });

  await db.messageTemplate.createMany({
    data: [
      { key: "interview.scheduled", title: "زمان‌بندی مصاحبه", titleEn: "Interview scheduled", body: "سلام {name}، مصاحبه شما برای {position} در تاریخ {date} ساعت {time} تنظیم شد.", bodyEn: "Hi {name}, your interview for {position} is set for {date} at {time}.", channel: "SMS", event: "INTERVIEW_SCHEDULED" },
      { key: "candidate.rejected", title: "اعلام نتیجه — عدم پذیرش", titleEn: "Application not successful", body: "{name} عزیز، از زمانی که گذاشتید سپاسگزاریم. در این مرحله امکان همکاری فراهم نشد.", bodyEn: "Dear {name}, thank you for your time. We will not be moving forward at this stage.", channel: "EMAIL", event: "CANDIDATE_REJECTED" },
      { key: "candidate.shortlisted", title: "عبور از ارزیابی اولیه", titleEn: "Passed initial screening", body: "{name} عزیز، رزومه شما برای {position} تأیید اولیه شد.", bodyEn: "Dear {name}, your résumé for {position} passed the initial review.", channel: "SMS", event: "CANDIDATE_SELECTED" },
      { key: "offer.profileLink", title: "لینک تکمیل پروفایل", titleEn: "Profile completion link", body: "{name} عزیز، به soul خوش آمدید. برای تکمیل اطلاعات خود این لینک را باز کنید: {link}", bodyEn: "Dear {name}, welcome to Soul. Open this link to complete your details: {link}", channel: "SMS", event: "CONTRACT_CLOSED" },
    ],
  });

  await db.statusDefinition.createMany({
    data: [
      { category: "CANDIDATE", key: "NEW", label: "جدید", labelEn: "New", color: "#64748B", sortOrder: 0 },
      { category: "CANDIDATE", key: "RANKED", label: "رتبه‌بندی‌شده", labelEn: "Ranked", color: "#2563EB", sortOrder: 1 },
      { category: "CANDIDATE", key: "SELECTED", label: "منتخب", labelEn: "Selected", color: "#10B981", sortOrder: 2 },
      { category: "CANDIDATE", key: "IN_INTERVIEW", label: "در مصاحبه", labelEn: "In interview", color: "#F59E0B", sortOrder: 3 },
      { category: "CANDIDATE", key: "FINAL", label: "نفر نهایی", labelEn: "Final", color: "#8B5CF6", sortOrder: 4 },
      { category: "CANDIDATE", key: "REJECTED", label: "رد شده", labelEn: "Rejected", color: "#EF4444", sortOrder: 5 },
      { category: "REQUEST", key: "PENDING", label: "در انتظار تأیید", labelEn: "Pending", color: "#F59E0B", sortOrder: 0 },
      { category: "REQUEST", key: "APPROVED", label: "تأییدشده", labelEn: "Approved", color: "#10B981", sortOrder: 1 },
      { category: "REQUEST", key: "REJECTED", label: "رد شده", labelEn: "Rejected", color: "#EF4444", sortOrder: 2 },
      { category: "REQUEST", key: "CLOSED", label: "بسته‌شده", labelEn: "Closed", color: "#64748B", sortOrder: 3 },
      { category: "EMPLOYEE", key: "ACTIVE", label: "فعال", labelEn: "Active", color: "#10B981", sortOrder: 0 },
      { category: "EMPLOYEE", key: "OFFBOARDING", label: "در حال خروج", labelEn: "Offboarding", color: "#F59E0B", sortOrder: 1 },
      { category: "EMPLOYEE", key: "SETTLED", label: "تسویه‌شده", labelEn: "Settled", color: "#64748B", sortOrder: 2 },
    ],
  });

  const cultureDoc = await db.orgDocument.create({
    data: {
      title: "منشور فرهنگ سازمانی soul",
      titleEn: "Soul Culture Handbook",
      kind: "TEXT",
      content:
        "در soul سه اصل داریم: شفافیت در تصمیم‌ها، مالکیت نتیجه به‌جای وظیفه، و بازخورد مستقیم و محترمانه. جلسات کوتاه، مستندات دقیق و تمرکز بر خروجی، پایه‌ی کار روزمره ماست.",
    },
  });
  await db.orgDocumentDepartment.createMany({
    data: Object.values(deptIds).map((departmentId) => ({ documentId: cultureDoc.id, departmentId })),
  });
  const itDoc = await db.orgDocument.create({
    data: {
      title: "راهنمای امنیت اطلاعات و دسترسی‌ها",
      titleEn: "Information Security Guide",
      kind: "FILE",
      fileName: "soul-infosec-guide.pdf",
      fileBytes: readFileSync("prisma/soul-infosec-guide.pdf"),
    },
  });
  await db.orgDocumentDepartment.create({ data: { documentId: itDoc.id, departmentId: deptIds.eng } });

  await db.announcement.create({
    data: {
      title: "خوش آمدید به soul",
      titleEn: "Welcome to Soul",
      body: "از این‌که به تیم ما پیوستید خوشحالیم. در روزهای نخست، چک‌لیست آنبوردینگ خود را دنبال کنید و هر سؤالی داشتید از منابع انسانی بپرسید.",
      bodyEn: "We are glad you joined. Follow your onboarding checklist in the first days and ask HR anything you need.",
      scope: "ALL",
      authorName: "سارا نظری",
      createdAt: daysAgo(10),
    },
  });

  /* ── Access provisioning templates ───────────────────────────────────── */
  console.log("· hr operations");
  await db.accessProvisioningTemplate.create({
    data: {
      name: "قالب دسترسی مهندسی",
      departmentId: deptIds.eng,
      items: {
        create: [
          { type: "SYSTEM", label: "حساب ایمیل سازمانی", labelEn: "Corporate email account" },
          { type: "SYSTEM", label: "مخزن کد (GitLab)", labelEn: "Code repository (GitLab)" },
          { type: "SYSTEM", label: "پنل یکتانت", labelEn: "Yektanet panel" },
          { type: "EQUIPMENT", label: "لپ‌تاپ MacBook Pro", labelEn: "MacBook Pro laptop" },
          { type: "EQUIPMENT", label: "مانیتور ۲۷ اینچ", labelEn: '27" monitor' },
        ],
      },
    },
  });
  await db.accessProvisioningTemplate.create({
    data: {
      name: "قالب دسترسی بازاریابی",
      departmentId: deptIds.marketing,
      items: {
        create: [
          { type: "SYSTEM", label: "حساب ایمیل سازمانی", labelEn: "Corporate email account" },
          { type: "SYSTEM", label: "پنل SMS.ir", labelEn: "SMS.ir panel" },
          { type: "SYSTEM", label: "سی‌آر‌ام سازمانی", labelEn: "Company CRM" },
          { type: "EQUIPMENT", label: "لپ‌تاپ", labelEn: "Laptop" },
        ],
      },
    },
  });
  await db.accessProvisioningTemplate.create({
    data: {
      name: "قالب دسترسی مالی",
      departmentId: deptIds.finance,
      items: {
        create: [
          { type: "SYSTEM", label: "حساب ایمیل سازمانی", labelEn: "Corporate email account" },
          { type: "SYSTEM", label: "نرم‌افزار حسابداری", labelEn: "Accounting software" },
          { type: "EQUIPMENT", label: "لپ‌تاپ", labelEn: "Laptop" },
        ],
      },
    },
  });

  /* ── Onboarding records ──────────────────────────────────────────────── */
  const qaEmpId = employeesByEmail.get("ali.rezaei@soul.ir")!;
  const writerEmpId = employeesByEmail.get("parisa.tehrani@soul.ir")!;

  await db.onboardingRecord.create({
    data: {
      employeeId: qaEmpId,
      status: "COMPLETED",
      startedAt: daysAgo(60),
      completedAt: daysAgo(56),
      items: {
        create: [
          { type: "SYSTEM", label: "حساب ایمیل سازمانی", labelEn: "Corporate email account", checked: true, checkedAt: daysAgo(59) },
          { type: "SYSTEM", label: "مخزن کد (GitLab)", labelEn: "Code repository (GitLab)", checked: true, checkedAt: daysAgo(59) },
          { type: "SYSTEM", label: "پنل یکتانت", labelEn: "Yektanet panel", checked: true, checkedAt: daysAgo(58) },
          { type: "EQUIPMENT", label: "لپ‌تاپ MacBook Pro", labelEn: "MacBook Pro laptop", checked: true, checkedAt: daysAgo(58), signature: "علی رضایی", signedAt: daysAgo(58) },
          { type: "EQUIPMENT", label: "مانیتور ۲۷ اینچ", labelEn: '27" monitor', checked: true, checkedAt: daysAgo(57), signature: "علی رضایی", signedAt: daysAgo(57) },
          { type: "DOCUMENT", label: "منشور فرهنگ سازمانی", labelEn: "Culture handbook", checked: true, checkedAt: daysAgo(56) },
          { type: "DOCUMENT", label: "راهنمای امنیت اطلاعات", labelEn: "Information security guide", checked: true, checkedAt: daysAgo(56) },
        ],
      },
    },
  });

  await db.onboardingRecord.create({
    data: {
      employeeId: writerEmpId,
      status: "IN_PROGRESS",
      startedAt: daysAgo(6),
      items: {
        create: [
          { type: "SYSTEM", label: "حساب ایمیل سازمانی", labelEn: "Corporate email account", checked: true, checkedAt: daysAgo(5) },
          { type: "SYSTEM", label: "پنل SMS.ir", labelEn: "SMS.ir panel", checked: true, checkedAt: daysAgo(5) },
          { type: "SYSTEM", label: "سی‌آر‌ام سازمانی", labelEn: "Company CRM", checked: false },
          { type: "EQUIPMENT", label: "لپ‌تاپ", labelEn: "Laptop", checked: true, checkedAt: daysAgo(4), signature: "پریسا تهرانی", signedAt: daysAgo(4) },
          { type: "DOCUMENT", label: "منشور فرهنگ سازمانی", labelEn: "Culture handbook", checked: false },
        ],
      },
    },
  });

  /* ── Payroll ─────────────────────────────────────────────────────────── */
  const allEmployees = await db.employee.findMany({ include: { position: { include: { team: { include: { department: true } }, department: true } } } });
  const now = new Date();
  for (let back = 2; back >= 0; back -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - back, 1);
    const period = await db.payrollPeriod.create({
      data: {
        year: d.getFullYear(),
        month: d.getMonth() + 1,
        label: new Intl.DateTimeFormat("fa-IR", { year: "numeric", month: "long" }).format(d),
        status: back === 0 ? "OPEN" : "CLOSED",
      },
    });
    for (const emp of allEmployees) {
      const bonus = back === 0 && emp.salary > 90_000_000 ? 8_000_000 : 0;
      const deductions = Math.round(emp.salary * 0.07);
      await db.payrollRow.create({
        data: {
          periodId: period.id,
          employeeId: emp.id,
          baseSalary: emp.salary,
          bonus,
          deductions,
          finalAmount: emp.salary + bonus - deductions,
          status: back === 0 ? (emp.email === "nima.sharifi@soul.ir" ? "DEFERRED" : "PENDING") : "PAID",
          paidAt: back === 0 ? null : daysAgo(back * 30),
        },
      });
    }
  }

  /* ── Talent Acquisition — the five reference requests ────────────────── */
  console.log("· talent acquisition");
  const uiuxPos = positionsByTitle.get("eng:UI/UX Designer")!;
  const mktPos = positionsByTitle.get("marketing:Marketing Director")!;
  const graphicPos = positionsByTitle.get("marketing:Graphic Designer")!;
  const devopsPos = positionsByTitle.get("eng:DevOps Engineer")!;

  async function activity(requestId: string, type: string, message: string, messageEn: string, actor: string, at: Date) {
    await db.activity.create({ data: { requestId, type, message, messageEn, actor, createdAt: at } });
  }

  // ── HR-024 · Stage 1 (awaiting CFO) ──
  const r24 = await db.hiringRequest.create({
    data: {
      code: "HR-024",
      positionId: uiuxPos.id,
      positionTitle: "طراح UI/UX",
      positionTitleEn: "UI/UX Designer",
      departmentName: "مهندسی",
      departmentNameEn: "Engineering",
      departmentId: deptIds.eng,
      teamName: "تیم فرانت‌اند",
      teamNameEn: "Frontend Team",
      employmentLevel: "Mid",
      employmentType: "FULL_TIME",
      reason: "NEW_POSITION",
      salaryRange: "۶۰ تا ۸۵ میلیون تومان",
      priority: "HIGH",
      stage: 1,
      status: "PENDING",
      requestedByName: "سینا احمدی",
      requestedByNameEn: "Sina Ahmadi",
      requestDate: daysAgo(20),
      approvals: {
        create: [
          { role: "CEO", order: 0, status: "APPROVED", actorName: "آرش کریمی", decidedAt: daysAgo(19) },
          { role: "FINANCE_MANAGER", order: 1, status: "PENDING" },
        ],
      },
    },
  });
  await activity(r24.id, "CREATED", "درخواست از فضای کاری سازمان ایجاد شد", "Request created from the Organization workspace", "سینا احمدی", daysAgo(20));
  await activity(r24.id, "APPROVED", "مدیرعامل درخواست را تأیید کرد", "CEO approved the request", "آرش کریمی", daysAgo(19));

  // One editable draft for testing the publishing workflow on a fresh install.
  await db.hiringRequest.create({
    data: {
      code: "HR-023", positionId: positionsByTitle.get("marketing:SEO Specialist")!.id,
      positionTitle: "متخصص سئو", positionTitleEn: "SEO Specialist", departmentId: deptIds.marketing,
      departmentName: "بازاریابی", departmentNameEn: "Marketing", teamName: "تیم محتوا", teamNameEn: "Content Team",
      employmentLevel: "Mid", employmentType: "FULL_TIME", reason: "NEW_POSITION",
      salaryRange: "۶۰ تا ۸۵ میلیون تومان", priority: "MEDIUM", stage: 2, status: "APPROVED",
      requestedByName: "سارا نظری", requestedByNameEn: "Sara Nazari", requestDate: daysAgo(16),
      approvals: { create: [
        { role: "CEO", order: 0, status: "APPROVED", actorName: "آرش کریمی", decidedAt: daysAgo(15) },
        { role: "FINANCE_MANAGER", order: 1, status: "APPROVED", actorName: "بهرام جعفری", decidedAt: daysAgo(14) },
      ] },
      jobDescription: { create: {
        status: "DRAFT", jobTitle: "متخصص سئو", departmentName: "بازاریابی", city: "تهران",
        employmentType: "FULL_TIME", workLevel: "Mid", salaryMin: 60000000, salaryMax: 85000000,
        fieldOfStudy: "بازاریابی", minDegree: "BACHELOR", experienceYears: 2,
        description: "تحلیل جست‌وجو، بهینه‌سازی محتوای سایت و گزارش نتایج به تیم بازاریابی.",
        workDays: "شنبه تا چهارشنبه", workHours: "۹ تا ۱۷", skills: JSON.stringify(["SEO", "Analytics"]),
      } },
      activities: { create: { type: "STAGE", message: "درخواست تأیید شد و شرح شغل آمادهٔ بررسی است.", messageEn: "Approved. Job description ready for review.", actor: "سارا نظری" } },
    },
  });

  // ── HR-021 · Stage 3 (screening) ──
  const r21 = await db.hiringRequest.create({
    data: {
      code: "HR-021",
      positionId: mktPos.id,
      positionTitle: "مدیر بازاریابی",
      positionTitleEn: "Marketing Director",
      departmentName: "بازاریابی",
      departmentNameEn: "Marketing",
      departmentId: deptIds.marketing,
      employmentLevel: "Director",
      employmentType: "FULL_TIME",
      reason: "NEW_POSITION",
      salaryRange: "۱۲۰ تا ۱۶۰ میلیون تومان",
      priority: "HIGH",
      stage: 3,
      status: "APPROVED",
      requestedByName: "آرش کریمی",
      requestedByNameEn: "Arash Karimi",
      requestDate: daysAgo(46),
      approvals: {
        create: [
          { role: "CEO", order: 0, status: "APPROVED", actorName: "آرش کریمی", decidedAt: daysAgo(45) },
          { role: "FINANCE_MANAGER", order: 1, status: "APPROVED", actorName: "بهرام جعفری", decidedAt: daysAgo(44) },
        ],
      },
      jobDescription: {
        create: {
          jobTitle: "مدیر بازاریابی",
          departmentName: "بازاریابی",
          employmentType: "FULL_TIME",
          gender: "ANY",
          ageMin: 30,
          ageMax: 45,
          city: "تهران",
          address: "تهران، سعادت‌آباد",
          salaryMin: 120_000_000,
          salaryMax: 160_000_000,
          workLevel: "Director",
          experienceYears: 7,
          fieldOfStudy: "مدیریت بازرگانی / MBA",
          minDegree: "کارشناسی ارشد",
          description:
            "راهبری استراتژی بازاریابی، مالکیت قیف رشد، مدیریت تیم‌های محتوا و برند و پاسخ‌گویی مستقیم به مدیرعامل.",
          workDays: "شنبه تا چهارشنبه",
          workHours: "۹ تا ۱۷",
          startDeadline: daysAhead(20),
          militaryStatus: "پایان خدمت / معافیت",
          skills: JSON.stringify(["Growth Marketing", "Team Leadership", "Analytics", "Brand Strategy", "Budget Ownership"]),
          status: "PUBLISHED",
          channels: JSON.stringify(["internal", "jobvision", "jobinja"]),
          publishedAt: daysAgo(40),
        },
      },
    },
  });
  await activity(r21.id, "CREATED", "درخواست ثبت شد", "Request created", "آرش کریمی", daysAgo(46));
  await activity(r21.id, "APPROVED", "زنجیره تأیید کامل شد", "Approval chain completed", "بهرام جعفری", daysAgo(44));
  await activity(r21.id, "JD_PUBLISHED", "آگهی در ۳ کانال منتشر شد", "Job published on 3 channels", "سارا نظری", daysAgo(40));

  const mktCandidates = [
    { name: "مهدی زمانی", nameEn: "Mehdi Zamani", score: 92, source: "jobvision", status: "SELECTED", skills: ["Growth Marketing", "Analytics", "Team Leadership"], summary: "۹ سال تجربه بازاریابی دیجیتال، رهبری تیم ۱۲ نفره در یک پلتفرم فروش آنلاین.", summaryEn: "9 years in digital marketing; led a 12-person team at an online marketplace." },
    { name: "نگین رحیمی", nameEn: "Negin Rahimi", score: 87, source: "jobinja", status: "SELECTED", skills: ["Brand Strategy", "Content", "PR"], summary: "۸ سال تجربه برندینگ در صنعت FMCG و راه‌اندازی دو کمپین ملی.", summaryEn: "8 years of FMCG branding, including two national campaigns." },
    { name: "سعید فتحی", nameEn: "Saeed Fathi", score: 78, source: "internal", status: "RANKED", skills: ["Performance Marketing", "SEO"], summary: "۶ سال تجربه پرفورمنس مارکتینگ با تمرکز بر کاهش هزینه جذب مشتری.", summaryEn: "6 years of performance marketing focused on lowering CAC." },
    { name: "الهام کاظمی", nameEn: "Elham Kazemi", score: 71, source: "jobvision", status: "RANKED", skills: ["Social Media", "Campaigns"], summary: "۵ سال مدیریت شبکه‌های اجتماعی و کمپین‌های محتوایی.", summaryEn: "5 years running social media and content campaigns." },
    { name: "بابک نوروزی", nameEn: "Babak Norouzi", score: 54, source: "jobinja", status: "REJECTED", skills: ["Sales"], summary: "سابقه فروش سازمانی، بدون تجربه مدیریت بازاریابی.", summaryEn: "Enterprise sales background, no marketing leadership experience." },
  ];
  for (const c of mktCandidates) {
    const cand = await db.candidate.create({
      data: {
        requestId: r21.id,
        name: c.name,
        nameEn: c.nameEn,
        email: `${c.nameEn.toLowerCase().replace(/\s+/g, ".")}@example.com`,
        phone: "0912" + Math.floor(1000000 + Math.random() * 8999999),
        source: c.source,
        aiScore: c.score,
        aiMatch: c.score,
        resumeSummary: c.summary,
        resumeSummaryEn: c.summaryEn,
        aiStrengths: JSON.stringify(c.score > 80 ? ["تجربه مرتبط و کافی", "سابقه رهبری تیم"] : ["انگیزه بالا"]),
        aiRisks: JSON.stringify(c.score > 80 ? ["انتظار حقوقی بالاتر از بازه"] : ["تجربه مدیریتی محدود"]),
        skills: JSON.stringify(c.skills),
        experience: `${Math.round(c.score / 10)} سال`,
        education: "کارشناسی ارشد",
        status: c.status,
        hidden: c.status === "REJECTED",
      },
    });
    await db.candidateEvent.create({
      data: { candidateId: cand.id, type: "AI_SCREENING", title: `ارزیابی هوش مصنوعی — ${c.score}٪`, titleEn: `AI screening — ${c.score}%`, actor: "Soul AI", createdAt: daysAgo(38) },
    });
    if (c.status === "SELECTED") {
      await db.candidateEvent.create({
        data: { candidateId: cand.id, type: "SELECTED", title: "برای مرحله مصاحبه انتخاب شد", titleEn: "Selected for interviews", actor: "سارا نظری", createdAt: daysAgo(35) },
      });
    }
  }

  // ── HR-019 · Stage 4 (interviews) ──
  const r19 = await db.hiringRequest.create({
    data: {
      code: "HR-019",
      positionId: graphicPos.id,
      positionTitle: "طراح گرافیک",
      positionTitleEn: "Graphic Designer",
      departmentName: "بازاریابی",
      departmentNameEn: "Marketing",
      departmentId: deptIds.marketing,
      teamName: "تیم برند",
      teamNameEn: "Brand Team",
      employmentLevel: "Mid",
      employmentType: "FULL_TIME",
      reason: "NEW_POSITION",
      salaryRange: "۵۰ تا ۷۰ میلیون تومان",
      priority: "MEDIUM",
      stage: 4,
      status: "APPROVED",
      requestedByName: "کامران صادقی",
      requestedByNameEn: "Kamran Sadeghi",
      requestDate: daysAgo(93),
      approvals: {
        create: [
          { role: "CEO", order: 0, status: "APPROVED", actorName: "آرش کریمی", decidedAt: daysAgo(92) },
          { role: "FINANCE_MANAGER", order: 1, status: "APPROVED", actorName: "بهرام جعفری", decidedAt: daysAgo(91) },
        ],
      },
      jobDescription: {
        create: {
          jobTitle: "طراح گرافیک",
          departmentName: "بازاریابی",
          employmentType: "FULL_TIME",
          gender: "ANY",
          ageMin: 24,
          ageMax: 40,
          city: "تهران",
          salaryMin: 50_000_000,
          salaryMax: 70_000_000,
          workLevel: "Mid",
          experienceYears: 3,
          fieldOfStudy: "گرافیک / ارتباط تصویری",
          minDegree: "کارشناسی",
          description: "طراحی هویت بصری کمپین‌ها، محتوای شبکه‌های اجتماعی و متریال‌های چاپی.",
          workDays: "شنبه تا چهارشنبه",
          workHours: "۹ تا ۱۷",
          militaryStatus: "پایان خدمت / معافیت",
          skills: JSON.stringify(["Figma", "Adobe Illustrator", "Photoshop", "Motion Basics"]),
          status: "PUBLISHED",
          channels: JSON.stringify(["internal", "jobvision"]),
          publishedAt: daysAgo(88),
        },
      },
    },
  });
  await activity(r19.id, "CREATED", "درخواست ثبت شد", "Request created", "کامران صادقی", daysAgo(93));
  await activity(r19.id, "JD_PUBLISHED", "آگهی منتشر شد", "Job published", "سارا نظری", daysAgo(88));

  const gd1 = await db.candidate.create({
    data: {
      requestId: r19.id, name: "آیدا سلطانی", nameEn: "Aida Soltani", email: "aida.soltani@example.com", phone: "09121234567",
      source: "jobvision", aiScore: 90, aiMatch: 90,
      resumeSummary: "۵ سال طراحی برند و کمپین، نمونه‌کار قوی در حوزه فینتک.",
      resumeSummaryEn: "5 years of brand and campaign design with a strong fintech portfolio.",
      aiStrengths: JSON.stringify(["نمونه‌کار قوی", "تسلط بر Figma"]), aiRisks: JSON.stringify(["تجربه موشن محدود"]),
      skills: JSON.stringify(["Figma", "Illustrator", "Branding"]), experience: "۵ سال", education: "کارشناسی گرافیک",
      status: "IN_INTERVIEW",
    },
  });
  const gd2 = await db.candidate.create({
    data: {
      requestId: r19.id, name: "پویا مرادی", nameEn: "Pouya Moradi", email: "pouya.moradi@example.com", phone: "09127654321",
      source: "internal", aiScore: 82, aiMatch: 82,
      resumeSummary: "۴ سال طراحی محتوای شبکه‌های اجتماعی و متریال چاپی.",
      resumeSummaryEn: "4 years designing social content and print material.",
      aiStrengths: JSON.stringify(["سرعت اجرا"]), aiRisks: JSON.stringify(["تجربه برندینگ کمتر"]),
      skills: JSON.stringify(["Photoshop", "Illustrator"]), experience: "۴ سال", education: "کارشناسی",
      status: "IN_INTERVIEW",
    },
  });
  await db.candidate.create({
    data: {
      requestId: r19.id, name: "سمیرا اکبری", nameEn: "Samira Akbari", email: "samira.akbari@example.com",
      source: "jobvision", aiScore: 61, aiMatch: 61,
      resumeSummary: "۲ سال تجربه، بیشتر در حوزه UI تا گرافیک برند.",
      resumeSummaryEn: "2 years of experience, mostly UI rather than brand graphics.",
      skills: JSON.stringify(["Figma"]), experience: "۲ سال", status: "REJECTED", hidden: true,
    },
  });

  await db.interview.create({
    data: {
      requestId: r19.id, candidateId: gd1.id, stageName: "مصاحبه اول — سرپرست برند", type: "ONLINE",
      interviewer: "کامران صادقی", date: daysAgo(12), startTime: "10:00", endTime: "11:00",
      meetingLink: "https://meet.soul.ir/gd-aida", status: "COMPLETED", notifiedAt: daysAgo(14),
      result: "PASS", score: 8, strengths: "نمونه‌کار قوی و درک خوب از برند", weaknesses: "نیاز به تقویت موشن", notes: "برای مرحله بعد تأیید شد.",
    },
  });
  await db.interview.create({
    data: {
      requestId: r19.id, candidateId: gd1.id, stageName: "مصاحبه دوم — مدیر منابع انسانی", type: "IN_PERSON",
      interviewer: "سارا نظری", date: daysAhead(2), startTime: "14:00", endTime: "15:00",
      location: "دفتر مرکزی، طبقه ۳", status: "SCHEDULED", notifiedAt: daysAgo(1),
    },
  });
  await db.interview.create({
    data: {
      requestId: r19.id, candidateId: gd2.id, stageName: "مصاحبه اول — سرپرست برند", type: "PHONE",
      interviewer: "کامران صادقی", date: daysAgo(10), startTime: "11:30", status: "COMPLETED",
      result: "PASS", score: 7, strengths: "سرعت خوب", weaknesses: "عمق کمتر در برندینگ", notes: "قابل بررسی در مرحله بعد.",
    },
  });
  for (const [cand, evts] of [
    [gd1, ["انتخاب برای مصاحبه", "مصاحبه اول انجام شد — قبول", "مصاحبه دوم زمان‌بندی شد"]],
    [gd2, ["انتخاب برای مصاحبه", "مصاحبه اول انجام شد — قبول"]],
  ] as const) {
    let i = 0;
    for (const title of evts) {
      await db.candidateEvent.create({
        data: { candidateId: cand.id, type: "TIMELINE", title, titleEn: title, actor: "سارا نظری", createdAt: daysAgo(20 - i * 5) },
      });
      i += 1;
    }
  }
  await db.candidateTask.create({ data: { candidateId: gd1.id, title: "ارسال تسک طراحی بنر کمپین", done: true } });
  await db.candidateTask.create({ data: { candidateId: gd2.id, title: "ارسال تسک طراحی بنر کمپین", done: false } });

  // ── HR-017 · Stage 5 (offer) ──
  const r17 = await db.hiringRequest.create({
    data: {
      code: "HR-017",
      positionId: devopsPos.id,
      positionTitle: "مهندس DevOps",
      positionTitleEn: "DevOps Engineer",
      departmentName: "مهندسی",
      departmentNameEn: "Engineering",
      departmentId: deptIds.eng,
      teamName: "تیم بک‌اند",
      teamNameEn: "Backend Team",
      employmentLevel: "Senior",
      employmentType: "FULL_TIME",
      reason: "NEW_POSITION",
      salaryRange: "۹۰ تا ۱۲۰ میلیون تومان",
      priority: "HIGH",
      stage: 5,
      status: "APPROVED",
      requestedByName: "داریوش فرد",
      requestedByNameEn: "Dariush Fard",
      requestDate: daysAgo(133),
      approvals: {
        create: [
          { role: "CEO", order: 0, status: "APPROVED", actorName: "آرش کریمی", decidedAt: daysAgo(132) },
          { role: "FINANCE_MANAGER", order: 1, status: "APPROVED", actorName: "بهرام جعفری", decidedAt: daysAgo(131) },
        ],
      },
      jobDescription: {
        create: {
          jobTitle: "مهندس DevOps", departmentName: "مهندسی", employmentType: "FULL_TIME", gender: "ANY",
          ageMin: 26, ageMax: 45, city: "تهران", salaryMin: 90_000_000, salaryMax: 120_000_000,
          workLevel: "Senior", experienceYears: 5, fieldOfStudy: "مهندسی کامپیوتر", minDegree: "کارشناسی",
          description: "طراحی و نگهداری زیرساخت ابری، CI/CD، پایش و امنیت سرویس‌ها.",
          workDays: "شنبه تا چهارشنبه", workHours: "۹ تا ۱۷", militaryStatus: "پایان خدمت / معافیت",
          skills: JSON.stringify(["Kubernetes", "Terraform", "AWS", "CI/CD", "Observability"]),
          status: "PUBLISHED", channels: JSON.stringify(["internal", "jobvision", "jobinja"]), publishedAt: daysAgo(128),
        },
      },
    },
  });
  const dev1 = await db.candidate.create({
    data: {
      requestId: r17.id, name: "امیر جعفری", nameEn: "Amir Jafari", email: "amir.jafari@example.com", phone: "09120001122",
      source: "jobvision", aiScore: 94, aiMatch: 94,
      resumeSummary: "۷ سال SRE/DevOps، مدیریت زیرساخت با بیش از ۵۰ میلیون کاربر، دارای گواهی AWS.",
      resumeSummaryEn: "7 years in SRE/DevOps, ran infrastructure for 50M+ users, AWS certified.",
      aiStrengths: JSON.stringify(["تجربه مقیاس بالا", "گواهی AWS"]), aiRisks: JSON.stringify(["دوره اطلاع خروج ۲ ماهه"]),
      skills: JSON.stringify(["Kubernetes", "Terraform", "AWS", "CI/CD"]), experience: "۷ سال", education: "کارشناسی ارشد",
      status: "FINAL",
    },
  });
  await db.offer.create({
    data: {
      requestId: r17.id, candidateId: dev1.id, salary: 115_000_000, probationSalary: 100_000_000,
      probationMonths: 3, benefits: "بیمه تکمیلی، بودجه آموزش، دورکاری دو روز در هفته",
      startDate: daysAhead(25), contractMonths: 12, contractType: "FULL_TIME", status: "PENDING",
    },
  });
  await activity(r17.id, "CREATED", "درخواست ثبت شد", "Request created", "داریوش فرد", daysAgo(133));
  await activity(r17.id, "OFFER_CREATED", "پیشنهاد همکاری برای امیر جعفری ثبت شد", "Offer drafted for Amir Jafari", "سارا نظری", daysAgo(4));


  /* ── Process evidence ──────────────────────────────────────────
     The qualitative half of the maturity model. Recruitment, onboarding,
     compensation and exit are processes the product genuinely runs, so they
     score well; the five the product does not cover yet are left unrecorded
     on purpose, which is exactly what the coverage view is for. */
  console.log("· maturity evidence");
  await db.processEvidence.createMany({
    data: [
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
        updatedByName: "سارا نظری",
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
        updatedByName: "سارا نظری",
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
        updatedByName: "سارا نظری",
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
        updatedByName: "سارا نظری",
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
        updatedByName: "سارا نظری",
      },
    ],
  });

  console.log("✅ seed complete");
  console.log(`   ${await db.department.count()} departments · ${await db.team.count()} teams · ${await db.position.count()} positions · ${await db.employee.count()} employees`);
  console.log(`   ${await db.hiringRequest.count()} hiring requests · ${await db.candidate.count()} candidates`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
