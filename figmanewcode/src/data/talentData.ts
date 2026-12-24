export type HiringStage = 1 | 2 | 3 | 4 | 5;
export type RequestStatus = 'Active' | 'Approved' | 'Rejected' | 'Cancelled' | 'Completed';
export type RequestReason = 'New Position' | 'Replacement';
export type Priority = 'High' | 'Medium' | 'Low';
export type CandidateStatus = 'Selected' | 'Rejected' | 'In Review' | 'Offer Sent' | 'Hired';

export interface ActivityEntry {
  id: string;
  date: string;
  action: string;
  actionFa: string;
  actor: string;
}

export type AIAnalysisState = 'Pending' | 'Analyzing' | 'Complete' | 'Failed';

export interface Candidate {
  id: string;
  name: string;
  nameFa: string;
  email: string;
  phone: string;
  aiScore: number;
  skills: string[];
  status: CandidateStatus;
  resumeSummary: string;
  resumeSummaryFa: string;
  resumeUrl?: string;
  aiAnalysisState?: AIAnalysisState;
  appliedDate?: string;
  source?: string;
}

export interface Interview {
  id: string;
  stage: string;
  type: 'Phone' | 'Online' | 'In-person';
  interviewer: string;
  date: string;
  time: string;
  status: 'Scheduled' | 'Completed' | 'Cancelled';
  result?: 'Pass' | 'Fail' | 'Pending';
  score?: number;
  notes?: string;
}

export interface PositionSnapshot {
  salaryMin?: number;
  salaryMax?: number;
  experienceMin?: number;
  ageMin?: number;
  ageMax?: number;
  educationDegree?: string;
  fieldOfStudy?: string;
  fieldOfStudyFa?: string;
  keySkills?: string[];
}

export interface JobDescFields {
  gender?: 'Male' | 'Female' | 'Any';
  workDays?: string[];
  workStart?: string;
  workEnd?: string;
  militaryService?: string;
  workCity?: string;
  workDistrict?: string;
  employmentType?: string;
  descriptionText?: string;
}

export interface HiringRequest {
  id: string;
  positionTitle: string;
  positionTitleFa: string;
  positionId?: string;
  department: string;
  departmentFa: string;
  team: string;
  teamFa: string;
  reason: RequestReason;
  salaryRange: string;
  priority: Priority;
  stage: HiringStage;
  status: RequestStatus;
  requestedBy: string;
  requestedByFa: string;
  requestDate: string;
  // Hiring Owner — HR team member responsible for executing this request
  hiringOwnerId?: string;
  hiringOwnerName?: string;
  hiringOwnerNameFa?: string;
  hiringOwnerTitle?: string;
  approvalStatus?: 'Pending' | 'Approved' | 'Rejected';
  approvers: { name: string; nameFa: string; role: string; roleFa: string; status: 'Approved' | 'Pending' | 'Rejected' }[];
  candidates: Candidate[];
  interviews: Interview[];
  activity: ActivityEntry[];
  positionSnapshot?: PositionSnapshot;
  jobDesc?: JobDescFields;
  jdApproved?: boolean;
  jobDescription?: string;
  publishedChannels?: string[];
}

