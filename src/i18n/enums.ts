import type { Locale } from "./locale";

/**
 * Internal enum values stay language-neutral (FULL_TIME, HIGH, …) and are the
 * only thing ever written to the database or compared in code. This module is
 * the single place that turns them into human labels, so a raw value never
 * reaches the screen and the two languages are never shown side by side.
 */

type Pair = { fa: string; en: string };

const EMPLOYMENT_TYPE: Record<string, Pair> = {
  FULL_TIME: { fa: "تمام‌وقت", en: "Full Time" },
  PART_TIME: { fa: "پاره‌وقت", en: "Part Time" },
  CONTRACT: { fa: "قراردادی", en: "Contract" },
  INTERNSHIP: { fa: "کارآموزی", en: "Internship" },
};

const PRIORITY: Record<string, Pair> = {
  HIGH: { fa: "زیاد", en: "High" },
  MEDIUM: { fa: "متوسط", en: "Medium" },
  LOW: { fa: "کم", en: "Low" },
};

const POSITION_STATUS: Record<string, Pair> = {
  FILLED: { fa: "پر", en: "Filled" },
  HIRING: { fa: "در حال جذب", en: "Hiring" },
  VACANT: { fa: "خالی", en: "Vacant" },
};

/**
 * Employee lifecycle per the Position Operations epic: Active holds a
 * position, Inactive holds none and may be assigned to one, Pending means the
 * profile exists but the person has not completed their own details yet.
 */
const EMPLOYEE_STATUS: Record<string, Pair> = {
  ACTIVE: { fa: "فعال", en: "Active" },
  INACTIVE: { fa: "بدون جایگاه", en: "Inactive" },
  PENDING: { fa: "در انتظار تکمیل", en: "Pending" },
};

const REQUEST_STATUS: Record<string, Pair> = {
  DRAFT: { fa: "پیش‌نویس", en: "Draft" },
  PENDING: { fa: "در انتظار تأیید", en: "Pending" },
  APPROVED: { fa: "فعال", en: "Active" },
  REJECTED: { fa: "رد شده", en: "Rejected" },
  CANCELLED: { fa: "لغو شده", en: "Cancelled" },
  LOCKED: { fa: "قفل شده", en: "Locked" },
  CLOSED: { fa: "بسته شده", en: "Closed" },
};

const HIRING_REASON: Record<string, Pair> = {
  NEW_POSITION: { fa: "جایگاه جدید", en: "New Position" },
  REPLACEMENT: { fa: "جایگزینی", en: "Replacement" },
};

const WORK_LEVEL: Record<string, Pair> = {
  Junior: { fa: "جونیور", en: "Junior" },
  Mid: { fa: "میان‌رده", en: "Mid" },
  Senior: { fa: "ارشد", en: "Senior" },
  Lead: { fa: "سرپرست", en: "Lead" },
  Director: { fa: "مدیر", en: "Director" },
  "C-Level": { fa: "سطح اجرایی", en: "C-Level" },
};

const GENDER: Record<string, Pair> = {
  ANY: { fa: "فرقی ندارد", en: "Any" },
  MALE: { fa: "آقا", en: "Male" },
  FEMALE: { fa: "خانم", en: "Female" },
};

const INTERVIEW_TYPE: Record<string, Pair> = {
  PHONE: { fa: "تلفنی", en: "Phone" },
  ONLINE: { fa: "آنلاین", en: "Online" },
  IN_PERSON: { fa: "حضوری", en: "In-person" },
};

const INTERVIEW_RESULT: Record<string, Pair> = {
  PASS: { fa: "قبول", en: "Pass" },
  FAIL: { fa: "رد", en: "Fail" },
  PENDING: { fa: "در انتظار", en: "Pending" },
};

const PAYMENT_STATUS: Record<string, Pair> = {
  PAID: { fa: "پرداخت‌شده", en: "Paid" },
  PENDING: { fa: "پرداخت‌نشده", en: "Pending" },
  DEFERRED: { fa: "معوق", en: "Deferred" },
};

const CANDIDATE_STATUS: Record<string, Pair> = {
  NEW: { fa: "جدید", en: "New" },
  RANKED: { fa: "رتبه‌بندی‌شده", en: "Ranked" },
  SELECTED: { fa: "منتخب", en: "Selected" },
  IN_INTERVIEW: { fa: "در مصاحبه", en: "In interview" },
  FINAL: { fa: "نفر نهایی", en: "Final" },
  REJECTED: { fa: "رد شده", en: "Rejected" },
  HIRED: { fa: "استخدام‌شده", en: "Hired" },
};

