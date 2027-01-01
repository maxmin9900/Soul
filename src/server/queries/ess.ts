import "server-only";
import { hasWelcome } from "../welcome";
import { db } from "../db";

export interface EssBoard {
  employee: {
    id: string;
    name: string;
    nameEn: string;
    email: string;
    phone: string | null;
    avatar: string;
    nationalId: string | null;
    bankAccount: string | null;
    sheba: string | null;
    positionTitle: string | null;
    positionTitleEn: string | null;
    departmentName: string | null;
    departmentNameEn: string | null;
    startDate: string | null;
    contractType: string;
    contractDuration: string | null;
    status: string;
  };
  profileComplete: boolean;
  identityConfirmed: boolean;
  token: string | null;
  wizard: WizardState | null;
  announcements: {
    id: string;
    title: string;
    titleEn: string;
    body: string;
    bodyEn: string | null;
    fileName: string | null;
    authorName: string | null;
    createdAt: string;
    read: boolean;
  }[];
  personalFiles: { id: string; title: string; fileName: string | null }[];
  documents: { id: string; title: string; titleEn: string; kind: string; fileName: string | null; content: string | null }[];
  workReports: { id: string; fileName: string | null; title: string; content: string | null; periodLabel: string | null; createdAt: string }[];
  payments: { id: string; period: string; baseSalary: number; bonus: number; deductions: number; finalAmount: number; status: string }[];
  resignationSubmitted: boolean;
  tasks: EssTask[];
}

/**
 * Inbox tasks are derived from the processes that own them rather than stored,
 * so their state always follows the source (Inbox Rule-05) and an employee can
 * never tick one closed by hand (Rule-04/06). Each carries the link back to
 * where the work actually happens (Rule-02/03/09).
 */
export interface EssTask {
  id: string;
  title: string;
  titleEn: string;
  detail: string | null;
  detailEn: string | null;
  status: "OPEN" | "COMPLETED";
  source: string;
  sourceEn: string;
  href: string;
  createdAt: string;
}

/** What the profile wizard needs to pick up where the person left off. */
export interface WizardState {
  step: number;
  phoneVerified: boolean;
  phone: string | null;
  firstName: string;
  lastName: string;
  nameEn: string;
  email: string;
  photoName: string | null;
  nationalId: string | null;
  birthDate: string | null;
  nationalCardFront: string | null;
  nationalCardBack: string | null;
  birthCertificate: string | null;
  bankAccount: string | null;
  sheba: string | null;
  cardHolder: string | null;
  done: boolean;
}

/** Identity and bank data live here, so "complete" means all four are present. */
function isComplete(e: { nationalId: string | null; phone: string | null; bankAccount: string | null; sheba: string | null }) {
  return Boolean(e.nationalId && e.phone && e.bankAccount && e.sheba);
}

