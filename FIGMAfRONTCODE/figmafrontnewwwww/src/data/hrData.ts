// ─── Employee ─────────────────────────────────────────────────────────────────

export type EmployeeStatus = 'Active' | 'Offboarding' | 'Settled';

export interface Employee {
  id: string;
  name: string;
  nameFa: string;
  nationalId: string;
  email: string;
  phone: string;
  avatar: string;
  positionTitle: string;
  positionTitleFa: string;
  positionId: string;
  department: string;
  departmentFa: string;
  team: string;
  teamFa: string;
  startDate: string;
  contractType: 'Full-time' | 'Part-time' | 'Contract';
  contractDuration: string;
  salary: number;
  probationSalary: number;
  probationDuration: string;
  benefits: string;
  status: EmployeeStatus;
  onboardingComplete: boolean;
  // From Talent Acquisition (read-only in HR)
  resumeSummary?: string;
  // ESS self-service fields
  bankAccount?: string;
  sheba?: string;
}

// ─── Access Provisioning Template ─────────────────────────────────────────────

export interface AccessSystem {
  id: string;
  name: string;
  description: string;
}

export interface EquipmentItem {
  id: string;
  name: string;
  description: string;
}

export interface AccessProvisioningTemplate {
  id: string;
  departmentId: string;
  departmentName: string;
  positionId?: string;
  positionTitle?: string;
  systems: AccessSystem[];
  equipment: EquipmentItem[];
}

// ─── Onboarding Record ────────────────────────────────────────────────────────

export interface OnboardingCheckItem {
  id: string;
  type: 'system' | 'equipment' | 'document';
  label: string;
  description?: string;
  checked: boolean;
  digitalSignature?: string; // for equipment items
  signedAt?: string;
}

export interface OnboardingRecord {
  id: string;
  employeeId: string;
  employeeName: string;
  positionTitle: string;
  department: string;
  startDate: string;
  completedAt?: string;
  status: 'In Progress' | 'Completed';
  checklist: OnboardingCheckItem[];
  previousEmployeeReports?: string[];
}

// ─── Offboarding Request ──────────────────────────────────────────────────────

export type OffboardingStatus = 'Requested' | 'Approved' | 'Settlement';
export type OffboardingSource = 'Resignation' | 'HR Direct';

export interface OffboardingCheckItem {
  id: string;
  label: string;
  checked: boolean;
  type: 'system' | 'equipment' | 'document';
}

export interface OffboardingRequest {
  id: string;
  employeeId: string;
  employeeName: string;
  employeeNameFa: string;
  department: string;
  positionTitle: string;
  source: OffboardingSource;
  status: OffboardingStatus;
  requestDate: string;
  approvedDate?: string;
  exitDate?: string;
  checklist: OffboardingCheckItem[];
  notes: string;
}

// ─── Payroll ──────────────────────────────────────────────────────────────────

export type PaymentStatus = 'Paid' | 'Pending' | 'Deferred';

export interface PayrollRow {
  employeeId: string;
  employeeName: string;
  department: string;
  positionTitle: string;
  baseSalary: number;
  bonus: number;
  deductions: number;
  finalAmount: number;
  paymentStatus: PaymentStatus;
  notes: string;
}

export interface PayrollPeriod {
  id: string;
  month: number;
  year: number;
  rows: PayrollRow[];
  closedAt?: string;
}

// ─── Initial Data ─────────────────────────────────────────────────────────────

