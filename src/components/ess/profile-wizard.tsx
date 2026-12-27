"use client";

import { UserRound as ProfileIcon } from "lucide-react";
import { useEffect, useRef, useState, useTransition } from "react";
import type { WizardState } from "@/server/queries/ess";
import type { TKey } from "@/i18n/locale";
import { useLocale } from "@/i18n/client";
import { Button } from "@/components/ui/kit";
import { CheckIcon } from "@/components/shell/icons";
import { referIdentity, scanIdentityPhoto, requestOtp, saveBankingDetails, saveBasicIdentity, saveIdentityDocuments, verifyOtp } from "./profile-client";
import { useRouter } from "next/navigation";
import {
  checkDocumentImage, normalizeAccount, normalizeIban, normalizeHolder, toLatinDigits,
  isValidAccountNumber,
  isValidBirthDate,
  isValidCardHolder,
  isValidEmail,
  isValidIban,
  isValidNationalId,
  isValidPhone,
  type DocumentProblem,
} from "@/lib/validation";
import { type ScanSlot, type ScanVerdict } from "@/lib/document-scan";

const ERRORS: Record<string, { fa: string; en: string }> = {
  SAVE_FAILED: { fa: "ارتباط با سرور یا ذخیره‌سازی ناموفق بود. دوباره تلاش کنید.", en: "The request failed. Please retry." },
  ORIGIN: { fa: "نشانی سایت با تنظیمات سرور سازگار نیست. با پشتیبانی تماس بگیرید.", en: "Site address mismatch. Contact support." },
  TOO_MANY_REQUESTS: { fa: "یک دقیقه بعد کد جدید بگیرید.", en: "Wait a minute before requesting another code." },
  TOO_LARGE: { fa: "حجم فایل بیش از حد مجاز سرور است.", en: "The file exceeds the server limit." },
  ID_MISMATCH: { fa: "کد ملی روی مدرک با کد واردشده هم‌خوانی ندارد.", en: "The document ID does not match the entered ID." },
  INVALID_LINK: { fa: "این لینک معتبر نیست.", en: "This link is not valid." },
  NO_PHONE: { fa: "شماره‌ای برای ارسال کد ثبت نشده است.", en: "No phone number is on file." },
  NO_CODE: { fa: "ابتدا کد را دریافت کنید.", en: "Request a code first." },
  CODE_EXPIRED: { fa: "کد منقضی شده است؛ دوباره ارسال کنید.", en: "The code expired. Send a new one." },
  TOO_MANY_ATTEMPTS: { fa: "تعداد تلاش‌ها زیاد شد؛ کد جدید بگیرید.", en: "Too many attempts. Request a new code." },
  BAD_CODE: { fa: "کد وارد شده درست نیست.", en: "That code is not correct." },
  PHONE_NOT_VERIFIED: { fa: "ابتدا شماره تلفن را تأیید کنید.", en: "Verify your phone number first." },
  STEP_LOCKED: { fa: "مرحله قبل هنوز کامل نشده است.", en: "The previous step is not finished." },
  BAD_EMAIL: { fa: "ایمیل معتبر وارد کنید.", en: "Enter a valid email address." },
  EMAIL_TAKEN: { fa: "این ایمیل قبلاً ثبت شده است.", en: "That email is already registered." },
  BAD_NATIONAL_ID: { fa: "کد ملی معتبر نیست.", en: "That national ID is not valid." },
  BAD_ACCOUNT: { fa: "شماره حساب معتبر نیست.", en: "That account number is not valid." },
  BAD_CARD_HOLDER: { fa: "نام دارنده کارت را کامل وارد کنید.", en: "Enter the card holder's full name." },
  BAD_BIRTH_DATE: { fa: "تاریخ تولد معتبر نیست.", en: "That date of birth is not valid." },
  BAD_PHONE: { fa: "شماره موبایل معتبر نیست.", en: "That mobile number is not valid." },
  BAD_SHEBA: { fa: "شماره شبا معتبر نیست.", en: "That IBAN is not valid." },
  MISSING_FIELDS: { fa: "فیلدهای الزامی را کامل کنید.", en: "Fill in the required fields." },
  DATE_MISMATCH:{fa:"تاریخ تولد با مدرک هم‌خوانی ندارد. تاریخ یا تصویر را بررسی کنید.",en:"Birth date differs from the document."},
  NAME_MISMATCH:{fa:"نام خوانده‌شده با مرحله قبل هم‌خوانی ندارد. اطلاعات را بررسی یا درخواست بررسی حضوری کنید.",en:"Name differs from step 2. Check the details or request HR review."},
  REVIEW_LIMIT:{fa:"یک دقیقه صبر کنید.",en:"Please wait one minute."},
  MISSING_DOCUMENTS: { fa: "هر سه تصویر را تأیید کنید. اگر بیش از ۳۰ دقیقه گذشته، دوباره بارگذاری کنید.", en: "Upload all three images." },
};

const OTP_LENGTH = 6;

/**
 * Epic 01 as the design draws it: a modal over the workspace with a horizontal
 * four-step timeline. The steps run in order (Rule-04) — a finished step can be
 * revisited, a future one cannot be reached — and nothing past step 1 opens
 * until the phone is verified (Rule-02).
 *
 * It runs both from the unique link and from self-service, because the employee
 * is the only person who may enter this data.
 */
