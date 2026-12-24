import { createContext, useContext, useState, ReactNode } from 'react';
import { orgData as initialOrgData, OrgRoot, Department, Team, Position, PositionStatus, JobPosition } from '../data/orgData';
import { hiringRequests as initialRequests, HiringRequest, HiringStage, Candidate, Interview, JobDescFields, PositionSnapshot } from '../data/talentData';
import {
  employees as initialEmployees, Employee, onboardingRecords as initialOnboarding, OnboardingRecord,
  offboardingRequests as initialOffboarding, OffboardingRequest, payrollPeriods as initialPayroll,
  PayrollPeriod, PayrollRow, accessProvisioningTemplates as initialTemplates, AccessProvisioningTemplate,
  onboardingAnnouncements as initialAnnouncements, OnboardingAnnouncement,
  workReports as initialReports, WorkReport,
  onboardingLinks as initialLinks, OnboardingLink,
  employeeTasks as initialTasks, EmployeeTask, TaskStatus,
} from '../data/hrData';

let positionIdCounter = 100;
let teamIdCounter = 100;
let deptIdCounter = 100;
let requestIdCounter = 25;
let candidateIdCounter = 10;
let interviewIdCounter = 10;

function genId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

function today() {
  return new Date().toISOString().split('T')[0];
}

interface OpResult {
  success: boolean;
  error?: string;
}

interface DataContextValue {
  // Org state
  ceoPosition: Position;
  departments: Department[];

  // Department CRUD
  addDepartment: (name: string, nameFa: string) => void;
  editDepartment: (deptId: string, name: string, nameFa: string) => void;
  deleteDepartment: (deptId: string) => OpResult;

  // Team CRUD
  addTeam: (deptId: string, name: string, nameFa: string) => void;
  editTeam: (deptId: string, teamId: string, name: string, nameFa: string) => void;
  deleteTeam: (deptId: string, teamId: string) => OpResult;

  // Position CRUD
  addPosition: (teamId: string, title: string, titleFa: string) => void;
  editPosition: (posId: string, title: string, titleFa: string) => void;
  deletePosition: (posId: string) => OpResult;
  updatePositionEmployee: (posId: string, employeeName: string, employeeNameFa: string, avatar: string) => void;
  clearPositionEmployee: (posId: string) => void;

  // Position operations → cross-workspace
  updateJobPosition: (posId: string, jp: JobPosition) => void;
  startHiring: (posId: string, priority: 'High' | 'Medium' | 'Low', requestedByName: string, requestedByNameFa: string) => string;
  requestReplacement: (posId: string, priority: 'High' | 'Medium' | 'Low', requestedByName: string, requestedByNameFa: string) => string;
  terminateEmployee: (posId: string) => void;
  cancelHiringForPosition: (posId: string, reason: string, cancelledByName: string) => void;
  assignEmployeeToPosition: (posId: string, empId: string, actorName: string) => void;

  // Helper lookups
  findPositionContext: (posId: string) => { dept: Department; team: Team; position: Position } | null;
  findDeptForTeam: (teamId: string) => Department | null;

  // Hiring requests
  hiringRequests: HiringRequest[];
  addHiringRequest: (req: Omit<HiringRequest, 'id' | 'stage' | 'status' | 'approvalStatus' | 'approvers' | 'candidates' | 'interviews' | 'activity'>) => string;

  // Stage 1: Approval chain
  setHiringOwner: (reqId: string, ownerId: string, ownerName: string, ownerNameFa: string, ownerTitle: string, changedBy: string) => void;
  approveRequest: (reqId: string, approverName: string) => void;
  rejectRequest: (reqId: string, approverName: string) => void;
  cancelRequest: (reqId: string, cancelledByName: string) => void;
  configureApprovalChain: (reqId: string, approvers: HiringRequest['approvers']) => void;

  // Stage 2: JD
  updateJD: (reqId: string, jd: string) => void;
  updateJobDescFields: (reqId: string, fields: Partial<JobDescFields>) => void;
  updatePositionSnapshot: (reqId: string, snapshot: Partial<PositionSnapshot>) => void;
  approveJD: (reqId: string, approvedBy: string) => void;
  publishToChannels: (reqId: string, channels: string[]) => void;
  pausePublishing: (reqId: string) => void;

  // Stage 3: Candidates
  addCandidates: (reqId: string, candidates: Candidate[]) => void;
  selectCandidate: (reqId: string, candidateId: string) => void;
  rejectCandidate: (reqId: string, candidateId: string) => void;
  advanceToStage: (reqId: string, stage: HiringStage) => void;

  // Stage 4: Interviews
  addInterview: (reqId: string, iv: Omit<Interview, 'id' | 'status'>) => void;
  recordInterviewResult: (reqId: string, ivId: string, result: 'Pass' | 'Fail', score: number, notes: string) => void;
  cancelInterview: (reqId: string, ivId: string) => void;

  // Stage 5: Offer
  sendOffer: (reqId: string, candidateId: string) => void;
  confirmHire: (reqId: string, candidateId: string, employeeName: string, employeeNameFa: string) => void;

  // HR Operations — Employees
  employees: Employee[];
  addEmployee: (emp: Omit<Employee, 'id' | 'status' | 'onboardingComplete'>) => string;
  updateEmployee: (empId: string, updates: Partial<Employee>) => void;
  terminateEmployeeHR: (empId: string) => void;

  // HR Operations — Onboarding
  onboardingRecords: OnboardingRecord[];
  createOnboardingRecord: (empId: string) => void;
  checkOnboardingItem: (recordId: string, itemId: string, signature?: string) => void;