export const employees: Employee[] = [
  {
    id: 'emp-ceo',
    name: 'Arash Karimi', nameFa: 'آرش کریمی',
    nationalId: '0012345678', email: 'a.karimi@soul.ir', phone: '+98 912 100 0001',
    avatar: 'AK', positionTitle: 'Chief Executive Officer', positionTitleFa: 'مدیرعامل',
    positionId: 'pos-ceo', department: 'Management', departmentFa: 'مدیریت',
    team: 'Executive', teamFa: 'اجرایی',
    startDate: '2020-01-01', contractType: 'Full-time', contractDuration: 'Indefinite',
    salary: 15000, probationSalary: 12000, probationDuration: '3 months',
    benefits: 'Health insurance, Annual bonus, Stock options',
    status: 'Active', onboardingComplete: true,
  },
  {
    id: 'emp-cto',
    name: 'Sina Ahmadi', nameFa: 'سینا احمدی',
    nationalId: '0023456789', email: 's.ahmadi@soul.ir', phone: '+98 912 100 0002',
    avatar: 'SA', positionTitle: 'Chief Technology Officer', positionTitleFa: 'مدیر فناوری',
    positionId: 'pos-cto', department: 'Engineering', departmentFa: 'مهندسی',
    team: 'Engineering', teamFa: 'مهندسی',
    startDate: '2020-03-15', contractType: 'Full-time', contractDuration: 'Indefinite',
    salary: 10000, probationSalary: 8000, probationDuration: '3 months',
    benefits: 'Health insurance, Annual bonus',
    status: 'Active', onboardingComplete: true,
  },
  {
    id: 'emp-fe-lead',
    name: 'Negar Hosseini', nameFa: 'نگار حسینی',
    nationalId: '0034567890', email: 'n.hosseini@soul.ir', phone: '+98 912 100 0003',
    avatar: 'NH', positionTitle: 'Frontend Lead', positionTitleFa: 'سرپرست فرانت‌اند',
    positionId: 'pos-fe-lead', department: 'Engineering', departmentFa: 'مهندسی',
    team: 'Frontend Team', teamFa: 'تیم فرانت‌اند',
    startDate: '2021-06-01', contractType: 'Full-time', contractDuration: '24 months',
    salary: 6500, probationSalary: 5500, probationDuration: '3 months',
    benefits: 'Health insurance',
    status: 'Active', onboardingComplete: true,
  },
  {
    id: 'emp-fe-1',
    name: 'Reza Moradi', nameFa: 'رضا مرادی',
    nationalId: '0045678901', email: 'r.moradi@soul.ir', phone: '+98 912 100 0004',
    avatar: 'RM', positionTitle: 'React Developer', positionTitleFa: 'توسعه‌دهنده React',
    positionId: 'pos-fe-1', department: 'Engineering', departmentFa: 'مهندسی',
    team: 'Frontend Team', teamFa: 'تیم فرانت‌اند',
    startDate: '2022-01-10', contractType: 'Full-time', contractDuration: '12 months',
    salary: 4500, probationSalary: 3800, probationDuration: '3 months',
    benefits: 'Health insurance',
    status: 'Active', onboardingComplete: true,
  },
  {
    id: 'emp-fe-2',
    name: 'Sara Nazari', nameFa: 'سارا نظری',
    nationalId: '0056789012', email: 's.nazari@soul.ir', phone: '+98 912 100 0005',
    avatar: 'SN', positionTitle: 'React Developer', positionTitleFa: 'توسعه‌دهنده React',
    positionId: 'pos-fe-2', department: 'Engineering', departmentFa: 'مهندسی',
    team: 'Frontend Team', teamFa: 'تیم فرانت‌اند',
    startDate: '2022-03-01', contractType: 'Full-time', contractDuration: '12 months',
    salary: 4500, probationSalary: 3800, probationDuration: '3 months',
    benefits: 'Health insurance',
    status: 'Active', onboardingComplete: true,
  },
  {
    id: 'emp-be-lead',
    name: 'Dariush Fard', nameFa: 'داریوش فرد',
    nationalId: '0067890123', email: 'd.fard@soul.ir', phone: '+98 912 100 0006',
    avatar: 'DF', positionTitle: 'Backend Lead', positionTitleFa: 'سرپرست بک‌اند',
    positionId: 'pos-be-lead', department: 'Engineering', departmentFa: 'مهندسی',
    team: 'Backend Team', teamFa: 'تیم بک‌اند',
    startDate: '2021-02-01', contractType: 'Full-time', contractDuration: '24 months',
    salary: 6500, probationSalary: 5500, probationDuration: '3 months',
    benefits: 'Health insurance',
    status: 'Active', onboardingComplete: true,
  },
  {
    id: 'emp-be-1',
    name: 'Maryam Jalili', nameFa: 'مریم جلیلی',
    nationalId: '0078901234', email: 'm.jalili@soul.ir', phone: '+98 912 100 0007',
    avatar: 'MJ', positionTitle: 'Node.js Developer', positionTitleFa: 'توسعه‌دهنده Node.js',
    positionId: 'pos-be-1', department: 'Engineering', departmentFa: 'مهندسی',
    team: 'Backend Team', teamFa: 'تیم بک‌اند',
    startDate: '2022-06-15', contractType: 'Full-time', contractDuration: '12 months',
    salary: 4200, probationSalary: 3600, probationDuration: '3 months',
    benefits: 'Health insurance',
    status: 'Active', onboardingComplete: true,
  },
  {
    id: 'emp-be-3',
    name: 'Ali Rezaei', nameFa: 'علی رضایی',
    nationalId: '0089012345', email: 'a.rezaei@soul.ir', phone: '+98 912 100 0008',
    avatar: 'AR', positionTitle: 'QA Engineer', positionTitleFa: 'مهندس QA',
    positionId: 'pos-be-3', department: 'Engineering', departmentFa: 'مهندسی',
    team: 'Backend Team', teamFa: 'تیم بک‌اند',
    startDate: '2023-01-05', contractType: 'Full-time', contractDuration: '12 months',
    salary: 3800, probationSalary: 3200, probationDuration: '3 months',
    benefits: 'Health insurance',
    status: 'Active', onboardingComplete: true,
  },
  {
    id: 'emp-content-lead',
    name: 'Leila Shirazi', nameFa: 'لیلا شیرازی',
    nationalId: '0090123456', email: 'l.shirazi@soul.ir', phone: '+98 912 100 0009',
    avatar: 'LS', positionTitle: 'Content Lead', positionTitleFa: 'سرپرست محتوا',
    positionId: 'pos-content-lead', department: 'Marketing', departmentFa: 'بازاریابی',
    team: 'Content Team', teamFa: 'تیم محتوا',
    startDate: '2021-09-01', contractType: 'Full-time', contractDuration: '24 months',
    salary: 5500, probationSalary: 4500, probationDuration: '3 months',
    benefits: 'Health insurance',
    status: 'Active', onboardingComplete: true,
  },
  {
    id: 'emp-writer-1',
    name: 'Parisa Tehrani', nameFa: 'پریسا تهرانی',
    nationalId: '0101234567', email: 'p.tehrani@soul.ir', phone: '+98 912 100 0010',
    avatar: 'PT', positionTitle: 'Content Writer', positionTitleFa: 'نویسنده محتوا',
    positionId: 'pos-writer-1', department: 'Marketing', departmentFa: 'بازاریابی',
    team: 'Content Team', teamFa: 'تیم محتوا',
    startDate: '2023-03-01', contractType: 'Full-time', contractDuration: '12 months',
    salary: 3200, probationSalary: 2700, probationDuration: '3 months',
    benefits: 'Health insurance',
    status: 'Active', onboardingComplete: true,
  },
  {
    id: 'emp-brand-lead',
    name: 'Kamran Sadeghi', nameFa: 'کامران صادقی',
    nationalId: '0112345678', email: 'k.sadeghi@soul.ir', phone: '+98 912 100 0011',
    avatar: 'KS', positionTitle: 'Brand Lead', positionTitleFa: 'سرپرست برند',
    positionId: 'pos-brand-lead', department: 'Marketing', departmentFa: 'بازاریابی',
    team: 'Brand Team', teamFa: 'تیم برند',
    startDate: '2021-11-01', contractType: 'Full-time', contractDuration: '24 months',
    salary: 5500, probationSalary: 4500, probationDuration: '3 months',
    benefits: 'Health insurance',
    status: 'Active', onboardingComplete: true,
  },
  {
    id: 'emp-social-1',
    name: 'Fatemeh Moosavi', nameFa: 'فاطمه موسوی',
    nationalId: '0123456789', email: 'f.moosavi@soul.ir', phone: '+98 912 100 0012',
    avatar: 'FM', positionTitle: 'Social Media Manager', positionTitleFa: 'مدیر شبکه‌های اجتماعی',
    positionId: 'pos-social-1', department: 'Marketing', departmentFa: 'بازاریابی',
    team: 'Brand Team', teamFa: 'تیم برند',
    startDate: '2022-08-01', contractType: 'Full-time', contractDuration: '12 months',
    salary: 3500, probationSalary: 3000, probationDuration: '3 months',
    benefits: 'Health insurance',
    status: 'Active', onboardingComplete: true,
  },
  {
    id: 'emp-cfo',
    name: 'Bahram Jafari', nameFa: 'بهرام جعفری',
    nationalId: '0134567890', email: 'b.jafari@soul.ir', phone: '+98 912 100 0013',
    avatar: 'BJ', positionTitle: 'Chief Financial Officer', positionTitleFa: 'مدیر مالی',
    positionId: 'pos-cfo', department: 'Finance', departmentFa: 'مالی',
    team: 'Finance', teamFa: 'مالی',
    startDate: '2020-06-01', contractType: 'Full-time', contractDuration: 'Indefinite',
    salary: 9000, probationSalary: 7500, probationDuration: '3 months',
    benefits: 'Health insurance, Annual bonus',
    status: 'Active', onboardingComplete: true,
  },
  {
    id: 'emp-acc-lead',
    name: 'Hamed Rostami', nameFa: 'حامد رستمی',
    nationalId: '0145678901', email: 'h.rostami@soul.ir', phone: '+98 912 100 0014',
    avatar: 'HR2', positionTitle: 'Accounting Lead', positionTitleFa: 'سرپرست حسابداری',
    positionId: 'pos-acc-lead', department: 'Finance', departmentFa: 'مالی',
    team: 'Accounting Team', teamFa: 'تیم حسابداری',
    startDate: '2021-04-01', contractType: 'Full-time', contractDuration: '24 months',
    salary: 5000, probationSalary: 4200, probationDuration: '3 months',
    benefits: 'Health insurance',
    status: 'Active', onboardingComplete: true,
  },
  {
    id: 'emp-acc-1',
    name: 'Zahra Mousavi', nameFa: 'زهرا موسوی',
    nationalId: '0156789012', email: 'z.mousavi@soul.ir', phone: '+98 912 100 0015',
    avatar: 'ZM', positionTitle: 'Senior Accountant', positionTitleFa: 'حسابدار ارشد',
    positionId: 'pos-acc-1', department: 'Finance', departmentFa: 'مالی',
    team: 'Accounting Team', teamFa: 'تیم حسابداری',
    startDate: '2022-09-01', contractType: 'Full-time', contractDuration: '12 months',
    salary: 4000, probationSalary: 3400, probationDuration: '3 months',
    benefits: 'Health insurance',
    status: 'Active', onboardingComplete: true,
  },
];