export function ProfileWizard({
  token,
  state,
  finished,
  onFinished,
  onDone,
  onLeave,
}: {
  token?: string;
  state: WizardState;
  /** Held by the parent, because saving step 4 revalidates this page away. */
  finished: boolean;
  onFinished: () => void;
  onDone: () => void;
  /** Close without finishing; the profile tab brings it back. */
  onLeave: () => void;
}) {
  const { t, locale, num } = useLocale();
  const router = useRouter();
  const [step, setStep] = useState(() => token ? Math.min(Math.max(state.step, 1), 4) : 1);
  const [reached, setReached] = useState(() => token ? Math.min(Math.max(state.step, 1), 4) : 1);
  const [phone, setPhone] = useState(state.phone ?? "");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const run = (fn: () => Promise<{ ok: boolean; error?: string }>, after?: () => void) =>
    startTransition(async () => {
      const res = await fn().catch(() => ({ ok:false, error:"SAVE_FAILED" }));
      if (res.ok) {
        setError(null);
        after?.();
        if (after && !token) router.refresh();
      } else {
        const e = ERRORS[res.error ?? ""] ?? ERRORS.SAVE_FAILED;
        setError(e[locale]);
      }
    });

  function advance(to: number) {
    setReached((r) => to === 1 ? 1 : Math.max(r, to));
    setStep(to);
    setError(null);
  }

  const steps = [token ? t("wz.step1") : locale==="fa"?"کد ورود":"Access code", t("wz.step2"), t("wz.step3"), t("wz.step4")];

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
      <div className="absolute inset-0" style={{ background: "rgba(0,0,0,0.7)", backdropFilter: "blur(6px)" }} />

      <div
        role="dialog"
        aria-modal="true"
        aria-label={t("wz.title")}
        className="soul-wizard relative z-10 w-full max-w-lg rounded-2xl flex flex-col animate-fade-in"
        style={{
          background: "var(--soul-elevated)",
          border: "1px solid var(--soul-border)",
          maxHeight: "92dvh",
          boxShadow: "var(--soul-shadow)",
        }}
      >
        {/* Brand header */}
        <div className="flex items-center gap-2.5 px-6 pt-5 shrink-0">
          <span
            className="flex items-center justify-center w-8 h-8 rounded-lg font-bold text-white shrink-0"
            style={{ background: "var(--soul-primary)", fontSize: 10, letterSpacing: "0.05em" }}
          >
            SOUL
          </span>
          <span className="text-[13px]" style={{ color: "var(--soul-text-muted)" }}>
            {t("wz.title")}
          </span>
          <span className="flex-1" />
          {/* Leaving is allowed: progress is saved per step, and the profile
              tab reopens this. A form nobody can escape is a trap. */}
          {finished ? null : (
            <button
              type="button"
              onClick={onLeave}
              className="text-[11.5px] flex items-center gap-1"
              style={{ color: "var(--soul-text-muted)" }}
            >
              {t("wz.leave")} <span className="rtl:-scale-x-100">→</span>
            </button>
          )}
        </div>

        <div className="px-6 pt-5 shrink-0">
          {finished ? null : (
            <Timeline
              steps={steps}
              current={step}
              reached={reached}
              num={num}
              onPick={(n) => {
                // Completed steps are revisitable; future ones are not (Rule-04).
                if (!pending && n <= reached) advance(n);
              }}
            />
          )}
        </div>

        <div className="flex-1 soul-scroll px-6 pb-6 pt-5 flex flex-col gap-4">
          {error ? (
            <p role="alert" className="sticky top-0 z-10 px-3 py-2 rounded-lg text-[12px]" style={{ background: "var(--soul-elevated)", color: "#f87171" }}>
              {error}
            </p>
          ) : null}

          {finished ? (
            <DoneScreen onEnter={onDone} />
          ) : step === 1 ? (
            <OtpStep
              token={token}
              phone={phone}
              pending={pending}
              run={run}
              onVerified={(verified) => { if(token) { location.reload(); return; } setPhone(verified); advance(2); }}
            />
          ) : step === 2 ? (
            <BasicStep
              token={token}
              state={state}
              phone={phone}
              pending={pending}
              run={run}
              onPhoneChange={(next) => {
                // A new number goes back to step 1 before it is saved (Rule-03).
                setPhone(next);
                setReached(1);
                setStep(1);
              }}
              onNext={() => advance(3)}
              onBack={() => advance(1)}
            />
          ) : step === 3 ? (
            <DocumentsStep token={token} state={state} pending={pending} run={run} onNext={() => advance(4)} onBack={() => advance(2)} />
          ) : (
            <BankingStep token={token} state={state} pending={pending} run={run} onNext={onFinished} onBack={() => advance(3)} />
          )}
        </div>
      </div>
    </div>
  );
}

/* ═══════════════ Timeline ═══════════════ */

function Timeline({
  steps,
  current,
  reached,
  num,
  onPick,
}: {
  steps: string[];
  current: number;
  reached: number;
  num: (v: number | string) => string;
  onPick: (n: number) => void;
}) {
  return (
    <div className="flex items-start">
      {steps.map((label, i) => {
        const n = i + 1;
        const done = n < current;
        const active = n === current;
        const open = n <= reached;
        const last = i === steps.length - 1;
        return (
          <div key={label} className={last ? "flex items-start" : "flex items-start flex-1"}>
            <button
              type="button"
              disabled={!open}
              onClick={() => onPick(n)}
              className="flex flex-col items-center gap-1.5 shrink-0"
              style={{ cursor: open ? "pointer" : "not-allowed" }}
            >
              <span
                className="w-7 h-7 rounded-full flex items-center justify-center text-[12px] font-bold"
                style={{
                  background: done ? "var(--soul-filled)" : active ? "var(--soul-primary)" : "var(--soul-surface)",
                  color: done || active ? "#fff" : "var(--soul-text-muted)",
                  border: done || active ? "none" : "1px solid var(--soul-border)",
                }}
              >
                {done ? <CheckIcon size={14} /> : num(n)}
              </span>
              <span
                className="text-[9.5px] whitespace-nowrap"
                style={{
                  fontWeight: active ? 600 : 400,
                  color: done ? "var(--soul-filled)" : active ? "var(--soul-primary-hover)" : "var(--soul-text-muted)",
                }}
              >
                {label}
              </span>
            </button>
            {last ? null : (
              <span className="flex-1 h-px mx-2 mt-3.5" style={{ background: done ? "var(--soul-filled)" : "var(--soul-border)" }} />
            )}
          </div>
        );
      })}
    </div>
  );
}

