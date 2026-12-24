import "server-only";
import { checklistDefaults } from "@/lib/handoff";
import type { Prisma } from "@prisma/client";

export async function provisionOnboarding(db: Prisma.TransactionClient, employeeId: string) {
  const employee = await db.employee.findUnique({
    where: { id: employeeId },
    include: { position: { include: { department: true, team: { include: { department: true } } } }, onboardingRecord: true },
  });
  if (!employee) return "NOT_FOUND";
  if (employee.onboardingRecord) return "RECORD_EXISTS";

  const departmentId = employee.position?.departmentId ?? employee.position?.team?.departmentId ?? null;
  const template =
    (employee.positionId
      ? await db.accessProvisioningTemplate.findFirst({ where: { positionId: employee.positionId }, include: { items: true } })
      : null) ??
    (departmentId
      ? await db.accessProvisioningTemplate.findFirst({ where: { departmentId, positionId: null }, include: { items: true } })
      : null);

  // Organisation documents are handed over too. A document assigned to every
  // department is organisation-wide in practice, so it also reaches people who
  // sit outside one — the CEO, for instance, who otherwise got nothing.
  const departmentCount = await db.department.count();
  const candidates = await db.orgDocument.findMany({ include: { departments: true } });
  const docs = candidates.filter((d) => {
    const orgWide = departmentCount > 0 && d.departments.length >= departmentCount;
    const mine = departmentId ? d.departments.some((x) => x.departmentId === departmentId) : false;
    return orgWide || mine;
  });

  const items = [
    ...(template?.items ?? []).map((i) => ({ type: i.type, label: i.label, labelEn: i.labelEn, description: i.description })),
    ...docs.map((d) => ({ type: "DOCUMENT", label: d.title, labelEn: d.titleEn })),
  ];
  // An empty checklist could never be completed, so ask for a template first
  // rather than creating a record that is stuck at 0/0.
  if (!items.length) {
    const hire=await db.onboardingLink.findFirst({where:{employeeId,candidateId:{not:null}},select:{id:true}});
    if(!hire) return "NO_TEMPLATE";
    items.push(...checklistDefaults().map(i=>({...i,description:null})));
  }

  await db.onboardingRecord.create({
    data: { employeeId, status: "IN_PROGRESS", items: { create: items } },
  });
  return null;
}
