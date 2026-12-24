export type TKey =
  | 'soul'
  | 'organization'
  | 'talentAcquisition'
  | 'orgChart'
  | 'departments'
  | 'positions'
  | 'employees'
  | 'hiringRequests'
  | 'search'
  | 'addDepartment'
  | 'addTeam'
  | 'addPosition'
  | 'startHiring'
  | 'replacement'
  | 'terminate'
  | 'filled'
  | 'hiring'
  | 'vacant'
  | 'approved'
  | 'pending'
  | 'rejected'
  | 'draft'
  | 'active'
  | 'cancelled'
  | 'completed'
  | 'stage1'
  | 'stage2'
  | 'stage3'
  | 'stage4'
  | 'stage5'
  | 'requestApproval'
  | 'jdCompletion'
  | 'resumeSelection'
  | 'interviewEval'
  | 'offerContract'
  | 'jobPosition'
  | 'salaryRange'
  | 'reason'
  | 'priority'
  | 'high'
  | 'medium'
  | 'low'
  | 'newPosition'
  | 'replacement_reason'
  | 'approve'
  | 'reject'
  | 'cancel'
  | 'edit'
  | 'delete'
  | 'view'
  | 'notifications'
  | 'settings'
  | 'profile'
  | 'language'
  | 'english'
  | 'persian'
  | 'theme'
  | 'dark'
  | 'light'
  | 'aiScore'
  | 'candidate'
  | 'candidates'
  | 'interview'
  | 'offer'
  | 'department'
  | 'team'
  | 'manager'
  | 'jobDescription'
  | 'noItemsFound'
  | 'requestedBy'
  | 'requestDate'
  | 'activityLog'
  | 'details'
  | 'close'
  | 'totalPositions'
  | 'filledPositions'
  | 'hiringPositions'
  | 'vacantPositions'
  | 'allDepartments'
  | 'openRequests'
  | 'addHiringRequest';

type Translations = Record<TKey, string>;