/* ═══════════════ Step 1 — phone verification ═══════════════ */

function OtpStep({
  token,
  phone,
  pending,
  run,
  onVerified,
}: {
  token?: string;
  phone: string;
  pending: boolean;
  run: (fn: () => Promise<{ ok: boolean; error?: string }>, after?: () => void) => void;
  onVerified: (phone: string) => void;
}) {
  const { t, num, locale } = useLocale();
  const [target, setTarget] = useState(phone);
  const [issued, setIssued] = useState(!token && isValidPhone(phone));
  const [attempted, setAttempted] = useState(false);
  const [digits, setDigits] = useState<string[]>(Array(OTP_LENGTH).fill(""));
  const [countdown, setCountdown] = useState(0);
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const sentFor = useRef<string | null>(null);
  const submitted = useRef(false);

  // One code per number: the first render sends it, and a phone change sends
  // another because the number it was issued for no longer matches.
  useEffect(() => {
    if (!token || sentFor.current === phone || !isValidPhone(phone)) return;
    sentFor.current = phone;
    send();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phone]);

  useEffect(() => {
    if (countdown <= 0) return;
    const id = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(id);
  }, [countdown]);

  const code = digits.join("");

  // Filling the last box submits on its own — nobody should have to reach for
  // a button after typing a code they just read off their phone.
  useEffect(() => {
    if (!issued || code.length < OTP_LENGTH || submitted.current || pending) return;
    submitted.current = true;
    run(() => verifyOtp(token, code, target), () => onVerified(target));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code, issued, pending]);

  function send() {
    if (!isValidPhone(target)) { setAttempted(true); return; }
    submitted.current = false;
    setAttempted(false);
    if(!token){setIssued(true);return;}
    setIssued(false);
    setDigits(Array(OTP_LENGTH).fill(""));
    run(async () => {
      const res = await requestOtp(token, target);
      if (res.ok) {
        setIssued(true);
        setCountdown(45);
        refs.current[0]?.focus();
      }
      return res;
    });
  }

  function setDigit(i: number, value: string) {
    const input = toLatinDigits(value).replace(/\D/g, "");
    if (input.length >= OTP_LENGTH) {
      submitted.current = false;
      setDigits(input.slice(0,OTP_LENGTH).split(""));
      return;
    }
    const ch = input.slice(-1);
    submitted.current = false;
    setDigits((prev) => {
      const next = [...prev];
      next[i] = ch;
      return next;
    });
    if (ch && i < OTP_LENGTH - 1) refs.current[i + 1]?.focus();
  }

  const codeTitle=token?t("wz.otpTitle"):locale==="fa"?"کد ورود به فرم":"Profile access code";
  if (!isValidPhone(phone) && !issued) {
    const invalid = attempted && !isValidPhone(target);
    return <div className="flex flex-col gap-3">
      <WzField label={t("wz.phone")} required error={invalid ? t("wz.badPhone") : null}>
        <WzInput type="tel" dir="ltr" value={target} invalid={invalid} disabled={pending}
          onChange={value => { setTarget(toLatinDigits(value)); setIssued(false); setCountdown(0); }} />
      </WzField>
      <Button variant="primary" disabled={pending} onClick={send}>{token ? (locale === "fa" ? "دریافت کد" : "Request code") : locale==="fa"?"ادامه":"Continue"}</Button>
    </div>;
  }
  return (
    <div className="flex flex-col items-center gap-3">
      <span
        className="w-16 h-16 rounded-2xl flex items-center justify-center mb-1"
        style={{ background: "color-mix(in srgb, var(--soul-primary) 12%, transparent)", color: "var(--soul-primary-hover)" }}
      >
        <PhoneGlyph />
      </span>

      <h2 className="text-[17px] font-bold">{codeTitle}</h2>
      <p className="text-[12.5px] text-center" style={{ color: "var(--soul-text-muted)" }}>
        {token?t("wz.otpLead"):locale==="fa"?"برای ثبت یا ویرایش مشخصات، کد شش‌رقمی را وارد کنید.":"Enter the six-digit code to add or edit your details."}
      </p>
      <p
        className="text-[12.5px] font-semibold px-3.5 py-1.5 rounded-lg"
        dir="ltr"
        style={{ background: "var(--soul-surface)", border: "1px solid var(--soul-border)", letterSpacing: "0.05em" }}
      >
        {target || "—"}
      </p>

      <div className="flex gap-2 mt-2" dir="ltr">
        {digits.map((d, i) => (
          <input
            key={i}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="text"
            inputMode="numeric"
            aria-invalid={attempted && !d || undefined}
            autoComplete="one-time-code"
            maxLength={OTP_LENGTH}
            disabled={!issued || pending}
            aria-label={`${codeTitle} ${i + 1}`}
            value={d}
            onChange={(e) => setDigit(i, e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Backspace" && !digits[i] && i > 0) refs.current[i - 1]?.focus();
            }}
            onPaste={(e) => {
              const text = toLatinDigits(e.clipboardData.getData("text")).replace(/\D/g, "").slice(0, OTP_LENGTH);
              if (!text) return;
              e.preventDefault();
              submitted.current = false;
              setDigits((prev) => prev.map((old, idx) => text[idx] ?? old));
              refs.current[Math.min(text.length, OTP_LENGTH - 1)]?.focus();
            }}
            className="text-center text-[19px] font-bold rounded-xl outline-none"
            style={{
              width: "clamp(28px, calc((100vw - 130px) / 6), 46px)",
              height: 52,
              background: d ? "color-mix(in srgb, var(--soul-primary) 8%, var(--soul-surface))" : "var(--soul-surface)",
              border: `2px solid ${d ? "var(--soul-primary)" : "var(--soul-border)"}`,
              color: "var(--soul-text)",
            }}
          />
        ))}
      </div>

      {token && <div className="text-[11.5px]" style={{ color: "var(--soul-text-muted)" }}>
        {countdown > 0 ? (
          t("wz.otpResendIn").replace("{n}", num(countdown))
        ) : (
          <button type="button" onClick={send} disabled={pending} style={{ color: "var(--soul-primary-hover)", fontWeight: 600 }}>
            {t("wz.otpResend")}
          </button>
        )}
      </div>}

      {attempted && code.length < OTP_LENGTH && <p role="alert" className="soul-field-error">
        {locale === "fa" ? "همهٔ رقم‌های کد تأیید را وارد کنید." : "Enter every digit of your code."}
      </p>}
      <Button
        variant="primary"
        className="w-full h-11 mt-1"
        disabled={pending || !issued}
        onClick={() => {
          if (code.length < OTP_LENGTH) {
            setAttempted(true);
            refs.current[digits.indexOf("")]?.focus();
          } else run(() => verifyOtp(token, code, target), () => onVerified(target));
        }}
      >
        {t("wz.otpVerify")}
      </Button>

      <p className="text-[10.5px] text-center" style={{ color: "var(--soul-text-muted)" }}>
        {token?t("wz.otpDemo"):locale==="fa"?"کد ثابت است و پیامک ارسال نمی‌شود.":"This code is fixed. No text message will be sent."}
      </p>
    </div>
  );
}

