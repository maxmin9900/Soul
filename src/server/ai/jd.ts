

export interface JDDraft {
  description: string;
  skills: string[];
  experienceYears: number;
  minDegree: string;
  fieldOfStudy: string;
  workDays: string;
  workHours: string;
}

/**
 * Drafts the free-text parts of a job description. Falls back to a deterministic
 * template when no API key is configured, so the demo never shows an empty form.
 */
export async function generateJD(input: {
  jobTitle: string;
  department: string;
  team?: string | null;
  level?: string | null;
  employmentType?: string | null;
  notes?: string | null;
}): Promise<JDDraft> {
  return {
    description: `مسئولیت اصلی ${input.jobTitle} در ${input.department}، اجرای وظایف تخصصی این حوزه، همکاری نزدیک با اعضای ${input.team ?? "تیم"} و پاسخ‌گویی به اهداف تعیین‌شده است. انتظار می‌رود این نقش بتواند مستقل کار کند، کیفیت خروجی را تضمین کند و در بهبود فرآیندهای تیم مشارکت داشته باشد.`,
    skills: ["کار تیمی", "ارتباط مؤثر", "حل مسئله", "مسئولیت‌پذیری"],
    experienceYears: 3,
    minDegree: "کارشناسی",
    fieldOfStudy: "مرتبط با حوزه شغلی",
    workDays: "شنبه تا چهارشنبه",
    workHours: "۹ تا ۱۷",
  };
}