export async function getEssBoard(employeeId: string, token?: string): Promise<EssBoard | null> {
  const employee = await db.employee.findUnique({
    where: { id: employeeId },
    include: {
      position: {
        include: {
          department: { select: { id: true, name: true, nameEn: true } },
          team: { select: { department: { select: { id: true, name: true, nameEn: true } } } },
        },
      },
      documents: { where: { fileName: { not: null } }, select: { id: true, title: true, fileName: true } },
      workReports: { orderBy: { createdAt: "desc" } },
      payrollRows: { include: { period: true }, orderBy: [{ period: { year: "desc" } }, { period: { month: "desc" } }] },
      onboardingRecord: { include: { items: true } },
      announcementReads: true,
      onboardingLinks: { where: token ? { token } : undefined, orderBy: { createdAt: "desc" }, take: 1 },
      offboardingRequest: true,
    },
  });
  if (!employee) return null;

  const dept = employee.position?.department ?? employee.position?.team?.department ?? null;

  // An announcement reaches someone when it was broadcast, or when it names a
  // department they belong to.
  const announcements = await db.announcement.findMany({
    where: {
      OR: [
        { scope: "ALL" },
        ...(dept ? [{ scope: "DEPARTMENT", departments: { some: { departmentId: dept.id } } }] : []),
      ],
    },
    orderBy: { createdAt: "desc" },
  });

  // Culture / policy documents assigned to their department (Settings Rule-02).
  const documents = dept
    ? await db.orgDocument.findMany({ where: { departments: { some: { departmentId: dept.id } } }, orderBy: { createdAt: "desc" } })
    : [];

  const readIds = new Set(employee.announcementReads.map((r) => r.announcementId));
  const link = employee.onboardingLinks[0] ?? null;

  /* ── Inbox tasks, derived from their owning processes ─────────────────── */
  const tasks: EssTask[] = [];

  const profileDone = isComplete(employee);
  if (link || !profileDone) {
    tasks.push({
      id: `profile-${employee.id}`,
      title: "تکمیل اطلاعات هویتی و بانکی",
      titleEn: "Complete your identity and bank details",
      detail: "این اطلاعات فقط توسط خود شما وارد می‌شود.",
      detailEn: "Only you can enter these details.",
      status: profileDone ? "COMPLETED" : "OPEN",
      source: "پروفایل شخصی",
      sourceEn: "Personal profile",
      href: link && !profileDone ? `/welcome/${link.token}` : "/me",
      createdAt: (link?.createdAt ?? employee.createdAt).toISOString(),
    });
  }

  for (const item of employee.onboardingRecord?.items ?? []) {
    tasks.push({
      id: "onboard-" + item.id, title: item.label, titleEn: item.labelEn,
      detail: item.description, detailEn: item.description,
      status: item.checked ? "COMPLETED" : "OPEN",
      source: "آنبوردینگ", sourceEn: "Onboarding", href: "/me?tab=inbox#task-" + item.id,
      createdAt: employee.onboardingRecord!.startedAt.toISOString(),
    });
  }

  // Anything the person still has to hand back during an exit.
  const exit = await db.offboardingRequest.findUnique({
    where: { employeeId },
    include: { items: { where: { type: "EQUIPMENT" } } },
  });
  for (const item of exit?.items ?? []) {
    tasks.push({
      id: `return-${item.id}`,
      title: item.label,
      titleEn: item.labelEn,
      detail: "پس از تحویل، منابع انسانی دریافت را تأیید می‌کند.",
      detailEn: "HR confirms receipt once you hand it over.",
      status: item.checked ? "COMPLETED" : "OPEN",
      source: "فرآیند خروج",
      sourceEn: "Offboarding",
      href: "/me?tab=inbox#task-" + item.id,
      createdAt: exit!.requestDate.toISOString(),
    });
  }

  // Interviewers and hiring owners can be employees with no Talent permission.
  // Show only their own scheduling metadata here, never a résumé or evaluation.
  const [interviews, owned] = await Promise.all([
    db.interview.findMany({
      where: { interviewerId: employeeId, request: { status: { in: ["APPROVED", "CLOSED"] } } },
      select: { id: true, stageName: true, date: true, endTime:true,meetingLink:true,location:true,startTime: true, status: true, request: { select: { code: true, stage: true, status: true } } },
      orderBy: { date: "desc" },
    }),
    db.hiringRequest.findMany({
      where: { hiringOwnerId: employeeId },
      select: { id: true, code: true, positionTitle: true, positionTitleEn: true, status: true, requestDate: true },
    }),
  ]);
  for (const i of interviews) {
    const when = i.date.toISOString().slice(0, 10) + " · " + i.startTime + (i.endTime?" – "+i.endTime:"") + (i.status==="SCHEDULED"?" · "+(i.meetingLink||i.location||""):"");
    tasks.push({
      id: "interview-" + i.id, title: i.stageName + " · " + i.request.code, titleEn: i.stageName + " · " + i.request.code,
      detail: when, detailEn: when, source: "مصاحبه", sourceEn: "Interview",
      status: i.status === "SCHEDULED" && i.request.stage === 4 && i.request.status === "APPROVED" ? "OPEN" : "COMPLETED",
      createdAt: i.date.toISOString(), href: "#interview-" + i.id,
    });
  }
  for (const r of owned) {
    tasks.push({
      id: "owner-" + r.id, title: "مسئول جذب · " + r.code, titleEn: "Hiring owner · " + r.code,
      detail: r.positionTitle, detailEn: r.positionTitleEn, source: "جذب استعداد", sourceEn: "Talent",
      status: ["PENDING","APPROVED"].includes(r.status) ? "OPEN" : "COMPLETED",
      createdAt: r.requestDate.toISOString(), href: "#owner-" + r.id,
    });
  }

  // Hiring approvals waiting on the role this person holds.
  const account = await db.user.findUnique({ where: { employeeId }, select: { role: true, departmentId: true } });
  if (account) {
    const approvals = await db.requestApproval.findMany({
      // A cancelled request no longer needs anyone's decision.
      where: { role: account.role, request: { status: { notIn: ["CANCELLED", "REJECTED", "LOCKED"] }, ...(account.role === "DEPARTMENT_MANAGER" ? { departmentId: account.departmentId ?? "__none__" } : {}) } },
      include: { request: { select: { code: true, positionTitle: true, positionTitleEn: true, requestDate: true } } },
      orderBy: { request: { requestDate: "desc" } },

    });
    for (const a of approvals) {
      tasks.push({
        id: `approval-${a.id}`,
        title: `تأیید درخواست جذب ${a.request.code} — ${a.request.positionTitle}`,
        titleEn: `Approve hiring request ${a.request.code} — ${a.request.positionTitleEn}`,
        detail: null,
        detailEn: null,
        status: a.status === "PENDING" ? "OPEN" : "COMPLETED",
        source: "جذب استعداد",
        sourceEn: "Talent Acquisition",
        href: `/talent?request=${a.requestId}`,
        createdAt: (a.decidedAt ?? a.request.requestDate).toISOString(),
      });
    }
  }

  /**
   * The wizard runs for the signed-in employee too, not only through the
   * unique link — self-service is where an employee completes their own
   * record. Its progress lives on the link when there is one.
   */
  const wizard: WizardState = {
    step: link?.phoneVerified ? Math.max(2, Math.min(link.step, employee.identityCheckedAt ? 4 : 3)) : 1,
    phoneVerified: link?.phoneVerified ?? false,
    phone: link?.phone ?? employee.phone,
    firstName: employee.name.trim().split(/\s+/)[0] ?? "",
    lastName: employee.name.trim().split(/\s+/).slice(1).join(" "),
    nameEn: employee.nameEn,
    email: employee.email,
    photoName: employee.photoName,
    nationalId: employee.nationalId,
    birthDate: employee.birthDate ? employee.birthDate.toISOString().slice(0, 10) : null,
    nationalCardFront: employee.identityCheckedAt ? employee.nationalCardFront : null,
    nationalCardBack: employee.identityCheckedAt ? employee.nationalCardBack : null,
    birthCertificate: employee.identityCheckedAt ? employee.birthCertificate : null,
    bankAccount: employee.bankAccount,
    sheba: employee.sheba,
    cardHolder: employee.cardHolder,
    done: isComplete(employee),
  };

  return {
    employee: {
      id: employee.id,
      name: employee.name,
      nameEn: employee.nameEn,
      email: employee.email,
      phone: employee.phone,
      avatar: employee.avatar,
      nationalId: employee.nationalId,
      bankAccount: employee.bankAccount,
      sheba: employee.sheba,
      positionTitle: employee.position?.title ?? null,
      positionTitleEn: employee.position?.titleEn ?? null,
      departmentName: dept?.name ?? null,
      departmentNameEn: dept?.nameEn ?? null,
      startDate: employee.startDate?.toISOString() ?? null,
      contractType: employee.contractType,
      contractDuration: employee.contractDuration,
      status: employee.status,
    },
    profileComplete: isComplete(employee),
    identityConfirmed: link ? link.status !== "NEW" : true,
    token: link?.token ?? null,
    announcements: announcements.map((a) => ({
      id: a.id,
      title: a.title,
      titleEn: a.titleEn,
      body: a.body,
      bodyEn: a.bodyEn,
      fileName: a.fileName,
      authorName: a.authorName,
      createdAt: a.createdAt.toISOString(),
      read: readIds.has(a.id),
    })),
    personalFiles: employee.documents,
    documents: documents.map((d) => ({ id: d.id, title: d.title, titleEn: d.titleEn, kind: d.kind, fileName: d.fileName, content: d.content })),
    workReports: employee.workReports.map((w) => ({
      id: w.id,
      fileName: w.fileName,
      title: w.title,
      content: w.content,
      periodLabel: w.periodLabel,
      createdAt: w.createdAt.toISOString(),
    })),
    payments: employee.payrollRows.map((r) => ({
      id: r.id,
      period: r.period.label,
      baseSalary: r.baseSalary,
      bonus: r.bonus,
      deductions: r.deductions,
      finalAmount: r.finalAmount,
      status: r.status,
    })),
    resignationSubmitted: Boolean(employee.offboardingRequest),
    tasks,
    wizard,
  };
}