function PhoneGlyph() {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 3.07 10.8a19.79 19.79 0 0 1-3-8.57A2 2 0 0 1 2.02 0h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L6.09 7.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z" />
    </svg>
  );
}

/* ═══════════════ Step 2 — basic identity ═══════════════ */

function BasicStep({
  token,
  state,
  phone,
  pending,
  run,
  onPhoneChange,
  onNext,
  onBack,
}: {
  token?: string;
  state: WizardState;
  phone: string;
  pending: boolean;
  run: (fn: () => Promise<{ ok: boolean; error?: string }>, after?: () => void) => void;
  onPhoneChange: (next: string) => void;
  onNext: () => void;
  onBack: () => void;
}) {
  const { t } = useLocale();
  const [firstName, setFirstName] = useState(state.firstName);
  const [lastName, setLastName] = useState(state.lastName);
  const [nameEn, setNameEn] = useState(state.nameEn);
  const [email, setEmail] = useState(state.email);
  const [nextPhone, setNextPhone] = useState(phone);
  const [photoName, setPhotoName] = useState(state.photoName ?? "");
  const [touched, setTouched] = useState(false);

  const changed = nextPhone.trim() !== phone.trim();

  const problems = {
    firstName: firstName.trim() ? null : t("wz.required"),
    lastName: lastName.trim() ? null : t("wz.required"),
    email: isValidEmail(email) ? null : t("wz.badEmail"),
    phone: isValidPhone(nextPhone) ? null : t("wz.badPhone"),
  };
  const valid = Object.values(problems).every((x) => x === null);

  return (
    <div className="flex flex-col gap-3.5">
      <h2 className="text-[15px] font-bold">{t("wz.basicTitle")}</h2>

      <div className="flex items-center gap-3 p-3 rounded-xl" style={{ background: "var(--soul-surface)", border: "1px solid var(--soul-border)" }}>
        <span
          className="w-12 h-12 rounded-full flex items-center justify-center text-[15px] font-bold text-white shrink-0"
          style={{ background: "linear-gradient(135deg, var(--soul-primary), var(--ruby))" }}
        >
          <ProfileIcon aria-hidden size={23}/>
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[12.5px] font-semibold truncate">{`${firstName} ${lastName}`.trim() || t("wz.photo")}</p>
          <p className="text-[11px] truncate" style={{ color: "var(--soul-text-muted)" }}>
            {photoName || t("wz.preview")}
          </p>
        </div>
        <label
          className="text-[11px] px-2.5 py-1.5 rounded-lg cursor-pointer shrink-0"
          style={{ border: "1px solid var(--soul-border)", color: "var(--soul-text-muted)" }}
        >
          {t("wz.uploadPhoto")}
          <input type="file" accept="image/*" className="hidden" onChange={(e) => setPhotoName(e.target.files?.[0]?.name ?? "")} />
        </label>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <WzField label={t("wz.firstName")} required error={touched ? problems.firstName : null}>
          <WzInput value={firstName} onChange={setFirstName} invalid={Boolean(touched && problems.firstName)} />
        </WzField>
        <WzField label={t("wz.lastName")} required error={touched ? problems.lastName : null}>
          <WzInput value={lastName} onChange={setLastName} invalid={Boolean(touched && problems.lastName)} />
        </WzField>
      </div>
      <WzField label={t("wz.latinName")}>
        <WzInput value={nameEn} onChange={setNameEn} dir="ltr" />
      </WzField>
      <WzField label="Email" required error={touched ? problems.email : null}>
        <WzInput value={email} onChange={setEmail} dir="ltr" placeholder="name@example.com" invalid={Boolean(touched && problems.email)} />
      </WzField>
      <WzField label={t("wz.phone")} required error={touched ? problems.phone : null}>
        <WzInput value={nextPhone} onChange={setNextPhone} dir="ltr" invalid={Boolean(touched && problems.phone)} />
      </WzField>

      {changed ? (
        <p className="text-[11px] px-2.5 py-1.5 rounded-lg" style={{ background: "rgba(217,119,6,0.1)", color: "#d97706" }}>
          ⚠ {t("wz.phoneChanged")} — {t("wz.phoneChangedHint")}
        </p>
      ) : null}

      <Button
        variant="primary"
        className="w-full h-11"
        disabled={pending}
        onClick={() => {
          setTouched(true);
          if (!valid) return;
          if (changed) {
            onPhoneChange(nextPhone.trim());
            return;
          }
          run(() => saveBasicIdentity({ token, firstName, lastName, nameEn, email, photoName }), onNext);
        }}
      >
        {changed ? t("wz.verifyNew") : t("next")}
      </Button>
      <BackLink onClick={onBack} />
    </div>
  );
}