  // HR Operations — Offboarding
  offboardingRequests: OffboardingRequest[];
  addOffboardingRequest: (empId: string, source: OffboardingRequest['source'], notes: string) => void;
  approveOffboarding: (reqId: string) => void;
  checkOffboardingItem: (reqId: string, itemId: string) => void;
  moveToSettlement: (reqId: string) => void;

  // HR Operations — Payroll
  payrollPeriods: PayrollPeriod[];
  updatePayrollRow: (periodId: string, empId: string, updates: Partial<PayrollRow>) => void;

  // HR Operations — Templates
  accessTemplates: AccessProvisioningTemplate[];
  updateTemplate: (templateId: string, template: AccessProvisioningTemplate) => void;

  // ESS
  announcements: OnboardingAnnouncement[];
  workReports: WorkReport[];
  readAnnouncements: Record<string, boolean>; // announcementId → read per employeeId
  markAnnouncementRead: (annId: string, empId: string) => void;
  addWorkReport: (report: Omit<WorkReport, 'id'>) => void;
  onboardingLinks: OnboardingLink[];
  confirmOnboardingLink: (token: string) => boolean;
  updateEmployeeIdentity: (empId: string, nationalId: string, phone: string, bankAccount: string, sheba: string) => void;

  addAnnouncement: (ann: Omit<OnboardingAnnouncement, 'id' | 'publishedAt'>) => void;

  // ESS — Employee Tasks
  employeeTasks: EmployeeTask[];
  completeTask: (taskId: string) => void;
  approveTaskRequest: (taskId: string, approverName: string) => void;
  rejectTaskRequest: (taskId: string, approverName: string) => void;
}

const DataContext = createContext<DataContextValue | null>(null);