export const hiringRequests: HiringRequest[] = [
  {
    id: 'HR-024',
    positionTitle: 'UI/UX Designer',
    positionTitleFa: 'طراح UI/UX',
    department: 'Engineering',
    departmentFa: 'مهندسی',
    team: 'Frontend Team',
    teamFa: 'تیم فرانت‌اند',
    reason: 'New Position',
    salaryRange: '$3,500 – $5,000',
    priority: 'High',
    stage: 1,
    status: 'Active',
    requestedBy: 'Sina Ahmadi',
    requestedByFa: 'سینا احمدی',
    requestDate: '2026-08-15',
    hiringOwnerId: 'u-hr',
    hiringOwnerName: 'Sara Nazari',
    hiringOwnerNameFa: 'سارا نظری',
    hiringOwnerTitle: 'HR Director',
    approvalStatus: 'Pending',
    approvers: [
      { name: 'Arash Karimi', nameFa: 'آرش کریمی', role: 'CEO', roleFa: 'مدیرعامل', status: 'Approved' },
      { name: 'Bahram Jafari', nameFa: 'بهرام جعفری', role: 'CFO', roleFa: 'مدیر مالی', status: 'Pending' },
    ],
    candidates: [],
    interviews: [],
    activity: [
      { id: 'a1', date: '2026-08-15', action: 'Request created from Organization Workspace', actionFa: 'درخواست از فضای کاری سازمان ایجاد شد', actor: 'Sina Ahmadi' },
      { id: 'a2', date: '2026-08-16', action: 'CEO approved the request', actionFa: 'مدیرعامل درخواست را تایید کرد', actor: 'Arash Karimi' },
    ],
    positionId: 'pos-ui-1',
    positionSnapshot: { salaryMin: 3500, salaryMax: 5000, experienceMin: 2, ageMin: 22, ageMax: 35, educationDegree: 'Bachelor', fieldOfStudy: 'Design / HCI', fieldOfStudyFa: 'طراحی / HCI', keySkills: ['Figma', 'User Research', 'Prototyping', 'Design Systems'] },
  },
  {
    id: 'HR-022',
    positionTitle: 'DevOps Engineer',
    positionTitleFa: 'مهندس DevOps',
    positionId: 'pos-be-2',
    department: 'Engineering',
    departmentFa: 'مهندسی',
    team: 'Backend Team',
    teamFa: 'تیم بک‌اند',
    reason: 'New Position',
    salaryRange: '$4,000 – $6,000',
    priority: 'Medium',
    stage: 2,
    status: 'Active',
    requestedBy: 'Dariush Fard',
    requestedByFa: 'داریوش فرد',
    requestDate: '2026-09-01',
    hiringOwnerId: 'u-hr',
    hiringOwnerName: 'Sara Nazari',
    hiringOwnerNameFa: 'سارا نظری',
    hiringOwnerTitle: 'HR Director',
    approvalStatus: 'Approved',
    approvers: [
      { name: 'Arash Karimi', nameFa: 'آرش کریمی', role: 'CEO', roleFa: 'مدیرعامل', status: 'Approved' },
    ],
    candidates: [],
    interviews: [],
    activity: [
      { id: 'b1', date: '2026-09-01', action: 'Request created', actionFa: 'درخواست ایجاد شد', actor: 'Dariush Fard' },
      { id: 'b2', date: '2026-09-02', action: 'All approvals complete — moving to Stage 02: JD Completion', actionFa: 'تمام تأییدیه‌ها کامل شد — انتقال به مرحله ۲', actor: 'Arash Karimi' },
    ],
    positionSnapshot: { salaryMin: 4000, salaryMax: 6000, experienceMin: 3, ageMin: 24, ageMax: 40, educationDegree: 'Bachelor', fieldOfStudy: 'Computer Science', fieldOfStudyFa: 'علوم کامپیوتر', keySkills: ['Docker', 'Kubernetes', 'CI/CD', 'AWS'] },
  },
  {
    id: 'HR-021',
    positionTitle: 'Marketing Director',
    positionTitleFa: 'مدیر بازاریابی',
    department: 'Marketing',
    departmentFa: 'بازاریابی',
    team: 'Marketing',
    teamFa: 'بازاریابی',
    reason: 'New Position',
    salaryRange: '$6,000 – $8,500',
    priority: 'High',
    stage: 3,
    status: 'Active',
    requestedBy: 'Arash Karimi',
    requestedByFa: 'آرش کریمی',
    requestDate: '2026-07-20',
    approvalStatus: 'Approved',
    approvers: [
      { name: 'Arash Karimi', nameFa: 'آرش کریمی', role: 'CEO', roleFa: 'مدیرعامل', status: 'Approved' },
      { name: 'Bahram Jafari', nameFa: 'بهرام جعفری', role: 'CFO', roleFa: 'مدیر مالی', status: 'Approved' },
    ],
    candidates: [
      {
        id: 'cand-1',
        name: 'Mina Rahmani',
        nameFa: 'مینا رحمانی',
        email: 'mina.r@email.com',
        phone: '+98 912 345 6789',
        aiScore: 92,
        skills: ['Brand Strategy', 'Digital Marketing', 'Team Leadership', 'Analytics'],
        status: 'Selected',
        resumeSummary: '8 years of B2B marketing experience with demonstrated growth in SaaS companies.',
        resumeSummaryFa: '۸ سال تجربه در بازاریابی B2B با سابقه رشد اثبات‌شده در شرکت‌های SaaS.',
        resumeUrl: 'mina-rahmani-resume.pdf',
        aiAnalysisState: 'Complete',
        appliedDate: '2026-07-28',
        source: 'Jobinja',
      },
      {
        id: 'cand-2',
        name: 'Pouya Taheri',
        nameFa: 'پویا طاهری',
        email: 'p.taheri@email.com',
        phone: '+98 911 222 3344',
        aiScore: 78,
        skills: ['Content Marketing', 'SEO', 'Social Media', 'PR'],
        status: 'In Review',
        resumeSummary: '5 years in content-focused marketing roles with strong SEO background.',
        resumeSummaryFa: '۵ سال در نقش‌های بازاریابی محتوا با تخصص قوی در سئو.',
        resumeUrl: 'pouya-taheri-resume.pdf',
        aiAnalysisState: 'Analyzing',
        appliedDate: '2026-07-30',
        source: 'Iran Talent',
      },
      {
        id: 'cand-3',
        name: 'Shirin Ebadi',
        nameFa: 'شیرین عبادی',
        email: 'shirin.e@email.com',
        phone: '+98 910 555 6677',
        aiScore: 65,
        skills: ['Advertising', 'Market Research', 'Campaign Management'],
        status: 'Rejected',
        resumeSummary: '3 years in traditional advertising, limited digital experience.',
        resumeSummaryFa: '۳ سال در تبلیغات سنتی، تجربه دیجیتال محدود.',
        resumeUrl: 'shirin-ebadi-resume.pdf',
        aiAnalysisState: 'Failed',
        appliedDate: '2026-07-31',
        source: 'Internal',
      },
      {
        id: 'cand-6',
        name: 'Reza Moradi',
        nameFa: 'رضا مرادی',
        email: 'reza.m@email.com',
        phone: '+98 915 444 7788',
        aiScore: 0,
        skills: ['Digital Marketing', 'Growth Hacking'],
        status: 'In Review',
        resumeSummary: '',
        resumeSummaryFa: '',
        resumeUrl: undefined,
        aiAnalysisState: undefined,
        appliedDate: '2026-08-02',
        source: 'LinkedIn',
      },
    ],
    interviews: [
      {
        id: 'int-1',
        stage: 'Initial Screening',
        type: 'Phone',
        interviewer: 'Arash Karimi',
        date: '2026-08-05',
        time: '10:00',
        status: 'Completed',
        result: 'Pass',
        score: 8,
        notes: 'Strong communication skills, relevant experience.',
      },
    ],
    activity: [
      { id: 'a1', date: '2026-07-20', action: 'Request created', actionFa: 'درخواست ایجاد شد', actor: 'Arash Karimi' },
      { id: 'a2', date: '2026-07-21', action: 'CEO approved', actionFa: 'مدیرعامل تایید کرد', actor: 'Arash Karimi' },
      { id: 'a3', date: '2026-07-22', action: 'CFO approved', actionFa: 'مدیر مالی تایید کرد', actor: 'Bahram Jafari' },
      { id: 'a4', date: '2026-07-25', action: 'Job Description completed and published on Jobinja, Iran Talent', actionFa: 'شرح شغل تکمیل و در Jobinja و Iran Talent منتشر شد', actor: 'HR System' },
      { id: 'a5', date: '2026-08-01', action: '23 resumes received, AI screening completed', actionFa: '۲۳ رزومه دریافت شد، غربالگری هوش مصنوعی انجام شد', actor: 'AI System' },
    ],
    jobDescription: 'We are looking for an experienced Marketing Director to lead our marketing department and drive growth strategies across all channels.',
    publishedChannels: ['Jobinja', 'Iran Talent', 'Internal'],
  },
  {
    id: 'HR-019',
    positionTitle: 'Graphic Designer',
    positionTitleFa: 'طراح گرافیک',
    department: 'Marketing',
    departmentFa: 'بازاریابی',
    team: 'Brand Team',
    teamFa: 'تیم برند',
    reason: 'New Position',
    salaryRange: '$2,000 – $3,200',
    priority: 'Medium',
    stage: 4,
    status: 'Active',
    requestedBy: 'Kamran Sadeghi',
    requestedByFa: 'کامران صادقی',
    requestDate: '2026-06-10',
    approvalStatus: 'Approved',
    approvers: [
      { name: 'Arash Karimi', nameFa: 'آرش کریمی', role: 'CEO', roleFa: 'مدیرعامل', status: 'Approved' },
      { name: 'Bahram Jafari', nameFa: 'بهرام جعفری', role: 'CFO', roleFa: 'مدیر مالی', status: 'Approved' },
    ],
    candidates: [
      {
        id: 'cand-4',
        name: 'Rana Ghorbani',
        nameFa: 'رانا قربانی',
        email: 'rana.g@email.com',
        phone: '+98 912 888 9900',
        aiScore: 88,
        skills: ['Figma', 'Adobe Illustrator', 'Branding', 'Typography'],
        status: 'Selected',
        resumeSummary: '4 years of brand design experience with a strong portfolio in tech companies.',
        resumeSummaryFa: '۴ سال تجربه در طراحی برند با پورتفولیوی قوی در شرکت‌های فناوری.',
      },
    ],
    interviews: [
      {
        id: 'int-2',
        stage: 'Portfolio Review',
        type: 'Online',
        interviewer: 'Kamran Sadeghi',
        date: '2026-08-20',
        time: '14:00',
        status: 'Completed',
        result: 'Pass',
        score: 9,
        notes: 'Excellent portfolio, strong branding skills.',
      },
      {
        id: 'int-3',
        stage: 'Final Interview',
        type: 'In-person',
        interviewer: 'Arash Karimi',
        date: '2026-09-05',
        time: '11:00',
        status: 'Scheduled',
        result: 'Pending',
      },
    ],
    activity: [
      { id: 'a1', date: '2026-06-10', action: 'Request created', actionFa: 'درخواست ایجاد شد', actor: 'Kamran Sadeghi' },
      { id: 'a2', date: '2026-06-12', action: 'All approvals completed', actionFa: 'همه تاییدیه‌ها دریافت شد', actor: 'HR System' },
      { id: 'a3', date: '2026-06-15', action: 'JD published', actionFa: 'شرح شغل منتشر شد', actor: 'HR System' },
      { id: 'a4', date: '2026-07-01', action: 'Resume screening completed — 1 candidate selected', actionFa: 'غربالگری رزومه تکمیل شد — ۱ کاندیدا انتخاب شد', actor: 'AI System' },
      { id: 'a5', date: '2026-08-20', action: 'Portfolio review interview completed — Pass', actionFa: 'مصاحبه بررسی پورتفولیو انجام شد — قبول', actor: 'Kamran Sadeghi' },
    ],
    jobDescription: 'Seeking a creative Graphic Designer to join our Brand Team.',
    publishedChannels: ['Jobinja', 'Internal'],
  },
  {
    id: 'HR-017',
    positionTitle: 'DevOps Engineer',
    positionTitleFa: 'مهندس DevOps',
    department: 'Engineering',
    departmentFa: 'مهندسی',
    team: 'Backend Team',
    teamFa: 'تیم بک‌اند',
    reason: 'New Position',
    salaryRange: '$4,000 – $6,000',
    priority: 'High',
    stage: 5,
    status: 'Active',
    requestedBy: 'Dariush Fard',
    requestedByFa: 'داریوش فرد',
    requestDate: '2026-05-01',
    approvalStatus: 'Approved',
    approvers: [
      { name: 'Arash Karimi', nameFa: 'آرش کریمی', role: 'CEO', roleFa: 'مدیرعامل', status: 'Approved' },
      { name: 'Bahram Jafari', nameFa: 'بهرام جعفری', role: 'CFO', roleFa: 'مدیر مالی', status: 'Approved' },
    ],
    candidates: [
      {
        id: 'cand-5',
        name: 'Mehdi Zamani',
        nameFa: 'مهدی زمانی',
        email: 'mehdi.z@email.com',
        phone: '+98 913 111 2233',
        aiScore: 95,
        skills: ['Kubernetes', 'AWS', 'Terraform', 'CI/CD', 'Docker'],
        status: 'Offer Sent',
        resumeSummary: '6 years in DevOps with extensive cloud infrastructure experience at scale.',
        resumeSummaryFa: '۶ سال در DevOps با تجربه گسترده در زیرساخت ابری در مقیاس بزرگ.',
      },
    ],
    interviews: [
      { id: 'int-4', stage: 'Technical Screen', type: 'Online', interviewer: 'Dariush Fard', date: '2026-08-01', time: '10:00', status: 'Completed', result: 'Pass', score: 9 },
      { id: 'int-5', stage: 'System Design', type: 'Online', interviewer: 'Sina Ahmadi', date: '2026-08-10', time: '15:00', status: 'Completed', result: 'Pass', score: 10 },
      { id: 'int-6', stage: 'Cultural Fit', type: 'In-person', interviewer: 'Arash Karimi', date: '2026-08-18', time: '11:00', status: 'Completed', result: 'Pass', score: 9 },
    ],
    activity: [
      { id: 'a1', date: '2026-05-01', action: 'Request created', actionFa: 'درخواست ایجاد شد', actor: 'Dariush Fard' },
      { id: 'a2', date: '2026-05-03', action: 'All approvals completed', actionFa: 'همه تاییدیه‌ها دریافت شد', actor: 'HR System' },
      { id: 'a3', date: '2026-05-10', action: 'JD published on all channels', actionFa: 'شرح شغل در همه کانال‌ها منتشر شد', actor: 'HR System' },
      { id: 'a4', date: '2026-07-15', action: 'Candidate selected after resume screening', actionFa: 'کاندیدا پس از غربالگری انتخاب شد', actor: 'Sina Ahmadi' },
      { id: 'a5', date: '2026-08-18', action: 'All interviews completed — candidate approved', actionFa: 'همه مصاحبه‌ها تکمیل شد — کاندیدا تایید شد', actor: 'Arash Karimi' },
      { id: 'a6', date: '2026-09-01', action: 'Offer letter sent to Mehdi Zamani', actionFa: 'نامه پیشنهاد به مهدی زمانی ارسال شد', actor: 'HR System' },
    ],
    jobDescription: 'We need an experienced DevOps Engineer to lead our infrastructure automation and cloud operations.',
    publishedChannels: ['Jobinja', 'JobVision', 'Iran Talent', 'Internal'],
  },
];