/* ═══════════════ Step 3 — identity documents ═══════════════ */

function DocumentsStep({
  token,
  state,
  pending,
  run,
  onNext,
  onBack,
}: {
  token?: string;
  state: WizardState;
  pending: boolean;
  run: (fn: () => Promise<{ ok: boolean; error?: string }>, after?: () => void) => void;
  onNext: () => void;
  onBack: () => void;
}) {
  const { t, locale } = useLocale();
  const [cloud, setCloud] = useState(false);
  const [nationalId, setNationalId] = useState(state.nationalId ?? "");
  const [birthDate, setBirthDate] = useState(state.birthDate ?? "");
  const [front, setFront] = useState(state.nationalCardFront ?? "");
  const [back, setBack] = useState(state.nationalCardBack ?? "");
  const [cert, setCert] = useState(state.birthCertificate ?? "");
  const [touched, setTouched] = useState(false);
  // Why a particular file was refused, so the message names the actual reason.
  const [rejected, setRejected] = useState<Record<string, DocumentProblem | null>>({});
  // What reading the image found: confirmation, or a warning worth showing.
  const [scan, setScan] = useState<Record<string, ScanVerdict | "running" | undefined>>({});

  const [referred,setReferred]=useState(false);
  const idEdited=useRef(false);
  function record(key:string,v:ScanVerdict|"running"|undefined){
    if(key==="front" && v==="running" && !idEdited.current)setNationalId("");
    setScan(x=>({...x,[key]:v}));
    if(v && v!=="running" && "receipt" in v && v.fields){
      const {birthDate:date}=v.fields;
      if(date) setBirthDate(old=>old||date);
    }
  }
  const docMessage = (key: string) => {
    const problem = rejected[key];
    return problem ? t(`wz.doc.${problem}` as TKey) : null;
  };

  const detected=scan.front && scan.front!=="running" && "receipt" in scan.front ? scan.front.fields?.nationalId : undefined;
  const differs=Boolean(detected && nationalId.length===10 && detected!==nationalId);
  const awaitingId=Boolean(detected && detected!==nationalId);
  const scanning = Object.values(scan).some(v => v === "running");
  const receipt = (key: string) => {
    const item = scan[key];
    return item && item !== "running" && "receipt" in item ? item.receipt : undefined;
  };
  const problems = {
    front: docMessage("front") ?? (front ? null : t("wz.required")),
    back: docMessage("back") ?? (back ? null : t("wz.required")),
    cert: docMessage("cert") ?? (cert ? null : t("wz.required")),
    nationalId: differs ? ERRORS.ID_MISMATCH[locale] : isValidNationalId(nationalId) ? null : t("wz.badNationalId"),
    birthDate: isValidBirthDate(birthDate) ? null : t("wz.badBirthDate"),
  };
  const valid = Object.values(problems).every((x) => x === null);

  return (
    <div className="flex flex-col gap-3.5">
      <label className="flex items-start gap-2 text-xs leading-6 p-3 rounded-xl bg-slate-400/10">
        <input type="checkbox" className="mt-1" checked={cloud} disabled={scanning} onChange={e => setCloud(e.target.checked)} />
        {locale === "fa" ? "برای تصاویر بعدی، با ارسال تصویر مدرک به سرویس هوش مصنوعی ابری جهت تشخیص نوع و خواندن نام، نام خانوادگی، تاریخ تولد و کد ملی موافقم. در حالت عادی بررسی روی سرور سازمان انجام می‌شود." : "Send subsequent images to the cloud AI service to check the document type and read the full name, birth date and national ID. By default, processing stays on the organization’s server."}
      </label>
      <h2 className="text-[15px] font-bold">{t("wz.docsTitle")} <small dir="ltr" className="text-xs font-normal opacity-70">OCR 10</small></h2>

      <div>
        <p className="text-[11px] mb-2" style={{ color: "var(--soul-text-muted)" }}>
          {t("wz.cardPhoto")} <span style={{ color: "#f87171" }}>*</span>
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <UploadBox token={token} cloud={cloud}
            label={t("wz.cardFront")}
            awaitingId={awaitingId} differs={differs}
            fileName={front}
            onPick={setFront}
            onReject={(p) => setRejected((r) => ({ ...r, front: p }))}
            onScan={v=>record("front",v)}
            scan={scan.front}
            slot="cardFront"
            invalid={Boolean(problems.front && (touched || rejected.front))}
            error={rejected.front ? docMessage("front") : null}
          />
          <UploadBox token={token} cloud={cloud}
            label={t("wz.cardBack")}
            fileName={back}
            onPick={setBack}
            onReject={(p) => setRejected((r) => ({ ...r, back: p }))}
            onScan={v=>record("back",v)}
            scan={scan.back}
            slot="cardBack"
            invalid={Boolean(problems.back && (touched || rejected.back))}
            error={rejected.back ? docMessage("back") : null}
          />
        </div>
      </div>

      <div>
        <p className="text-[11px] mb-2" style={{ color: "var(--soul-text-muted)" }}>
          {t("wz.birthCert")} <span style={{ color: "#f87171" }}>*</span>
        </p>
        <UploadBox token={token} cloud={cloud}
          label={t("wz.birthCertBox")}
          fileName={cert}
          onPick={setCert}
          onReject={(p) => setRejected((r) => ({ ...r, cert: p }))}
          onScan={v=>record("cert",v)}
          scan={scan.cert}
          slot="birthCertificate"
          invalid={Boolean(problems.cert && (touched || rejected.cert))}
          error={rejected.cert ? docMessage("cert") : null}
        />
      </div>

      {(Object.values(scan).some(v=>v && v!=="running") || Object.values(rejected).some(Boolean)) &&
        <div className="rounded-xl border p-3 text-xs leading-6" role="status">
          {referred ? (locale==="fa"?"درخواست برای منابع انسانی ثبت شد. اصل مدارک را حضوری ارائه کنید.":"Request sent. Show original documents to HR in person.") :
            <button type="button" className="underline" disabled={pending || scanning} onClick={()=>run(()=>referIdentity(token),()=>setReferred(true))}>
              {locale==="fa"?"درخواست بررسی حضوری از منابع انسانی (بدون ارسال عکس)":"Request in-person HR review (no images sent)"}
            </button>}
        </div>}
      {awaitingId && <p className="text-xs leading-6" role="status">
        {locale==="fa"?"کد ملی ده‌رقمی را از روی اصل کارت وارد کنید. صفرهای اول را هم بنویسید.":"Enter all ten digits from the original card, including leading zeros."}
      </p>}
      <WzField label={t("wz.nationalId")} required error={touched || differs ? problems.nationalId : null}>
        <WzInput
          value={nationalId}
          onChange={(v) => {idEdited.current=true;setNationalId(toLatinDigits(v).replace(/\D/g, "").slice(0, 10));}}
          dir="ltr"
          inputMode="numeric"
          placeholder={locale==="fa"?"۱۰ رقم":"10 digits"}
          invalid={Boolean(differs || (touched && problems.nationalId))}
        />
      </WzField>
      <WzField label={t("wz.birthDate")} required error={touched ? problems.birthDate : null}>
        <WzInput value={birthDate} onChange={setBirthDate} type="date" invalid={Boolean(touched && problems.birthDate)} />
      </WzField>

      <Button
        variant="primary"
        className="w-full h-11"
        disabled={pending || scanning}
        onClick={() => {
          setTouched(true);
          if (!valid) return;
          run(
            () =>
              saveIdentityDocuments({
                token,
                nationalId,
                birthDate,
                receipts: { cardFront: receipt("front"), cardBack: receipt("back"), birthCertificate: receipt("cert") },
              }),
            onNext,
          );
        }}
      >
        {t("next")}
      </Button>
      <BackLink onClick={onBack} />
    </div>
  );
}