export const accessProvisioningTemplates: AccessProvisioningTemplate[] = [
  {
    id: 'apt-eng',
    departmentId: 'dept-eng',
    departmentName: 'Engineering',
    systems: [
      { id: 'sys-1', name: 'GitHub', description: 'Source code repository access' },
      { id: 'sys-2', name: 'Jira', description: 'Project management and issue tracking' },
      { id: 'sys-3', name: 'Slack', description: 'Team communication platform' },
      { id: 'sys-4', name: 'AWS Console', description: 'Cloud infrastructure access' },
      { id: 'sys-5', name: 'SMS.ir Panel', description: 'SMS notification panel' },
    ],
    equipment: [
      { id: 'eq-1', name: 'MacBook Pro', description: 'Company laptop — 16 inch, M3 Pro' },
      { id: 'eq-2', name: 'External Monitor', description: '27" 4K display' },
      { id: 'eq-3', name: 'Keyboard & Mouse', description: 'Apple Magic Keyboard + Mouse' },
    ],
  },
  {
    id: 'apt-marketing',
    departmentId: 'dept-marketing',
    departmentName: 'Marketing',
    systems: [
      { id: 'sys-6', name: 'Slack', description: 'Team communication platform' },
      { id: 'sys-7', name: 'Notion', description: 'Documentation and content planning' },
      { id: 'sys-8', name: 'Google Analytics', description: 'Web analytics access' },
      { id: 'sys-9', name: 'SMS.ir Panel', description: 'SMS notification panel' },
    ],
    equipment: [
      { id: 'eq-4', name: 'MacBook Air', description: 'Company laptop — 15 inch, M2' },
      { id: 'eq-5', name: 'Notebook & Stationery', description: 'Standard office supplies' },
    ],
  },
  {
    id: 'apt-finance',
    departmentId: 'dept-finance',
    departmentName: 'Finance',
    systems: [
      { id: 'sys-10', name: 'Slack', description: 'Team communication platform' },
      { id: 'sys-11', name: 'Accounting Software', description: 'Financial management system' },
      { id: 'sys-12', name: 'Google Drive', description: 'Document storage and collaboration' },
    ],
    equipment: [
      { id: 'eq-6', name: 'Dell Laptop', description: 'Company laptop — 14 inch' },
      { id: 'eq-7', name: 'External Hard Drive', description: '2TB backup drive' },
    ],
  },
];