export function DataProvider({ children }: { children: ReactNode }) {
  const [ceoPosition, setCeoPosition] = useState<Position>(initialOrgData.ceoPosition);
  const [departments, setDepartments] = useState<Department[]>(initialOrgData.departments);
  const [hiringRequests, setHiringRequests] = useState<HiringRequest[]>(initialRequests);
  const [employees, setEmployees] = useState<Employee[]>(initialEmployees);
  const [onboardingRecords, setOnboardingRecords] = useState<OnboardingRecord[]>(initialOnboarding);
  const [offboardingRequests, setOffboardingRequests] = useState<OffboardingRequest[]>(initialOffboarding);
  const [payrollPeriods, setPayrollPeriods] = useState<PayrollPeriod[]>(initialPayroll);
  const [accessTemplates, setAccessTemplates] = useState<AccessProvisioningTemplate[]>(initialTemplates);
  const [announcements, setAnnouncements] = useState<OnboardingAnnouncement[]>(initialAnnouncements);
  const [essWorkReports, setEssWorkReports] = useState<WorkReport[]>(initialReports);
  const [readAnnouncements, setReadAnnouncements] = useState<Record<string, boolean>>({});
  const [essLinks, setEssLinks] = useState<OnboardingLink[]>(initialLinks);
  const [employeeTasks, setEmployeeTasks] = useState<EmployeeTask[]>(initialTasks);

  // ─── Helpers ───────────────────────────────────────────────────────────────

  function findPositionContext(posId: string) {
    for (const dept of departments) {
      for (const team of dept.teams) {
        if (team.managerPosition.id === posId) return { dept, team, position: team.managerPosition };
        const pos = team.positions.find(p => p.id === posId);
        if (pos) return { dept, team, position: pos };
      }
      if (dept.managerPosition.id === posId) return { dept, team: dept.teams[0] ?? null as any, position: dept.managerPosition };
    }
    return null;
  }

  function findDeptForTeam(teamId: string) {
    return departments.find(d => d.teams.some(t => t.id === teamId)) ?? null;
  }

  function updatePositionInTree(posId: string, updater: (p: Position) => Position) {
    setDepartments(prev => prev.map(dept => ({
      ...dept,
      managerPosition: dept.managerPosition.id === posId ? updater(dept.managerPosition) : dept.managerPosition,
      teams: dept.teams.map(team => ({
        ...team,
        managerPosition: team.managerPosition.id === posId ? updater(team.managerPosition) : team.managerPosition,
        positions: team.positions.map(p => p.id === posId ? updater(p) : p),
      })),
    })));
  }

  function addActivity(reqId: string, action: string, actionFa: string, actor: string) {
    setHiringRequests(prev => prev.map(r => r.id === reqId ? {
      ...r,
      activity: [...r.activity, { id: genId('act'), date: today(), action, actionFa, actor }],
    } : r));
  }

  // ─── Department CRUD ───────────────────────────────────────────────────────

  function addDepartment(name: string, nameFa: string) {
    const id = `dept-${genId('d')}`;
    const managerPos: Position = {
      id: `pos-${genId('p')}`,
      title: `${name} Director`,
      titleFa: `مدیر ${nameFa}`,
      status: 'Vacant',
    };
    const newDept: Department = { id, name, nameFa, managerPosition: managerPos, teams: [] };
    setDepartments(prev => [...prev, newDept]);
  }

  function editDepartment(deptId: string, name: string, nameFa: string) {
    setDepartments(prev => prev.map(d => d.id === deptId ? { ...d, name, nameFa } : d));
  }

  function deleteDepartment(deptId: string): OpResult {
    const dept = departments.find(d => d.id === deptId);
    if (!dept) return { success: false, error: 'Department not found' };
    if (dept.teams.length > 0) return { success: false, error: 'Cannot delete department with active teams. Remove all teams first.' };
    setDepartments(prev => prev.filter(d => d.id !== deptId));
    return { success: true };
  }

  // ─── Team CRUD ─────────────────────────────────────────────────────────────

  function addTeam(deptId: string, name: string, nameFa: string) {
    const teamId = `team-${genId('t')}`;
    const managerPos: Position = {
      id: `pos-${genId('p')}`,
      title: `${name} Lead`,
      titleFa: `سرپرست ${nameFa}`,
      status: 'Vacant',
    };
    const newTeam: Team = { id: teamId, name, nameFa, managerPosition: managerPos, positions: [] };
    setDepartments(prev => prev.map(d => d.id === deptId ? { ...d, teams: [...d.teams, newTeam] } : d));
  }

  function editTeam(deptId: string, teamId: string, name: string, nameFa: string) {
    setDepartments(prev => prev.map(d => d.id === deptId ? {
      ...d,
      teams: d.teams.map(t => t.id === teamId ? { ...t, name, nameFa } : t),
    } : d));
  }

  function deleteTeam(deptId: string, teamId: string): OpResult {
    const dept = departments.find(d => d.id === deptId);
    const team = dept?.teams.find(t => t.id === teamId);
    if (!team) return { success: false, error: 'Team not found' };
    const hasFilledPositions = team.positions.some(p => p.status === 'Filled') || team.managerPosition.status === 'Filled';
    if (hasFilledPositions) return { success: false, error: 'Cannot delete team with filled positions. Remove employees first.' };
    setDepartments(prev => prev.map(d => d.id === deptId ? { ...d, teams: d.teams.filter(t => t.id !== teamId) } : d));
    return { success: true };
  }

  // ─── Position CRUD ─────────────────────────────────────────────────────────

  function addPosition(teamId: string, title: string, titleFa: string) {
    const posId = `pos-${genId('p')}`;
    const newPos: Position = { id: posId, title, titleFa, status: 'Vacant' };
    setDepartments(prev => prev.map(d => ({
      ...d,
      teams: d.teams.map(t => t.id === teamId ? { ...t, positions: [...t.positions, newPos] } : t),
    })));
  }

  function editPosition(posId: string, title: string, titleFa: string) {
    updatePositionInTree(posId, p => ({ ...p, title, titleFa }));
  }

  function deletePosition(posId: string): OpResult {
    const ctx = findPositionContext(posId);
    if (!ctx) return { success: false, error: 'Position not found' };
    if (ctx.position.status === 'Filled') return { success: false, error: 'Cannot delete a position with an active employee. Terminate the employee first.' };
    if (ctx.position.status === 'Hiring') return { success: false, error: 'Cannot delete a position with an active hiring session. Cancel the hiring request first.' };
    setDepartments(prev => prev.map(d => ({
      ...d,
      teams: d.teams.map(t => ({
        ...t,
        positions: t.positions.filter(p => p.id !== posId),
      })),
    })));
    return { success: true };
  }

  function updatePositionEmployee(posId: string, employeeName: string, employeeNameFa: string, avatar: string) {
    updatePositionInTree(posId, p => ({ ...p, status: 'Filled', employeeName, employeeNameFa, avatar }));
  }

  function clearPositionEmployee(posId: string) {
    updatePositionInTree(posId, p => ({ ...p, status: 'Vacant', employeeName: undefined, employeeNameFa: undefined, avatar: undefined }));
  }

  // ─── Position Operations ───────────────────────────────────────────────────

  function updateJobPosition(posId: string, jp: JobPosition) {
    updatePositionInTree(posId, p => ({ ...p, jobPosition: jp }));
    const ceoPos = ceoPosition;
    if (ceoPos.id === posId) setCeoPosition(prev => ({ ...prev, jobPosition: jp }));
  }

  function buildSnapshot(pos: Position): PositionSnapshot | undefined {
    const jp = pos.jobPosition;
    if (!jp) return undefined;
    return {
      salaryMin: jp.salaryMin, salaryMax: jp.salaryMax,
      experienceMin: jp.experienceMin,
      ageMin: jp.ageMin, ageMax: jp.ageMax,
      educationDegree: jp.educationDegree,
      fieldOfStudy: jp.fieldOfStudy, fieldOfStudyFa: jp.fieldOfStudyFa,
      keySkills: jp.keySkills,
    };
  }

  function startHiring(posId: string, priority: 'High' | 'Medium' | 'Low', requestedByName: string, requestedByNameFa: string): string {
    const ctx = findPositionContext(posId);
    if (!ctx) return '';
    const reqId = `HR-${String(requestIdCounter++).padStart(3, '0')}`;
    const jp = ctx.position.jobPosition;
    const salaryRange = jp?.salaryMin != null && jp?.salaryMax != null
      ? `$${jp.salaryMin.toLocaleString()} – $${jp.salaryMax.toLocaleString()}`
      : '';
    updatePositionInTree(posId, p => ({ ...p, status: 'Hiring' }));
    const newReq: HiringRequest = {
      id: reqId,
      positionTitle: jp?.title ?? ctx.position.title,
      positionTitleFa: jp?.titleFa ?? ctx.position.titleFa,
      positionId: posId,
      department: ctx.dept.name,
      departmentFa: ctx.dept.nameFa,
      team: ctx.team?.name ?? ctx.dept.name,
      teamFa: ctx.team?.nameFa ?? ctx.dept.nameFa,
      reason: 'New Position',
      salaryRange,
      priority,
      stage: 1,
      status: 'Active',
      requestedBy: requestedByName,
      requestedByFa: requestedByNameFa,
      requestDate: today(),
      approvalStatus: 'Pending',
      approvers: [
        { name: 'Arash Karimi', nameFa: 'آرش کریمی', role: 'CEO', roleFa: 'مدیرعامل', status: 'Pending' },
        { name: 'Sara Nazari', nameFa: 'سارا نظری', role: 'HR Director', roleFa: 'مدیر منابع انسانی', status: 'Pending' },
      ],
      candidates: [],
      interviews: [],
      activity: [
        { id: genId('act'), date: today(), action: `Hiring request created from Organization Workspace — Position: ${ctx.position.title}`, actionFa: `درخواست جذب از فضای کاری سازمان ایجاد شد — جایگاه: ${ctx.position.titleFa}`, actor: requestedByName },
      ],
      positionSnapshot: buildSnapshot(ctx.position),
    };
    setHiringRequests(prev => [...prev, newReq]);
    return reqId;
  }

  function requestReplacement(posId: string, priority: 'High' | 'Medium' | 'Low', requestedByName: string, requestedByNameFa: string): string {
    const ctx = findPositionContext(posId);
    if (!ctx) return '';
    const reqId = `HR-${String(requestIdCounter++).padStart(3, '0')}`;
    const jp = ctx.position.jobPosition;
    const salaryRange = jp?.salaryMin != null && jp?.salaryMax != null
      ? `$${jp.salaryMin.toLocaleString()} – $${jp.salaryMax.toLocaleString()}`
      : '';
    const newReq: HiringRequest = {
      id: reqId,
      positionTitle: jp?.title ?? ctx.position.title,
      positionTitleFa: jp?.titleFa ?? ctx.position.titleFa,
      positionId: posId,
      department: ctx.dept.name,
      departmentFa: ctx.dept.nameFa,
      team: ctx.team?.name ?? ctx.dept.name,
      teamFa: ctx.team?.nameFa ?? ctx.dept.nameFa,
      reason: 'Replacement',
      salaryRange,
      priority,
      stage: 1,
      status: 'Active',
      requestedBy: requestedByName,
      requestedByFa: requestedByNameFa,
      requestDate: today(),
      approvalStatus: 'Pending',
      approvers: [
        { name: 'Arash Karimi', nameFa: 'آرش کریمی', role: 'CEO', roleFa: 'مدیرعامل', status: 'Pending' },
        { name: 'Sara Nazari', nameFa: 'سارا نظری', role: 'HR Director', roleFa: 'مدیر منابع انسانی', status: 'Pending' },
      ],
      candidates: [],
      interviews: [],
      activity: [
        { id: genId('act'), date: today(), action: `Replacement request created — replacing ${ctx.position.employeeName ?? 'current employee'} in ${ctx.position.title}`, actionFa: `درخواست جایگزینی ایجاد شد — جایگاه: ${ctx.position.titleFa}`, actor: requestedByName },
      ],
      positionSnapshot: buildSnapshot(ctx.position),
    };
    setHiringRequests(prev => [...prev, newReq]);
    return reqId;
  }

  function terminateEmployee(posId: string) {
    // Set matching employee to Inactive
    setEmployees(prev => prev.map(e => e.positionId === posId ? { ...e, status: 'Inactive', positionId: '', positionTitle: '', positionTitleFa: '' } : e));
    updatePositionInTree(posId, p => ({ ...p, status: 'Vacant', employeeName: undefined, employeeNameFa: undefined, avatar: undefined }));
  }

  function assignEmployeeToPosition(posId: string, empId: string, actorName: string) {
    const emp = employees.find(e => e.id === empId);
    if (!emp) return;
    const ctx = findPositionContext(posId);
    const posTitle = ctx?.position.title ?? '';
    const posTitleFa = ctx?.position.titleFa ?? '';
    const deptName = ctx?.dept.name ?? emp.department;
    const deptNameFa = ctx?.dept.nameFa ?? emp.departmentFa;
    const teamName = ctx?.team?.name ?? emp.team;
    const teamNameFa = ctx?.team?.nameFa ?? emp.teamFa;
    // Update employee: Active + attach to position
    setEmployees(prev => prev.map(e => e.id === empId ? {
      ...e,
      status: 'Active',
      positionId: posId,
      positionTitle: posTitle,
      positionTitleFa: posTitleFa,
      department: deptName,
      departmentFa: deptNameFa,
      team: teamName,
      teamFa: teamNameFa,
      startDate: e.startDate || today(),
    } : e));
    // Update position: Filled
    updatePositionInTree(posId, p => ({ ...p, status: 'Filled', employeeName: emp.name, employeeNameFa: emp.nameFa, avatar: emp.avatar }));
    // Also update CEO position if needed
    if (ceoPosition.id === posId) {
      setCeoPosition(prev => ({ ...prev, status: 'Filled', employeeName: emp.name, employeeNameFa: emp.nameFa, avatar: emp.avatar }));
    }
  }

  function cancelHiringForPosition(posId: string, reason: string, cancelledByName: string) {
    const ctx = findPositionContext(posId);
    if (!ctx) return;
    // Find related active hiring request
    const activeReq = hiringRequests.find(r =>
      r.positionTitle === ctx.position.title &&
      r.department === ctx.dept.name &&
      r.status === 'Active' &&
      r.stage === 1
    );
    if (activeReq) {
      setHiringRequests(prev => prev.map(r => r.id === activeReq.id ? {
        ...r,
        status: 'Cancelled',
        activity: [...r.activity, { id: genId('act'), date: today(), action: `Hiring cancelled — reason: ${reason}`, actionFa: `جذب لغو شد — دلیل: ${reason}`, actor: cancelledByName }],
      } : r));
    }
    updatePositionInTree(posId, p => ({ ...p, status: 'Vacant' }));
  }

  // ─── Hiring Request CRUD ───────────────────────────────────────────────────

  function addHiringRequest(req: Omit<HiringRequest, 'id' | 'stage' | 'status' | 'approvalStatus' | 'approvers' | 'candidates' | 'interviews' | 'activity'>): string {
    const reqId = `HR-${String(requestIdCounter++).padStart(3, '0')}`;
    const newReq: HiringRequest = {
      ...req,
      id: reqId,
      stage: 1,
      status: 'Active',
      approvalStatus: 'Pending',
      approvers: [
        { name: 'Arash Karimi', nameFa: 'آرش کریمی', role: 'CEO', roleFa: 'مدیرعامل', status: 'Pending' },
        { name: 'Sara Nazari', nameFa: 'سارا نظری', role: 'HR Director', roleFa: 'مدیر منابع انسانی', status: 'Pending' },
      ],
      candidates: [],
      interviews: [],
      activity: [{ id: genId('act'), date: today(), action: 'Request created manually', actionFa: 'درخواست به‌صورت دستی ایجاد شد', actor: req.requestedBy }],
    };
    setHiringRequests(prev => [...prev, newReq]);
    return reqId;
  }

  function setHiringOwner(reqId: string, ownerId: string, ownerName: string, ownerNameFa: string, ownerTitle: string, changedBy: string) {
    setHiringRequests(prev => prev.map(r => {
      if (r.id !== reqId) return r;
      const entry = { id: genId('act'), date: today(), action: `Hiring Owner set to ${ownerName}`, actionFa: `مسئول جذب به ${ownerNameFa} تغییر یافت`, actor: changedBy };
      return { ...r, hiringOwnerId: ownerId, hiringOwnerName: ownerName, hiringOwnerNameFa: ownerNameFa, hiringOwnerTitle: ownerTitle, activity: [...r.activity, entry] };
    }));
  }

  function approveRequest(reqId: string, approverName: string) {
    setHiringRequests(prev => prev.map(r => {
      if (r.id !== reqId) return r;
      const updatedApprovers = r.approvers.map(a =>
        a.name === approverName ? { ...a, status: 'Approved' as const } : a
      );
      const allApproved = updatedApprovers.every(a => a.status === 'Approved');
      return {
        ...r,
        approvers: updatedApprovers,
        approvalStatus: allApproved ? 'Approved' : 'Pending',
        stage: allApproved ? 2 : r.stage,
        activity: [...r.activity, {
          id: genId('act'), date: today(),
          action: allApproved ? `All approvals complete — moving to Stage 02: JD Completion` : `${approverName} approved the request`,
          actionFa: allApproved ? 'همه تاییدیه‌ها دریافت شد — انتقال به مرحله ۰۲' : `${approverName} درخواست را تایید کرد`,
          actor: approverName,
        }],
      };
    }));
  }

  function rejectRequest(reqId: string, approverName: string) {
    setHiringRequests(prev => prev.map(r => {
      if (r.id !== reqId) return r;
      const updatedApprovers = r.approvers.map(a =>
        a.name === approverName ? { ...a, status: 'Rejected' as const } : a
      );
      // Find the position and revert to Vacant
      const posCtxKey = `${r.positionTitle}__${r.department}`;
      return {
        ...r,
        approvers: updatedApprovers,
        approvalStatus: 'Rejected',
        status: 'Active', // stays active but rejected
        activity: [...r.activity, { id: genId('act'), date: today(), action: `${approverName} rejected the request`, actionFa: `${approverName} درخواست را رد کرد`, actor: approverName }],
      };
    }));
    // Revert position to Vacant
    setDepartments(prev => prev.map(d => ({
      ...d,
      teams: d.teams.map(t => ({
        ...t,
        positions: t.positions.map(p =>
          p.title === hiringRequests.find(r => r.id === reqId)?.positionTitle && p.status === 'Hiring'
            ? { ...p, status: 'Vacant' } : p
        ),
      })),
    })));
  }

  function cancelRequest(reqId: string, cancelledByName: string) {
    const req = hiringRequests.find(r => r.id === reqId);
    if (!req) return;
    setHiringRequests(prev => prev.map(r => r.id === reqId ? {
      ...r,
      status: 'Cancelled',
      activity: [...r.activity, { id: genId('act'), date: today(), action: 'Request cancelled', actionFa: 'درخواست لغو شد', actor: cancelledByName }],
    } : r));
    // Revert related position to Vacant
    setDepartments(prev => prev.map(d => ({
      ...d,
      teams: d.teams.map(t => ({
        ...t,
        managerPosition: t.managerPosition.title === req.positionTitle && t.managerPosition.status === 'Hiring' ? { ...t.managerPosition, status: 'Vacant' } : t.managerPosition,
        positions: t.positions.map(p => p.title === req.positionTitle && p.status === 'Hiring' ? { ...p, status: 'Vacant' } : p),
      })),
    })));
  }

  function configureApprovalChain(reqId: string, approvers: HiringRequest['approvers']) {
    setHiringRequests(prev => prev.map(r => r.id === reqId ? { ...r, approvers } : r));
  }

  // ─── Stage 2: JD ──────────────────────────────────────────────────────────

  function updateJD(reqId: string, jd: string) {
    setHiringRequests(prev => prev.map(r => r.id === reqId ? { ...r, jobDescription: jd } : r));
  }

  function updateJobDescFields(reqId: string, fields: Partial<JobDescFields>) {
    setHiringRequests(prev => prev.map(r => r.id === reqId ? { ...r, jobDesc: { ...r.jobDesc, ...fields } } : r));
  }

  function updatePositionSnapshot(reqId: string, snapshot: Partial<PositionSnapshot>) {
    setHiringRequests(prev => prev.map(r => r.id === reqId ? { ...r, positionSnapshot: { ...r.positionSnapshot, ...snapshot } } : r));
  }

  function approveJD(reqId: string, approvedBy: string) {
    setHiringRequests(prev => prev.map(r => r.id === reqId ? {
      ...r,
      jdApproved: true,
      activity: [...r.activity, { id: genId('act'), date: today(), action: 'Job Description approved by HR', actionFa: 'شرح شغل توسط HR تأیید شد', actor: approvedBy }],
    } : r));
  }

  function publishToChannels(reqId: string, channels: string[]) {
    setHiringRequests(prev => prev.map(r => r.id === reqId ? {
      ...r,
      publishedChannels: channels,
      stage: Math.max(r.stage, 3) as HiringStage,
      activity: [...r.activity, {
        id: genId('act'), date: today(),
        action: `Job description published on: ${channels.join(', ')}`,
        actionFa: `شرح شغل منتشر شد: ${channels.join('، ')}`,
        actor: 'HR System',
      }],
    } : r));
  }

  function pausePublishing(reqId: string) {
    addActivity(reqId, 'Publishing paused', 'انتشار متوقف شد', 'HR Manager');
  }

  // ─── Stage 3: Candidates ──────────────────────────────────────────────────

  function addCandidates(reqId: string, candidates: Candidate[]) {
    setHiringRequests(prev => prev.map(r => r.id === reqId ? {
      ...r,
      candidates: [...r.candidates, ...candidates],
      activity: [...r.activity, {
        id: genId('act'), date: today(),
        action: `${candidates.length} resume(s) received and analyzed by AI`,
        actionFa: `${candidates.length} رزومه دریافت و توسط AI تحلیل شد`,
        actor: 'AI System',
      }],
    } : r));
  }

  function selectCandidate(reqId: string, candidateId: string) {
    setHiringRequests(prev => prev.map(r => {
      if (r.id !== reqId) return r;
      const cand = r.candidates.find(c => c.id === candidateId);
      return {
        ...r,
        candidates: r.candidates.map(c => c.id === candidateId ? { ...c, status: 'Selected' as const } : c),
        activity: [...r.activity, {
          id: genId('act'), date: today(),
          action: `Candidate ${cand?.name ?? candidateId} selected for next stage`,
          actionFa: `کاندیدا ${cand?.nameFa ?? candidateId} برای مرحله بعد انتخاب شد`,
          actor: 'HR Manager',
        }],
      };
    }));
  }

  function rejectCandidate(reqId: string, candidateId: string) {
    setHiringRequests(prev => prev.map(r => {
      if (r.id !== reqId) return r;
      const cand = r.candidates.find(c => c.id === candidateId);
      return {
        ...r,
        candidates: r.candidates.map(c => c.id === candidateId ? { ...c, status: 'Rejected' as const } : c),
        activity: [...r.activity, {
          id: genId('act'), date: today(),
          action: `Candidate ${cand?.name ?? candidateId} rejected at resume screening stage`,
          actionFa: `کاندیدا ${cand?.nameFa ?? candidateId} در مرحله انتخاب رزومه رد شد`,
          actor: 'HR Manager',
        }],
      };
    }));
  }

  function advanceToStage(reqId: string, stage: HiringStage) {
    setHiringRequests(prev => prev.map(r => r.id === reqId ? {
      ...r,
      stage,
      activity: [...r.activity, {
        id: genId('act'), date: today(),
        action: `Advanced to Stage 0${stage}`,
        actionFa: `انتقال به مرحله ۰${stage}`,
        actor: 'System',
      }],
    } : r));
  }

  // ─── Stage 4: Interviews ──────────────────────────────────────────────────

  function addInterview(reqId: string, iv: Omit<Interview, 'id' | 'status'>) {
    const newIv: Interview = { ...iv, id: genId('int'), status: 'Scheduled' };
    setHiringRequests(prev => prev.map(r => r.id !== reqId ? r : {
      ...r,
      interviews: [...r.interviews, newIv],
      activity: [...r.activity, {
        id: genId('act'), date: today(),
        action: `Interview scheduled: ${iv.stage} — ${iv.type} with ${iv.interviewer} on ${iv.date}`,
        actionFa: `مصاحبه تنظیم شد: ${iv.stage} — ${iv.type} با ${iv.interviewer} در تاریخ ${iv.date}`,
        actor: iv.interviewer,
      }],
    }));
  }

  function recordInterviewResult(reqId: string, ivId: string, result: 'Pass' | 'Fail', score: number, notes: string) {
    setHiringRequests(prev => prev.map(r => {
      if (r.id !== reqId) return r;
      const iv = r.interviews.find(i => i.id === ivId);
      return {
        ...r,
        interviews: r.interviews.map(i => i.id === ivId ? { ...i, result, score, notes, status: 'Completed' as const } : i),
        activity: [...r.activity, {
          id: genId('act'), date: today(),
          action: `Interview result recorded: ${iv?.stage ?? ''} — ${result} (Score: ${score}/10)`,
          actionFa: `نتیجه مصاحبه ثبت شد: ${iv?.stage ?? ''} — ${result === 'Pass' ? 'قبول' : 'رد'} (امتیاز: ${score}/۱۰)`,
          actor: iv?.interviewer ?? 'Interviewer',
        }],
      };
    }));
  }

  function cancelInterview(reqId: string, ivId: string) {
    setHiringRequests(prev => prev.map(r => r.id !== reqId ? r : {
      ...r,
      interviews: r.interviews.map(i => i.id === ivId ? { ...i, status: 'Cancelled' as const } : i),
      activity: [...r.activity, { id: genId('act'), date: today(), action: 'Interview cancelled', actionFa: 'مصاحبه لغو شد', actor: 'HR Manager' }],
    }));
  }

  // ─── Stage 5: Offer ───────────────────────────────────────────────────────

  function sendOffer(reqId: string, candidateId: string) {
    setHiringRequests(prev => prev.map(r => {
      if (r.id !== reqId) return r;
      const cand = r.candidates.find(c => c.id === candidateId);
      return {
        ...r,
        stage: 5 as HiringStage,
        candidates: r.candidates.map(c => c.id === candidateId ? { ...c, status: 'Offer Sent' as const } : c),
        activity: [...r.activity, {
          id: genId('act'), date: today(),
          action: `Offer letter sent to ${cand?.name ?? candidateId}`,
          actionFa: `نامه پیشنهاد به ${cand?.nameFa ?? candidateId} ارسال شد`,
          actor: 'HR Manager',
        }],
      };
    }));
  }

  // ─── HR Operations ────────────────────────────────────────────────────────

  function addEmployee(emp: Omit<Employee, 'id' | 'status' | 'onboardingComplete'>): string {
    const id = `emp-${genId('e')}`;
    const newEmp: Employee = { ...emp, id, status: 'Active', onboardingComplete: false };
    setEmployees(prev => [...prev, newEmp]);
    // Mark position as filled in org tree
    updatePositionInTree(emp.positionId, p => ({ ...p, status: 'Filled', employeeName: emp.name, employeeNameFa: emp.nameFa, avatar: emp.avatar }));
    return id;
  }

  function updateEmployee(empId: string, updates: Partial<Employee>) {
    setEmployees(prev => prev.map(e => e.id === empId ? { ...e, ...updates } : e));
  }

  function terminateEmployeeHR(empId: string) {
    const emp = employees.find(e => e.id === empId);
    if (!emp) return;
    setEmployees(prev => prev.map(e => e.id === empId ? { ...e, status: 'Offboarding' } : e));
  }

  function createOnboardingRecord(empId: string) {
    const emp = employees.find(e => e.id === empId);
    if (!emp) return;
    const template = accessTemplates.find(t => t.departmentName === emp.department);
    const checklist = [
      ...(template?.systems ?? []).map(s => ({
        id: genId('ci'), type: 'system' as const, label: s.name, description: s.description, checked: false,
      })),
      ...(template?.equipment ?? []).map(eq => ({
        id: genId('ci'), type: 'equipment' as const, label: eq.name, description: eq.description, checked: false,
      })),
      { id: genId('ci'), type: 'document' as const, label: 'HR Culture Document', description: 'Company culture handbook', checked: false },
    ];
    const record: OnboardingRecord = {
      id: genId('ob'),
      employeeId: empId,
      employeeName: emp.name,
      positionTitle: emp.positionTitle,
      department: emp.department,
      startDate: emp.startDate,
      status: 'In Progress',
      checklist,
    };
    setOnboardingRecords(prev => [...prev, record]);
  }

  function checkOnboardingItem(recordId: string, itemId: string, signature?: string) {
    setOnboardingRecords(prev => prev.map(r => {
      if (r.id !== recordId) return r;
      const updated = r.checklist.map(c => c.id === itemId ? {
        ...c, checked: !c.checked,
        digitalSignature: signature ?? c.digitalSignature,
        signedAt: signature ? today() : c.signedAt,
      } : c);
      const allDone = updated.every(c => c.checked);
      return { ...r, checklist: updated, status: allDone ? 'Completed' : 'In Progress', completedAt: allDone ? today() : r.completedAt };
    }));
    if (signature) {
      const record = onboardingRecords.find(r => r.id === recordId);
      if (record) updateEmployee(record.employeeId, { onboardingComplete: true });
    }
  }

  function addOffboardingRequest(empId: string, source: OffboardingRequest['source'], notes: string) {
    const emp = employees.find(e => e.id === empId);
    if (!emp) return;
    const onboardRec = onboardingRecords.find(r => r.employeeId === empId);
    const checklist = [
      ...(onboardRec?.checklist.filter(c => c.type === 'system').map(c => ({
        id: genId('oc'), type: 'system' as const, label: `Revoke ${c.label} access`, checked: false,
      })) ?? []),
      ...(onboardRec?.checklist.filter(c => c.type === 'equipment').map(c => ({
        id: genId('oc'), type: 'equipment' as const, label: `Return ${c.label}`, checked: false,
      })) ?? []),
      { id: genId('oc'), type: 'document' as const, label: 'Sign exit documents', checked: false },
      { id: genId('oc'), type: 'document' as const, label: 'Final settlement approval', checked: false },
    ];
    const req: OffboardingRequest = {
      id: genId('off'),
      employeeId: empId,
      employeeName: emp.name,
      employeeNameFa: emp.nameFa,
      department: emp.department,
      positionTitle: emp.positionTitle,
      source,
      status: 'Requested',
      requestDate: today(),
      checklist,
      notes,
    };
    setOffboardingRequests(prev => [...prev, req]);
    terminateEmployeeHR(empId);
  }

  function approveOffboarding(reqId: string) {
    setOffboardingRequests(prev => prev.map(r => r.id === reqId ? { ...r, status: 'Approved', approvedDate: today() } : r));
  }

  function checkOffboardingItem(reqId: string, itemId: string) {
    setOffboardingRequests(prev => prev.map(r => {
      if (r.id !== reqId) return r;
      return { ...r, checklist: r.checklist.map(c => c.id === itemId ? { ...c, checked: !c.checked } : c) };
    }));
  }

  function moveToSettlement(reqId: string) {
    setOffboardingRequests(prev => prev.map(r => r.id !== reqId ? r : { ...r, status: 'Settlement' }));
    const req = offboardingRequests.find(r => r.id === reqId);
    if (req) {
      setEmployees(prev => prev.map(e => e.id === req.employeeId ? { ...e, status: 'Settled' } : e));
      // Clear the position in org tree
      updatePositionInTree(employees.find(e => e.id === req.employeeId)?.positionId ?? '', p => ({
        ...p, status: 'Vacant', employeeName: undefined, employeeNameFa: undefined, avatar: undefined,
      }));
    }
  }

  function updatePayrollRow(periodId: string, empId: string, updates: Partial<PayrollRow>) {
    setPayrollPeriods(prev => prev.map(p => p.id !== periodId ? p : {
      ...p,
      rows: p.rows.map(r => r.employeeId === empId ? { ...r, ...updates, finalAmount: (updates.baseSalary ?? r.baseSalary) + (updates.bonus ?? r.bonus) - (updates.deductions ?? r.deductions) } : r),
    }));
  }

  function updateTemplate(templateId: string, template: AccessProvisioningTemplate) {
    setAccessTemplates(prev => prev.map(t => t.id === templateId ? template : t));
  }

  // ─── ESS ─────────────────────────────────────────────────────────────────

  function markAnnouncementRead(annId: string, empId: string) {
    setReadAnnouncements(prev => ({ ...prev, [`${empId}:${annId}`]: true }));
  }

  function addAnnouncement(ann: Omit<OnboardingAnnouncement, 'id' | 'publishedAt'>) {
    const newAnn: OnboardingAnnouncement = {
      ...ann,
      id: genId('ann'),
      publishedAt: today(),
    };
    setAnnouncements(prev => [newAnn, ...prev]);
  }

  function addWorkReport(report: Omit<WorkReport, 'id'>) {
    const newReport: WorkReport = { ...report, id: genId('wr') };
    setEssWorkReports(prev => [...prev, newReport]);
  }

  function confirmOnboardingLink(token: string): boolean {
    const link = essLinks.find(l => l.token === token && !l.used);
    if (!link) return false;
    setEssLinks(prev => prev.map(l => l.token === token ? { ...l, used: true, confirmedAt: today() } : l));
    return true;
  }

  function updateEmployeeIdentity(empId: string, nationalId: string, phone: string, bankAccount: string, sheba: string) {
    setEmployees(prev => prev.map(e => e.id === empId ? { ...e, nationalId, phone, bankAccount, sheba } : e));
  }

  // ─── Employee Tasks ───────────────────────────────────────────────────────

  function completeTask(taskId: string) {
    setEmployeeTasks(prev => prev.map(t =>
      t.id === taskId ? { ...t, status: 'Completed' as TaskStatus, completedAt: today() } : t
    ));
  }

  function approveTaskRequest(taskId: string, approverName: string) {
    const task = employeeTasks.find(t => t.id === taskId);
    if (!task?.approvalContext) return;
    const { requestId, requestType } = task.approvalContext;
    if (requestType === 'hiring') {
      approveRequest(requestId, approverName);
    }
    completeTask(taskId);
  }

  function rejectTaskRequest(taskId: string, approverName: string) {
    const task = employeeTasks.find(t => t.id === taskId);
    if (!task?.approvalContext) return;
    const { requestId, requestType } = task.approvalContext;
    if (requestType === 'hiring') {
      rejectRequest(requestId, approverName);
    }
    completeTask(taskId);
  }

  function confirmHire(reqId: string, candidateId: string, employeeName: string, employeeNameFa: string) {
    const req = hiringRequests.find(r => r.id === reqId);
    if (!req) return;
    const cand = req.candidates.find(c => c.id === candidateId);
    if (!cand) return;

    // Update position to Filled with new employee
    const initials = employeeName.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
    setDepartments(prev => prev.map(d => ({
      ...d,
      teams: d.teams.map(t => ({
        ...t,
        managerPosition: t.managerPosition.title === req.positionTitle && t.managerPosition.status === 'Hiring'
          ? { ...t.managerPosition, status: 'Filled', employeeName, employeeNameFa, avatar: initials }
          : t.managerPosition,
        positions: t.positions.map(p =>
          p.title === req.positionTitle && p.status === 'Hiring'
            ? { ...p, status: 'Filled', employeeName, employeeNameFa, avatar: initials }
            : p
        ),
      })),
    })));

    // Update request to Completed
    setHiringRequests(prev => prev.map(r => r.id !== reqId ? r : {
      ...r,
      status: 'Completed',
      candidates: r.candidates.map(c => c.id === candidateId ? { ...c, status: 'Hired' as const } : c),
      activity: [...r.activity, {
        id: genId('act'), date: today(),
        action: `${employeeName} confirmed as hired — Position now filled. Onboarding process initiated.`,
        actionFa: `${employeeNameFa} استخدام تایید شد — جایگاه پر شد. فرآیند آموزش شروع شد.`,
        actor: 'HR Manager',
      }],
    }));
  }

  return (
    <DataContext.Provider value={{
      ceoPosition, departments,
      addDepartment, editDepartment, deleteDepartment,
      addTeam, editTeam, deleteTeam,
      addPosition, editPosition, deletePosition, updatePositionEmployee, clearPositionEmployee,
      updateJobPosition,
      startHiring, requestReplacement, terminateEmployee, cancelHiringForPosition, assignEmployeeToPosition,
      findPositionContext, findDeptForTeam,
      hiringRequests, addHiringRequest,
      setHiringOwner, approveRequest, rejectRequest, cancelRequest, configureApprovalChain,
      updateJD, updateJobDescFields, updatePositionSnapshot, approveJD, publishToChannels, pausePublishing,
      addCandidates, selectCandidate, rejectCandidate, advanceToStage,
      addInterview, recordInterviewResult, cancelInterview,
      sendOffer, confirmHire,
      employees, addEmployee, updateEmployee, terminateEmployeeHR,
      onboardingRecords, createOnboardingRecord, checkOnboardingItem,
      offboardingRequests, addOffboardingRequest, approveOffboarding, checkOffboardingItem, moveToSettlement,
      payrollPeriods, updatePayrollRow,
      accessTemplates, updateTemplate,
      announcements, workReports: essWorkReports, readAnnouncements,
      markAnnouncementRead, addWorkReport, addAnnouncement, onboardingLinks: essLinks,
      confirmOnboardingLink, updateEmployeeIdentity,
      employeeTasks, completeTask, approveTaskRequest, rejectTaskRequest,
    }}>
      {children}
    </DataContext.Provider>
  );
}

export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData must be used inside DataProvider');
  return ctx;
}