function UploadBox({
  label,
  fileName, awaitingId=false, differs=false,
  onPick,
  onReject,
  onScan,
  scan,
  slot,
  token, cloud,
  invalid,
  error,
}: {
  label: string;
  fileName: string; awaitingId?:boolean; differs?:boolean;
  onPick: (name: string) => void;
  onReject: (problem: DocumentProblem | null) => void;
  onScan: (verdict: ScanVerdict | "running" | undefined) => void;
  scan?: ScanVerdict | "running";
  slot: ScanSlot;
  token?: string; cloud: boolean;
  invalid?: boolean;
  error?: string | null;
}) {
  const { t,locale } = useLocale();
  const [preview,setPreview]=useState("");
  const [rotation,setRotation]=useState(0);
  const [row,setRow]=useState(26);
  const [aspect,setAspect]=useState(1.6);
  const sideways=rotation%180!==0;
  const original=useRef<File|null>(null);
  useEffect(()=>()=>{if(preview) URL.revokeObjectURL(preview)},[preview]);
  const filled = Boolean(fileName) && !awaitingId;
  const revision = useRef(0);
  async function check(file:File,angle:number){
    const current=++revision.current;
    setRotation(angle);
    onPick("");
    onReject(null);
    onScan("running");
    try {
      const fresh=original.current!==file;
      if(fresh){
        setRow(26);
        original.current=null;
        setPreview("");
        const problem=await checkDocumentImage(file);
        if(current!==revision.current) return;
        if(problem){ onReject(problem); onScan(undefined); return; }
        original.current=file;
        if(["image/jpeg","image/webp","image/png"].includes(file.type.toLowerCase()))
          setPreview(URL.createObjectURL(file));
      }
      const result=await scanIdentityPhoto({file,slot,token,cloud,rotation:angle,row:fresh?26:row});
      if(current!==revision.current) return;
      if(result.kind==="missingId") setRotation(result.rotation??angle);
      if("receipt" in result){
        onPick(file.name);
        setRotation(result.rotation??angle);
      }
      onScan(result);
    }catch{
      if(current===revision.current) onScan({kind:"unavailable"});
    }
  }
  return (
    <div className="min-w-0 text-center">
    <label
      className="flex flex-col items-center gap-2 px-4 py-5 rounded-xl cursor-pointer text-center"
      style={{
        border: `1.5px dashed ${awaitingId && !differs ? "var(--soul-border)" : filled ? "var(--soul-filled)" : (invalid || (scan && scan !== "running")) ? "#f87171" : "var(--soul-border)"}`,
        background: filled ? "rgba(16,185,129,0.06)" : "var(--soul-surface)",
      }}
    >
      <input
        type="file"
        accept="image/*"
        className="hidden"
        onChange={async (e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          e.target.value = "";
          await check(file,0);
        }}
      />
      <span
        className="w-8 h-8 rounded-full flex items-center justify-center"
        style={{
          background: filled ? "var(--soul-filled)" : "var(--soul-elevated)",
          color: filled ? "#fff" : "var(--soul-text-muted)",
          border: filled ? "none" : "1px solid var(--soul-border)",
        }}
      >
        {filled ? <CheckIcon size={15} /> : "↑"}
      </span>
      <span className="text-[11px] font-medium" style={{ color: filled ? "var(--soul-filled)" : "var(--soul-text-muted)" }}>
        {filled ? t("wz.uploaded") : label}
      </span>
      {filled ? (
        <span className="text-[10px] truncate max-w-full" dir="ltr" style={{ color: "var(--soul-text-muted)" }}>
          {fileName}
        </span>
      ) : null}
      {error ? (
        <span className="text-[10px] leading-5" style={{ color: "#f87171" }}>
          {error}
        </span>
      ) : null}
      {preview && <img src={preview} alt={label} className="size-24 max-w-full rounded-lg object-contain" style={{transform:"rotate("+rotation+"deg)"}} />}
      {awaitingId ? <span role="status" className="text-xs leading-6" style={{color:differs?"#dc2626":"var(--soul-text-muted)"}}>
        {differs?(locale==="fa"?"شماره مطابقت ندارد. نوار را تنظیم و تصویر را دوباره بررسی کنید.":"ID mismatch. Adjust the row and retry."):
          (locale==="fa"?"در انتظار تطبیق با کد ملی واردشده":"Waiting for the ID entered below")}
      </span> : scan ? <ScanNote verdict={scan} /> : null}
    </label>
    {preview && scan && scan!=="running" && (scan.kind==="missingId" || differs) && !cloud &&
      <div className="mt-2 space-y-2 text-xs leading-5">
        <label>
          {locale==="fa"?"نوار را روی ردیف کد ملی قرار بده و «بررسی مجدد محلی» را بزن.":"Align the band with the ID number and retry locally."}
          <span dir="ltr" className="relative block overflow-hidden rounded-lg" style={{aspectRatio:sideways?1/aspect:aspect}}>
            <img alt="" src={preview} onLoad={e=>setAspect(e.currentTarget.naturalWidth/e.currentTarget.naturalHeight)}
              style={{position:"absolute",top:"50%",left:"50%",width:sideways?aspect*100+"%":"100%",maxWidth:"none",transform:"translate(-50%,-50%) rotate("+rotation+"deg)"}} />
            <span className="absolute border-2 border-blue-600 bg-blue-400/10" style={{left:"36%",width:"44%",top:(row-6)+"%",height:"12%"}} />
          </span>
          <input dir="ltr" type="range" className="w-full" min={10} max={50} value={row} onChange={e=>setRow(Number(e.target.value))} />
        </label>
      </div>}
    {original.current && !filled && scan && scan!=="running" &&
      <div className="mt-2 flex flex-wrap justify-center gap-2 text-xs">
        {preview && <button type="button" className="rounded-lg border px-3 py-2"
          onClick={()=>setRotation(r=>(r+270)%360)}>{locale==="fa"?"۹۰° به چپ":"Rotate left 90°"}</button>}
        <button type="button" className="rounded-lg border px-3 py-2"
          onClick={()=>original.current && check(original.current,rotation)}>
          {cloud?(locale==="fa"?"بررسی مجدد ابری":"Retry in cloud"):(locale==="fa"?"بررسی مجدد محلی":"Retry locally")}
        </button>
      </div>}
    </div>
  );
}