/** Resolves the unique onboarding link a new hire receives by SMS/email. */
export async function getBoardByToken(token: string) {
  const link = await db.onboardingLink.findUnique({
    where: { token },
    include: { employee: {select:{phone:true,user:{select:{isActive:true}}}} },
  });
  if (!link || link.status === "COMPLETED" || link.employee.user?.isActive===false) return null;
  if(!await hasWelcome(link)){
    // Never serialize payroll, documents or saved identity data into a pre-verification response.
    const phone=link.phone ?? link.employee.phone;
    const locked:EssBoard={
      employee:{id:"",name:"",nameEn:"",email:"",phone,avatar:"",nationalId:null,bankAccount:null,sheba:null,
        positionTitle:null,positionTitleEn:null,departmentName:null,departmentNameEn:null,startDate:null,
        contractType:"",contractDuration:null,status:"PENDING"},
      wizard:{step:1,phoneVerified:false,phone,firstName:"",lastName:"",nameEn:"",email:"",photoName:null,
        nationalId:null,birthDate:null,nationalCardFront:null,nationalCardBack:null,birthCertificate:null,
        bankAccount:null,sheba:null,cardHolder:null,done:false},
      token,profileComplete:false,identityConfirmed:false,announcements:[],personalFiles:[],documents:[],
      workReports:[],payments:[],resignationSubmitted:false,tasks:[]
    };
    return locked;
  }
  const board = await getEssBoard(link.employeeId, token);
  if (!board) return null;

  return {
    ...board,
    identityConfirmed: link.phoneVerified,
    token,
    // A profile already filled in needs no wizard, whatever the link says.
    wizard: board.wizard ? { ...board.wizard, done: link.status === "COMPLETED" || board.wizard.done } : null,
  };
}