export const translations: Record<'en' | 'fa', Translations> = {
  en: {
    soul: 'SOUL',
    organization: 'Organization',
    talentAcquisition: 'Talent Acquisition',
    orgChart: 'Org Chart',
    departments: 'Departments',
    positions: 'Positions',
    employees: 'Employees',
    hiringRequests: 'Hiring Requests',
    search: 'Search...',
    addDepartment: 'Add Department',
    addTeam: 'Add Team',
    addPosition: 'Add Position',
    startHiring: 'Start Hiring',
    replacement: 'Replacement',
    terminate: 'Terminate',
    filled: 'Filled',
    hiring: 'Hiring',
    vacant: 'Vacant',
    approved: 'Approved',
    pending: 'Pending',
    rejected: 'Rejected',
    draft: 'Draft',
    active: 'Active',
    cancelled: 'Cancelled',
    completed: 'Completed',
    stage1: 'Stage 01',
    stage2: 'Stage 02',
    stage3: 'Stage 03',
    stage4: 'Stage 04',
    stage5: 'Stage 05',
    requestApproval: 'Request & Approval',
    jdCompletion: 'JD Completion',
    resumeSelection: 'Resume Selection',
    interviewEval: 'Interview & Evaluation',
    offerContract: 'Offer & Contract',
    jobPosition: 'Job Position',
    salaryRange: 'Salary Range',
    reason: 'Reason',
    priority: 'Priority',
    high: 'High',
    medium: 'Medium',
    low: 'Low',
    newPosition: 'New Position',
    replacement_reason: 'Replacement',
    approve: 'Approve',
    reject: 'Reject',
    cancel: 'Cancel',
    edit: 'Edit',
    delete: 'Delete',
    view: 'View',
    notifications: 'Notifications',
    settings: 'Settings',
    profile: 'Profile',
    language: 'Language',
    english: 'English',
    persian: 'فارسی',
    theme: 'Theme',
    dark: 'Dark',
    light: 'Light',
    aiScore: 'AI Score',
    candidate: 'Candidate',
    candidates: 'Candidates',
    interview: 'Interview',
    offer: 'Offer',
    department: 'Department',
    team: 'Team',
    manager: 'Manager',
    jobDescription: 'Job Description',
    noItemsFound: 'No items found',
    requestedBy: 'Requested By',
    requestDate: 'Request Date',
    activityLog: 'Activity Log',
    details: 'Details',
    close: 'Close',
    totalPositions: 'Total Positions',
    filledPositions: 'Filled',
    hiringPositions: 'Hiring',
    vacantPositions: 'Vacant',
    allDepartments: 'All Departments',
    openRequests: 'Open Requests',
    addHiringRequest: 'Add Hiring Request',
  },
  fa: {
    soul: 'soul',
    organization: 'سازمان',
    talentAcquisition: 'جذب نیرو',
    orgChart: 'نمودار سازمانی',
    departments: 'دپارتمان‌ها',
    positions: 'جایگاه‌ها',
    employees: 'کارمندان',
    hiringRequests: 'درخواست‌های جذب',
    search: 'جستجو...',
    addDepartment: 'افزودن دپارتمان',
    addTeam: 'افزودن تیم',
    addPosition: 'افزودن جایگاه',
    startHiring: 'شروع جذب',
    replacement: 'جایگزینی',
    terminate: 'اخراج',
    filled: 'پر',
    hiring: 'در حال جذب',
    vacant: 'خالی',
    approved: 'تایید شده',
    pending: 'در انتظار',
    rejected: 'رد شده',
    draft: 'پیش‌نویس',
    active: 'فعال',
    cancelled: 'لغو شده',
    completed: 'تکمیل شده',
    stage1: 'مرحله ۰۱',
    stage2: 'مرحله ۰۲',
    stage3: 'مرحله ۰۳',
    stage4: 'مرحله ۰۴',
    stage5: 'مرحله ۰۵',
    requestApproval: 'درخواست و تایید',
    jdCompletion: 'تکمیل شرح شغل',
    resumeSelection: 'انتخاب رزومه',
    interviewEval: 'مصاحبه و ارزیابی',
    offerContract: 'پیشنهاد و قرارداد',
    jobPosition: 'عنوان شغلی',
    salaryRange: 'بازه حقوق',
    reason: 'دلیل',
    priority: 'اولویت',
    high: 'بالا',
    medium: 'متوسط',
    low: 'پایین',
    newPosition: 'جایگاه جدید',
    replacement_reason: 'جایگزینی',
    approve: 'تایید',
    reject: 'رد',
    cancel: 'لغو',
    edit: 'ویرایش',
    delete: 'حذف',
    view: 'مشاهده',
    notifications: 'اعلان‌ها',
    settings: 'تنظیمات',
    profile: 'پروفایل',
    language: 'زبان',
    english: 'English',
    persian: 'فارسی',
    theme: 'پوسته',
    dark: 'تاریک',
    light: 'روشن',
    aiScore: 'امتیاز هوش مصنوعی',
    candidate: 'کاندیدا',
    candidates: 'کاندیداها',
    interview: 'مصاحبه',
    offer: 'پیشنهاد',
    department: 'دپارتمان',
    team: 'تیم',
    manager: 'مدیر',
    jobDescription: 'شرح شغل',
    noItemsFound: 'موردی یافت نشد',
    requestedBy: 'درخواست دهنده',
    requestDate: 'تاریخ درخواست',
    activityLog: 'تاریخچه فعالیت',
    details: 'جزئیات',
    close: 'بستن',
    totalPositions: 'کل جایگاه‌ها',
    filledPositions: 'پر',
    hiringPositions: 'در حال جذب',
    vacantPositions: 'خالی',
    allDepartments: 'همه دپارتمان‌ها',
    openRequests: 'درخواست‌های باز',
    addHiringRequest: 'افزودن درخواست جذب',
  },
};

export function useT(lang: 'en' | 'fa') {
  return (key: TKey): string => translations[lang][key];
}