/** What reading the image found — only successful scans allow progress. */
function ScanNote({ verdict }: { verdict: ScanVerdict | "running" }) {
  const { t, locale } = useLocale();
  if (verdict === "running") {
    return (
      <span className="text-[10px]" style={{ color: "var(--soul-text-muted)" }}>
        {t("wz.scan.running")}
      </span>
    );
  }
  if(verdict.kind==="uncertain" || verdict.kind==="expired" || verdict.kind==="oversize"){
    const msg={
      uncertain:["نوع مدرک مشخص نشد. نوشته‌ها را افقی کنید و دوباره بررسی کنید. اگر عکس تار است یا بازتاب دارد، تصویر واضح‌تری انتخاب کنید.","Rotate until text is upright and retry. Avoid blur and glare."],
      expired:["دوباره وارد فرم شوید.","Please reopen the form and verify access."],
      oversize:["حجم فایل از حد مجاز سرور بیشتر است.","Upload exceeds the server limit."]
    }[verdict.kind];
    return <span role="alert" className="soul-field-error">{msg[locale==="fa"?0:1]}</span>;
  }
  if (verdict.kind === "unavailable" || verdict.kind === "missingId" || verdict.kind === "busy") {
    const msg = verdict.kind === "missingId" ? ["روی کارت شناسایی شد، اما خواندن هر ۱۰ رقم کد ملی تأیید نشد.", "Card front detected. Could not verify all ten digits."]
      : verdict.kind === "busy" ? ["کمی بعد دوباره تلاش کنید.", "Please retry in a minute."]
      : ["تشخیص مدرک در دسترس نیست. تصویر پذیرفته نشد.", "Verification unavailable. The image was not accepted."];
    return <span className="soul-field-error" role="alert">{msg[locale === "fa" ? 0 : 1]}</span>;
  }
  if (verdict.kind === "confirmed") {
    return (
      <span className="text-[10px] leading-5" style={{ color: "var(--soul-filled)" }}>
        ✓ {t("wz.scan.confirmed")}
      </span>
    );
  }
  if (verdict.kind === "readable") {
    return (
      <span className="text-[10px] leading-5" style={{ color: "var(--soul-filled)" }}>
        ✓ {t("wz.scan.readable")}
        {verdict.fields && <span className="block break-words">{[verdict.fields.firstName,verdict.fields.lastName,verdict.fields.birthDate].filter(Boolean).join(" · ")}</span>}
      </span>
    );
  }
  if (verdict.kind === "wrongDocument") {
    const named = verdict.looksLike
      ? t(`wz.doc.name.${verdict.looksLike}` as TKey)
      : null;
    return (
      <span className="text-[10px] leading-5" style={{ color: "#f87171" }}>
        ✕ {named ? t("wz.scan.wrongDocumentNamed").replace("{doc}", named) : t("wz.scan.wrongDocument")}
      </span>
    );
  }
  return (
    <span className="text-[10px] leading-5" style={{ color: "#f87171" }}>
      ✕ {t("wz.scan.unreadable")}
    </span>
  );
}

/* ═══════════════ Step 4 — banking ═══════════════ */