// Generate onboarding records for the most recent 2 employees (for demo)
export const onboardingRecords: OnboardingRecord[] = [
  {
    id: 'ob-1',
    employeeId: 'emp-be-3',
    employeeName: 'Ali Rezaei',
    positionTitle: 'QA Engineer',
    department: 'Engineering',
    startDate: '2023-01-05',
    status: 'Completed',
    completedAt: '2023-01-07',
    checklist: [
      { id: 'c1', type: 'system', label: 'GitHub Access', description: 'Source code repository access', checked: true },
      { id: 'c2', type: 'system', label: 'Jira Access', description: 'Project management', checked: true },
      { id: 'c3', type: 'system', label: 'Slack Access', description: 'Team communication', checked: true },
      { id: 'c4', type: 'system', label: 'AWS Console', description: 'Cloud access', checked: true },
      { id: 'c5', type: 'equipment', label: 'MacBook Pro', description: 'Company laptop', checked: true, digitalSignature: 'Ali Rezaei', signedAt: '2023-01-06' },
      { id: 'c6', type: 'equipment', label: 'External Monitor', description: '27" 4K display', checked: true, digitalSignature: 'Ali Rezaei', signedAt: '2023-01-06' },
      { id: 'c7', type: 'document', label: 'HR Culture Document', description: 'Company culture handbook', checked: true },
    ],
  },
  {
    id: 'ob-2',
    employeeId: 'emp-writer-1',
    employeeName: 'Parisa Tehrani',
    positionTitle: 'Content Writer',
    department: 'Marketing',
    startDate: '2023-03-01',
    status: 'Completed',
    completedAt: '2023-03-03',
    checklist: [
      { id: 'c8', type: 'system', label: 'Slack Access', checked: true },
      { id: 'c9', type: 'system', label: 'Notion Access', checked: true },
      { id: 'c10', type: 'system', label: 'Google Analytics', checked: true },
      { id: 'c11', type: 'equipment', label: 'MacBook Air', description: 'Company laptop', checked: true, digitalSignature: 'Parisa Tehrani', signedAt: '2023-03-01' },
      { id: 'c12', type: 'document', label: 'HR Culture Document', checked: true },
    ],
  },
];