const OFFBOARDING_SOURCE: Record<string, Pair> = {
  RESIGNATION: { fa: "استعفا", en: "Resignation" },
  HR_DIRECT: { fa: "اخراج / تعدیل", en: "Termination / Layoff" },
};

const CONNECTOR_STATUS: Record<string, Pair> = {
  CONNECTED: { fa: "متصل", en: "Connected" },
  PENDING: { fa: "در انتظار تأیید", en: "Pending" },
  DISCONNECTED: { fa: "قطع", en: "Disconnected" },
};

const CONNECTOR_METHOD: Record<string, Pair> = {
  NUMBER_ID: { fa: "شناسه عددی", en: "Number ID" },
  QR_CODE: { fa: "کد QR", en: "QR Code" },
};

const CONNECTOR_CATEGORY: Record<string, Pair> = {
  JOB_BOARD: { fa: "کانال انتشار آگهی", en: "Job Board" },
  ONBOARDING: { fa: "سیستم آنبوردینگ", en: "Onboarding System" },
};

const MESSAGE_CHANNEL: Record<string, Pair> = {
  SMS: { fa: "پیامک", en: "SMS" },
  EMAIL: { fa: "ایمیل", en: "Email" },
  IN_APP: { fa: "درون‌برنامه", en: "In-app" },
};

const DOC_KIND: Record<string, Pair> = {
  FILE: { fa: "فایل", en: "File" },
  TEXT: { fa: "متن", en: "Text" },
};

const JD_STATUS: Record<string, Pair> = {
  DRAFT: { fa: "پیش‌نویس", en: "Draft" },
  READY: { fa: "آماده انتشار", en: "Ready to publish" },
  PUBLISHED: { fa: "منتشرشده", en: "Published" },
  PAUSED: { fa: "متوقف", en: "Paused" },
  CLOSED: { fa: "بسته", en: "Closed" },
};

const DEGREE: Record<string, Pair> = {
  DIPLOMA: { fa: "دیپلم", en: "Diploma" },
  ASSOCIATE: { fa: "کاردانی", en: "Associate" },
  BACHELOR: { fa: "کارشناسی", en: "Bachelor" },
  MASTER: { fa: "کارشناسی ارشد", en: "Master" },
  PHD: { fa: "دکتری", en: "PhD" },
};

const MILITARY: Record<string, Pair> = {
  NOT_REQUIRED: { fa: "مهم نیست", en: "Not required" },
  COMPLETED: { fa: "پایان خدمت", en: "Completed" },
  EXEMPT: { fa: "معافیت", en: "Exempt" },
};

const TASK_STATUS: Record<string, Pair> = {
  OPEN: { fa: "در انتظار اقدام", en: "Open" },
  COMPLETED: { fa: "انجام‌شده", en: "Completed" },
};

const AUDIENCE: Record<string, Pair> = {
  ALL: { fa: "کل سازمان", en: "Entire Organization" },
  DEPARTMENT: { fa: "دپارتمان‌های انتخابی", en: "Selected Departments" },
};

export const ENUMS = {
  employmentType: EMPLOYMENT_TYPE,
  priority: PRIORITY,
  positionStatus: POSITION_STATUS,
  employeeStatus: EMPLOYEE_STATUS,
  requestStatus: REQUEST_STATUS,
  hiringReason: HIRING_REASON,
  workLevel: WORK_LEVEL,
  gender: GENDER,
  interviewType: INTERVIEW_TYPE,
  interviewResult: INTERVIEW_RESULT,
  paymentStatus: PAYMENT_STATUS,
  candidateStatus: CANDIDATE_STATUS,
  offboardingSource: OFFBOARDING_SOURCE,
  connectorStatus: CONNECTOR_STATUS,
  connectorMethod: CONNECTOR_METHOD,
  connectorCategory: CONNECTOR_CATEGORY,
  messageChannel: MESSAGE_CHANNEL,
  docKind: DOC_KIND,
  jdStatus: JD_STATUS,
  degree: DEGREE,
  military: MILITARY,
  taskStatus: TASK_STATUS,
  audience: AUDIENCE,
} as const;

export type EnumName = keyof typeof ENUMS;

/** Localized label for one value; falls back to the raw value only if unknown. */
export function enumLabel(name: EnumName, value: string | null | undefined, locale: Locale): string {
  if (!value) return "—";
  const pair = ENUMS[name][value];
  if (!pair) return value;
  return locale === "fa" ? pair.fa : pair.en;
}

/** All values of an enum as select options, already localized. */
export function enumOptions(name: EnumName, locale: Locale): { value: string; label: string }[] {
  return Object.keys(ENUMS[name]).map((value) => ({ value, label: enumLabel(name, value, locale) }));
}