function BankingStep({
  token,
  state,
  pending,
  run,
  onNext,
  onBack,
}: {
  token?: string;
  state: WizardState;
  pending: boolean;
  run: (fn: () => Promise<{ ok: boolean; error?: string }>, after?: () => void) => void;
  onNext: () => void;
  onBack: () => void;
}) {
  const { t } = useLocale();
  const [bankAccount, setBankAccount] = useState(state.bankAccount ?? "");
  const [sheba, setSheba] = useState(state.sheba ?? "");
  const [cardHolder, setCardHolder] = useState(state.cardHolder ?? "");
  const [touched, setTouched] = useState(false);

  const showShebaError = touched || Boolean(state.sheba && !isValidIban(state.sheba));
  const cleanSheba = normalizeIban(sheba);
  const problems = {
    bankAccount: isValidAccountNumber(bankAccount) ? null : t("wz.badAccount"),
    sheba: isValidIban(cleanSheba) ? null : t("wz.badSheba"),
    cardHolder: isValidCardHolder(cardHolder) ? null : t("wz.badCardHolder"),
  };
  const valid = Object.values(problems).every((x) => x === null);

  return (
    <div className="flex flex-col gap-3.5">
      <h2 className="text-[15px] font-bold">{t("wz.bankTitle")}</h2>

      <p
        className="text-[11px] leading-6 px-3 py-2.5 rounded-lg"
        style={{
          background: "color-mix(in srgb, var(--soul-primary) 8%, transparent)",
          border: "1px solid color-mix(in srgb, var(--soul-primary) 20%, transparent)",
          color: "var(--soul-primary-hover)",
        }}
      >
        ⓘ {t("wz.bankNote")}
      </p>

      <WzField label={t("wz.account")} required error={touched ? problems.bankAccount : null}>
        <WzInput
          value={bankAccount}
          onChange={(v) => setBankAccount(toLatinDigits(v))}
          dir="ltr"
          inputMode="numeric"
          placeholder="0123456789"
          invalid={Boolean(touched && problems.bankAccount)}
        />
      </WzField>
      <WzField label={t("wz.sheba")} required hint={t("wz.shebaHint")} error={showShebaError ? problems.sheba : null}>
        <WzInput
          value={sheba}
          onChange={(v) => setSheba(toLatinDigits(v).toUpperCase())}
          dir="ltr"
          placeholder="IR000000000000000000000000"
          invalid={Boolean(showShebaError && problems.sheba)}
        />
      </WzField>
      <WzField label={t("wz.cardHolder")} required error={touched ? problems.cardHolder : null}>
        <WzInput value={cardHolder} onChange={setCardHolder} invalid={Boolean(touched && problems.cardHolder)} />
      </WzField>

      <Button
        variant="primary"
        className="w-full h-11"
        disabled={pending}
        style={{ background: "linear-gradient(135deg, var(--soul-primary), var(--ruby))" }}
        onClick={() => {
          setTouched(true);
          if (!valid) return;
          run(() => saveBankingDetails({ token, bankAccount: normalizeAccount(bankAccount), sheba: cleanSheba, cardHolder: normalizeHolder(cardHolder) }), onNext);
        }}
      >
        {t("wz.finish")}
      </Button>
      <BackLink onClick={onBack} />
    </div>
  );
}

/* ═══════════════ Done ═══════════════ */

function DoneScreen({ onEnter }: { onEnter: () => void }) {
  const { t } = useLocale();
  return (
    <div className="flex flex-col items-center gap-3 text-center py-6">
      <span
        className="w-20 h-20 rounded-full flex items-center justify-center"
        style={{ background: "var(--soul-filled)", color: "#fff", boxShadow: "0 8px 32px rgba(16,185,129,0.4)" }}
      >
        <CheckIcon size={36} />
      </span>
      <h2 className="text-[19px] font-bold">{t("wz.doneTitle")}</h2>
      <p className="text-[12.5px] leading-7 max-w-xs" style={{ color: "var(--soul-text-muted)" }}>
        {t("wz.doneBody")}
      </p>
      <Button variant="primary" className="h-11 px-6 mt-1" onClick={onEnter}>
        {t("wz.enter")}
      </Button>
    </div>
  );
}

/* ═══════════════ Small form pieces ═══════════════ */

function BackLink({ onClick }: { onClick: () => void }) {
  const { t } = useLocale();
  return (
    <button type="button" onClick={onClick} className="text-[12px] self-start flex items-center gap-1.5" style={{ color: "var(--soul-text-muted)" }}>
      <span className="rtl:-scale-x-100">←</span> {t("back")}
    </button>
  );
}

function WzField({
  label,
  required,
  hint,
  error,
  children,
}: {
  label: string;
  required?: boolean;
  hint?: string;
  error?: string | null;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="block text-[11px] mb-1.5" style={{ color: "var(--soul-text-muted)" }}>
        {label} {required ? <span style={{ color: "#f87171" }}>*</span> : null}
      </span>
      {children}
      {error ? (
        <span className="block text-[10.5px] mt-1" style={{ color: "#f87171" }}>
          {error}
        </span>
      ) : hint ? (
        <span className="block text-[10.5px] mt-1" style={{ color: "var(--soul-text-muted)" }}>
          {hint}
        </span>
      ) : null}
    </label>
  );
}

function WzInput({
  value,
  onChange,
  invalid,
  ...rest
}: {
  value: string;
  onChange: (v: string) => void;
  invalid?: boolean;
} & Omit<React.InputHTMLAttributes<HTMLInputElement>, "value" | "onChange">) {
  return (
    <input
      {...rest}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      aria-invalid={invalid || undefined}
      className="w-full px-3.5 py-2.5 rounded-xl text-[13px] outline-none"
      style={{
        background: "var(--soul-surface)",
        border: `1.5px solid ${invalid ? "#f87171" : "var(--soul-border)"}`,
        color: "var(--soul-text)",
      }}
    />
  );
}