export const offboardingRequests: OffboardingRequest[] = [];

// ─── ESS — Onboarding Announcements ──────────────────────────────────────────

export interface OnboardingAnnouncement {
  id: string;
  title: string;
  titleFa: string;
  body: string;
  bodyFa: string;
  fileUrl?: string;
  fileName?: string;
  publishedAt: string;
  type: 'text' | 'file';
}

export const onboardingAnnouncements: OnboardingAnnouncement[] = [
  {
    id: 'ann-1',
    title: 'Welcome to SOUL',
    titleFa: 'خوش آمدید به SOUL',
    body: 'We are thrilled to welcome you to the SOUL family. This portal is your personal hub for all HR-related information. Please complete your profile and review the onboarding materials.',
    bodyFa: 'ما از ورود شما به خانواده SOUL بسیار خوشحالیم. این پورتال مرکز شخصی شما برای تمام اطلاعات منابع انسانی است. لطفاً پروفایل خود را تکمیل کرده و مواد آنبوردینگ را مرور کنید.',
    publishedAt: '2026-09-01',
    type: 'text',
  },
  {
    id: 'ann-2',
    title: 'Company Culture Handbook',
    titleFa: 'کتابچه فرهنگ سازمانی',
    body: 'Please read and acknowledge the SOUL Company Culture Handbook. This document outlines our values, principles, and expected behaviors.',
    bodyFa: 'لطفاً کتابچه فرهنگ سازمانی SOUL را مطالعه و تأیید کنید. این سند ارزش‌ها، اصول و رفتارهای مورد انتظار ما را بیان می‌کند.',
    publishedAt: '2026-09-01',
    type: 'file',
    fileName: 'SOUL_Culture_Handbook_2026.pdf',
  },
  {
    id: 'ann-3',
    title: 'IT Security Policy',
    titleFa: 'سیاست امنیت IT',
    body: 'All employees must review the IT Security Policy. This covers acceptable use of company systems, password policies, and data handling procedures.',
    bodyFa: 'تمام کارمندان باید سیاست امنیت IT را مرور کنند. این سند استفاده مجاز از سیستم‌های شرکت، سیاست‌های رمز عبور و رویه‌های مدیریت داده را پوشش می‌دهد.',
    publishedAt: '2026-09-02',
    type: 'file',
    fileName: 'IT_Security_Policy_v3.pdf',
  },
  {
    id: 'ann-4',
    title: 'Team Introduction Meeting',
    titleFa: 'جلسه معارفه تیم',
    body: 'Your team lead will schedule a one-on-one meeting in your first week. Please confirm your availability and check your calendar for the invitation.',
    bodyFa: 'سرپرست تیم شما در هفته اول یک جلسه یک به یک برنامه‌ریزی خواهد کرد. لطفاً در دسترس بودن خود را تأیید کنید و تقویم خود را برای دعوت‌نامه بررسی کنید.',
    publishedAt: '2026-09-03',
    type: 'text',
  },
];

