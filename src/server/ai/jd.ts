import { askJson } from "./client";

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
  const ai = await askJson<JDDraft>(
    "تو یک متخصص جذب و استخدام ایرانی هستی و شرح شغل حرفه‌ای و واقع‌گرایانه به فارسی می‌نویسی.",
    `برای این جایگاه یک شرح شغل بنویس:
عنوان: ${input.jobTitle}
دپارتمان: ${input.department}
تیم: ${input.team ?? "—"}
سطح: ${input.level ?? "—"}
نوع همکاری: ${input.employmentType ?? "تمام‌وقت"}
یادداشت: ${input.notes ?? "—"}

خروجی JSON با این کلیدها:
{"description": "۳ تا ۵ جمله درباره مسئولیت‌ها", "skills": ["..."], "experienceYears": 3, "minDegree": "کارشناسی", "fieldOfStudy": "...", "workDays": "شنبه تا چهارشنبه", "workHours": "۹ تا ۱۷"}`,
  );

  if (ai?.description) {
    return {
      description: ai.description,
      skills: Array.isArray(ai.skills) ? ai.skills.slice(0, 12) : [],
      experienceYears: Number(ai.experienceYears) || 3,
      minDegree: ai.minDegree || "کارشناسی",
      fieldOfStudy: ai.fieldOfStudy || "—",
      workDays: ai.workDays || "شنبه تا چهارشنبه",
      workHours: ai.workHours || "۹ تا ۱۷",
    };
  }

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