// ─── ESS — Work Reports ───────────────────────────────────────────────────────

export interface WorkReport {
  id: string;
  employeeId: string;
  title: string;
  fileName: string;
  fileSize: string;
  uploadedAt: string;
  period: string;
}

export const workReports: WorkReport[] = [
  {
    id: 'wr-1', employeeId: 'emp-fe-1',
    title: 'August 2026 Monthly Report', fileName: 'monthly_report_aug_2026.pdf',
    fileSize: '1.2 MB', uploadedAt: '2026-09-01', period: 'August 2026',
  },
  {
    id: 'wr-2', employeeId: 'emp-fe-1',
    title: 'July 2026 Monthly Report', fileName: 'monthly_report_jul_2026.pdf',
    fileSize: '980 KB', uploadedAt: '2026-08-01', period: 'July 2026',
  },
];

// ─── ESS — Unique Onboarding Links (simulated) ────────────────────────────────

export interface OnboardingLink {
  token: string;
  employeeId: string;
  positionId: string;
  used: boolean;
  confirmedAt?: string;
}

export const onboardingLinks: OnboardingLink[] = [
  { token: 'soul-link-emp-fe-1', employeeId: 'emp-fe-1', positionId: 'pos-fe-1', used: true, confirmedAt: '2022-01-10' },
  { token: 'soul-link-emp-fe-2', employeeId: 'emp-fe-2', positionId: 'pos-fe-2', used: true, confirmedAt: '2022-03-01' },
];

// Payroll for current month (September 2026)
export const payrollPeriods: PayrollPeriod[] = [
  {
    id: 'pay-2026-09',
    month: 9,
    year: 2026,
    rows: employees.filter(e => e.status === 'Active').map(e => ({
      employeeId: e.id,
      employeeName: e.name,
      department: e.department,
      positionTitle: e.positionTitle,
      baseSalary: e.salary,
      bonus: 0,
      deductions: Math.round(e.salary * 0.09), // 9% social security
      finalAmount: Math.round(e.salary - e.salary * 0.09),
      paymentStatus: e.id === 'emp-acc-1' ? 'Pending' : 'Paid',
      notes: '',
    })),
  },
  {
    id: 'pay-2026-08',
    month: 8,
    year: 2026,
    rows: employees.filter(e => e.status === 'Active').map(e => ({
      employeeId: e.id,
      employeeName: e.name,
      department: e.department,
      positionTitle: e.positionTitle,
      baseSalary: e.salary,
      bonus: e.department === 'Engineering' ? 500 : 0,
      deductions: Math.round(e.salary * 0.09),
      finalAmount: Math.round(e.salary - e.salary * 0.09 + (e.department === 'Engineering' ? 500 : 0)),
      paymentStatus: 'Paid',
      notes: '',
    })),
  },
];
