import { useState, useRef, useEffect, useCallback } from 'react';
import { useApp } from '../context/AppContext';
import { useData } from '../context/DataContext';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function fmt(n: number) { return n.toLocaleString('en-US'); }
function fmtDate(d: string) {
  return new Date(d).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}
function Avatar({ initials, size = 'md' }: { initials: string; size?: 'sm' | 'md' | 'lg' }) {
  const sz = size === 'lg' ? 'w-16 h-16 text-xl' : size === 'sm' ? 'w-8 h-8 text-xs' : 'w-10 h-10 text-sm';
  return (
    <div className={`${sz} rounded-full flex items-center justify-center font-bold flex-shrink-0`}
      style={{ background: 'linear-gradient(135deg, var(--soul-primary), #7c3aed)', color: '#fff' }}>
      {initials}
    </div>
  );
}

// ─── Wizard Types ─────────────────────────────────────────────────────────────

interface WizardData {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  avatarInitials: string;
  nationalId: string;
  birthDate: string;
  nationalCardFront: boolean;
  nationalCardBack: boolean;
  birthCert: boolean;
  accountNumber: string;
  sheba: string;
  cardHolderName: string;
}

// ─── Timeline ─────────────────────────────────────────────────────────────────

const STEPS = [
  { en: 'Phone Verification', fa: 'تأیید شماره' },
  { en: 'Basic Info', fa: 'اطلاعات هویتی' },
  { en: 'Documents', fa: 'مدارک شناسایی' },
  { en: 'Banking', fa: 'اطلاعات بانکی' },
];

function Timeline({ current, fa }: { current: number; fa: boolean }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 0, marginBottom: 36 }}>
      {STEPS.map((s, i) => {
        const idx = i + 1;
        const done = idx < current;
        const active = idx === current;
        const future = idx > current;
        return (
          <div key={idx} style={{ display: 'flex', alignItems: 'center', flex: i < STEPS.length - 1 ? 1 : undefined }}>
            {/* Node */}
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, flexShrink: 0 }}>
              <div style={{
                width: 32, height: 32, borderRadius: '50%',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 12, fontWeight: 700,
                background: done ? '#16a34a' : active ? 'var(--soul-primary)' : 'var(--soul-elevated)',
                color: done || active ? '#fff' : 'var(--soul-text-muted)',
                border: `2px solid ${done ? '#16a34a' : active ? 'var(--soul-primary)' : 'var(--soul-border)'}`,
                boxShadow: active ? '0 0 0 4px color-mix(in srgb, var(--soul-primary) 20%, transparent)' : 'none',
                transition: 'all 0.25s',
              }}>
                {done ? (
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
                    <path d="M20 6L9 17l-5-5" />
                  </svg>
                ) : idx}
              </div>
              <span style={{
                fontSize: 10, fontWeight: active ? 600 : 400, whiteSpace: 'nowrap',
                color: done ? '#16a34a' : active ? 'var(--soul-primary)' : 'var(--soul-text-muted)',
                transition: 'color 0.25s',
              }}>
                {fa ? s.fa : s.en}
              </span>
            </div>
            {/* Connector line */}
            {i < STEPS.length - 1 && (
              <div style={{
                flex: 1, height: 2, margin: '0 6px', marginBottom: 22,
                background: done ? '#16a34a' : 'var(--soul-border)',
                transition: 'background 0.25s',
              }} />
            )}
          </div>
        );
      })}
    </div>
  );
}

// ─── Step 1: OTP ──────────────────────────────────────────────────────────────

function StepOTP({ phone, fa, onVerified }: { phone: string; fa: boolean; onVerified: () => void }) {
  const [digits, setDigits] = useState(['', '', '', '', '', '']);
  const [error, setError] = useState('');
  const [countdown, setCountdown] = useState(59);
  const [canResend, setCanResend] = useState(false);
  const refs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    refs.current[0]?.focus();
    const t = setInterval(() => {
      setCountdown(c => {
        if (c <= 1) { setCanResend(true); clearInterval(t); return 0; }
        return c - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, []);

  function handleChange(i: number, v: string) {
    const ch = v.replace(/\D/g, '').slice(-1);
    const next = [...digits];
    next[i] = ch;
    setDigits(next);
    setError('');
    if (ch && i < 5) refs.current[i + 1]?.focus();
  }

  function handleKeyDown(i: number, e: React.KeyboardEvent) {
    if (e.key === 'Backspace' && !digits[i] && i > 0) refs.current[i - 1]?.focus();
  }

  function handlePaste(e: React.ClipboardEvent) {
    const text = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (text.length) {
      const next = [...digits];
      text.split('').forEach((ch, i) => { next[i] = ch; });
      setDigits(next);
      refs.current[Math.min(text.length, 5)]?.focus();
    }
    e.preventDefault();
  }

  function verify() {
    const code = digits.join('');
    if (code.length < 6) { setError(fa ? 'کد ۶ رقمی را کامل وارد کنید' : 'Please enter the full 6-digit code'); return; }
    // Demo: any 6-digit code passes
    onVerified();
  }

  function resend() {
    if (!canResend) return;
    setDigits(['', '', '', '', '', '']);
    setError('');
    setCountdown(59);
    setCanResend(false);
    refs.current[0]?.focus();
    const t = setInterval(() => {
      setCountdown(c => {
        if (c <= 1) { setCanResend(true); clearInterval(t); return 0; }
        return c - 1;
      });
    }, 1000);
  }

  const maskedPhone = phone.replace(/(\d{4})\d{4}(\d{4})/, '$1****$2');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0 }}>
      {/* Icon */}
      <div style={{
        width: 64, height: 64, borderRadius: 20, display: 'flex', alignItems: 'center',
        justifyContent: 'center', marginBottom: 20,
        background: 'color-mix(in srgb, var(--soul-primary) 12%, transparent)',
      }}>
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="var(--soul-primary)" strokeWidth="1.8" strokeLinecap="round">
          <path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07A19.5 19.5 0 013.07 10.8a19.79 19.79 0 01-3-8.57A2 2 0 012.02 0h3a2 2 0 012 1.72c.127.96.361 1.903.7 2.81a2 2 0 01-.45 2.11L6.09 7.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0122 16.92z" />
        </svg>
      </div>

      <h2 style={{ fontSize: 18, fontWeight: 700, color: 'var(--soul-text)', marginBottom: 6 }}>
        {fa ? 'تأیید شماره تلفن' : 'Phone Verification'}
      </h2>
      <p style={{ fontSize: 13, color: 'var(--soul-text-muted)', marginBottom: 6, textAlign: 'center' }}>
        {fa ? 'کد ارسال‌شده به شماره زیر را وارد کنید' : 'Enter the code sent to the number below'}
      </p>
      <div style={{
        fontSize: 13, fontWeight: 600, color: 'var(--soul-text)',
        background: 'var(--soul-elevated)', padding: '6px 14px', borderRadius: 8,
        marginBottom: 28, letterSpacing: '0.05em',
        border: '1px solid var(--soul-border)',
      }}>
        {maskedPhone || '+98 9XX XXX XXXX'}
      </div>

      {/* OTP boxes */}
      <div style={{ display: 'flex', gap: 10, marginBottom: 8, direction: 'ltr' }} onPaste={handlePaste}>
        {digits.map((d, i) => (
          <input
            key={i}
            ref={el => { refs.current[i] = el; }}
            type="text" inputMode="numeric" maxLength={1}
            value={d}
            onChange={e => handleChange(i, e.target.value)}
            onKeyDown={e => handleKeyDown(i, e)}
            style={{
              width: 46, height: 52, textAlign: 'center', fontSize: 20, fontWeight: 700,
              borderRadius: 12, outline: 'none',
              background: d ? 'color-mix(in srgb, var(--soul-primary) 8%, var(--soul-elevated))' : 'var(--soul-elevated)',
              border: `2px solid ${error ? '#dc2626' : d ? 'var(--soul-primary)' : 'var(--soul-border)'}`,
              color: 'var(--soul-text)',
              transition: 'border-color 0.15s, background 0.15s',
              boxShadow: d ? '0 0 0 3px color-mix(in srgb, var(--soul-primary) 12%, transparent)' : 'none',
            }}
          />
        ))}
      </div>

      {error && (
        <p style={{ fontSize: 11, color: '#dc2626', marginBottom: 4 }}>{error}</p>
      )}

      {/* Resend */}
      <div style={{ fontSize: 12, color: 'var(--soul-text-muted)', marginBottom: 24 }}>
        {canResend ? (
          <button onClick={resend} style={{
            color: 'var(--soul-primary)', background: 'none', border: 'none',
            cursor: 'pointer', fontSize: 12, fontWeight: 600,
          }}>
            {fa ? 'ارسال مجدد کد' : 'Resend code'}
          </button>
        ) : (
          <span>{fa ? `ارسال مجدد تا ${countdown}ث` : `Resend in ${countdown}s`}</span>
        )}
      </div>

      <button
        onClick={verify}
        style={{
          width: '100%', padding: '12px 0', borderRadius: 12, border: 'none',
          background: 'var(--soul-primary)', color: '#fff',
          fontSize: 14, fontWeight: 600, cursor: 'pointer',
          transition: 'opacity 0.15s',
        }}
      >
        {fa ? 'تأیید و ادامه' : 'Verify & Continue'}
      </button>

      <p style={{ fontSize: 11, color: 'var(--soul-text-muted)', marginTop: 12, textAlign: 'center' }}>
        {fa ? 'هر ۶ رقمی برای دمو معتبر است' : 'Any 6-digit code is valid for demo'}
      </p>
    </div>
  );
}

// ─── Step 2: Basic Info ───────────────────────────────────────────────────────

function StepBasicInfo({
  fa, data, onNext, onPhoneChange,
}: {
  fa: boolean;
  data: WizardData;
  onNext: (d: Partial<WizardData>) => void;
  onPhoneChange: (newPhone: string) => void;
}) {
  const [firstName, setFirstName] = useState(data.firstName);
  const [lastName, setLastName] = useState(data.lastName);
  const [email, setEmail] = useState(data.email);
  const [phone, setPhone] = useState(data.phone);
  const [phoneChanged, setPhoneChanged] = useState(false);
  const [avatarInitials, setAvatarInitials] = useState(data.avatarInitials);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const initials = ((firstName[0] ?? '') + (lastName[0] ?? '')).toUpperCase() || '?';

  function validate() {
    const e: Record<string, string> = {};
    if (!firstName.trim()) e.firstName = fa ? 'الزامی' : 'Required';
    if (!lastName.trim()) e.lastName = fa ? 'الزامی' : 'Required';
    if (!email.trim() || !email.includes('@')) e.email = fa ? 'ایمیل معتبر وارد کنید' : 'Valid email required';
    if (!phone.trim()) e.phone = fa ? 'الزامی' : 'Required';
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  function handleNext() {
    if (!validate()) return;
    if (phoneChanged) {
      onPhoneChange(phone);
      return;
    }
    onNext({ firstName, lastName, email, phone, avatarInitials: initials });
  }

  function NInput2({ value, onChange, placeholder, error }: { value: string; onChange: (v: string) => void; placeholder?: string; error?: string }) {
    return (
      <div>
        <input
          value={value}
          onChange={e => onChange(e.target.value)}
          placeholder={placeholder}
          style={{
            width: '100%', padding: '10px 14px', borderRadius: 10,
            border: `1.5px solid ${error ? '#dc2626' : 'var(--soul-border)'}`,
            background: 'var(--soul-elevated)', color: 'var(--soul-text)',
            fontSize: 13, outline: 'none', boxSizing: 'border-box',
            transition: 'border-color 0.15s',
          }}
          onFocus={e => { if (!error) e.target.style.borderColor = 'var(--soul-primary)'; }}
          onBlur={e => { if (!error) e.target.style.borderColor = 'var(--soul-border)'; }}
        />
        {error && <p style={{ fontSize: 11, color: '#dc2626', marginTop: 3 }}>{error}</p>}
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <h2 style={{ fontSize: 16, fontWeight: 700, color: 'var(--soul-text)', marginBottom: 4 }}>
        {fa ? 'اطلاعات هویتی پایه' : 'Basic Identity Info'}
      </h2>

      {/* Avatar preview */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '14px', borderRadius: 12, background: 'var(--soul-elevated)', border: '1px solid var(--soul-border)' }}>
        <div style={{
          width: 56, height: 56, borderRadius: '50%', flexShrink: 0,
          background: 'linear-gradient(135deg, var(--soul-primary), #7c3aed)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 18, fontWeight: 700, color: '#fff',
        }}>
          {initials}
        </div>
        <div>
          <p style={{ fontSize: 13, fontWeight: 600, color: 'var(--soul-text)' }}>
            {firstName || lastName ? `${firstName} ${lastName}`.trim() : (fa ? 'نام کامل' : 'Full Name')}
          </p>
          <p style={{ fontSize: 11, color: 'var(--soul-text-muted)', marginTop: 2 }}>
            {fa ? 'پیش‌نمایش پروفایل' : 'Profile preview'}
          </p>
        </div>
        <div style={{ marginInlineStart: 'auto' }}>
          <label style={{
            fontSize: 11, padding: '5px 10px', borderRadius: 7, cursor: 'pointer',
            border: '1px solid var(--soul-border)', color: 'var(--soul-text-muted)',
            background: 'var(--soul-card)',
          }}>
            {fa ? 'آپلود عکس' : 'Upload photo'}
            <input type="file" accept="image/*" style={{ display: 'none' }} onChange={() => setAvatarInitials(initials)} />
          </label>
        </div>
      </div>

      {/* Name row */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
        <div>
          <label style={{ fontSize: 11, color: 'var(--soul-text-muted)', display: 'block', marginBottom: 5 }}>
            {fa ? 'نام' : 'First Name'} <span style={{ color: '#dc2626' }}>*</span>
          </label>
          <NInput2 value={firstName} onChange={v => { setFirstName(v); setErrors(e => ({ ...e, firstName: '' })); }}
            placeholder={fa ? 'مثلاً: علی' : 'e.g. Ali'} error={errors.firstName} />
        </div>
        <div>
          <label style={{ fontSize: 11, color: 'var(--soul-text-muted)', display: 'block', marginBottom: 5 }}>
            {fa ? 'نام خانوادگی' : 'Last Name'} <span style={{ color: '#dc2626' }}>*</span>
          </label>
          <NInput2 value={lastName} onChange={v => { setLastName(v); setErrors(e => ({ ...e, lastName: '' })); }}
            placeholder={fa ? 'مثلاً: احمدی' : 'e.g. Ahmadi'} error={errors.lastName} />
        </div>
      </div>

      {/* Email */}
      <div>
        <label style={{ fontSize: 11, color: 'var(--soul-text-muted)', display: 'block', marginBottom: 5 }}>
          {fa ? 'ایمیل' : 'Email'} <span style={{ color: '#dc2626' }}>*</span>
        </label>
        <NInput2 value={email} onChange={v => { setEmail(v); setErrors(e => ({ ...e, email: '' })); }}
          placeholder="name@example.com" error={errors.email} />
      </div>

      {/* Phone */}
      <div>
        <label style={{ fontSize: 11, color: 'var(--soul-text-muted)', display: 'block', marginBottom: 5 }}>
          {fa ? 'شماره تلفن' : 'Phone Number'}
        </label>
        <div style={{ display: 'flex', gap: 8 }}>
          <div style={{ flex: 1 }}>
            <NInput2 value={phone} onChange={v => { setPhone(v); setPhoneChanged(v !== data.phone); setErrors(e => ({ ...e, phone: '' })); }}
              placeholder="+98 912 345 6789" error={errors.phone} />
          </div>
          {phoneChanged && (
            <div style={{
              display: 'flex', alignItems: 'center', gap: 4, padding: '6px 10px',
              borderRadius: 8, background: '#d9770612', border: '1px solid #d97706',
              fontSize: 11, color: '#d97706', flexShrink: 0,
            }}>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
                <line x1="12" y1="9" x2="12" y2="13" /><line x1="12" y1="17" x2="12.01" y2="17" />
              </svg>
              {fa ? 'نیاز به OTP مجدد' : 'Re-verification needed'}
            </div>
          )}
        </div>
        {phoneChanged && (
          <p style={{ fontSize: 11, color: '#d97706', marginTop: 4 }}>
            {fa ? 'با تغییر شماره، باید OTP جدید تأیید شود' : 'Changing the phone requires a new OTP verification'}
          </p>
        )}
      </div>

      <button onClick={handleNext} style={{
        width: '100%', padding: '12px 0', borderRadius: 12, border: 'none',
        background: 'var(--soul-primary)', color: '#fff',
        fontSize: 14, fontWeight: 600, cursor: 'pointer', marginTop: 4,
      }}>
        {phoneChanged
          ? (fa ? 'تأیید شماره جدید' : 'Verify new number')
          : (fa ? 'ادامه' : 'Continue')}
      </button>
    </div>
  );
}

// ─── Step 3: Documents ────────────────────────────────────────────────────────

function UploadBox({ label, uploaded, onUpload, fa }: { label: string; uploaded: boolean; onUpload: () => void; fa: boolean }) {
  return (
    <label style={{
      display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8,
      padding: '20px 16px', borderRadius: 12, cursor: 'pointer',
      border: `1.5px dashed ${uploaded ? '#16a34a' : 'var(--soul-border)'}`,
      background: uploaded ? 'rgba(22,163,74,0.06)' : 'var(--soul-elevated)',
      transition: 'all 0.2s',
    }}>
      <input type="file" accept="image/*" style={{ display: 'none' }} onChange={onUpload} />
      {uploaded ? (
        <div style={{ width: 32, height: 32, borderRadius: '50%', background: '#16a34a', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round">
            <path d="M20 6L9 17l-5-5" />
          </svg>
        </div>
      ) : (
        <div style={{ width: 32, height: 32, borderRadius: '50%', background: 'var(--soul-card)', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid var(--soul-border)' }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--soul-text-muted)" strokeWidth="2" strokeLinecap="round">
            <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4" /><polyline points="17 8 12 3 7 8" /><line x1="12" y1="3" x2="12" y2="15" />
          </svg>
        </div>
      )}
      <span style={{ fontSize: 11, fontWeight: 500, color: uploaded ? '#16a34a' : 'var(--soul-text-muted)', textAlign: 'center' }}>
        {uploaded ? (fa ? 'آپلود شد' : 'Uploaded') : label}
      </span>
    </label>
  );
}

function StepDocuments({ fa, data, onNext }: { fa: boolean; data: WizardData; onNext: (d: Partial<WizardData>) => void }) {
  const [nationalId, setNationalId] = useState(data.nationalId);
  const [birthDate, setBirthDate] = useState(data.birthDate);
  const [cardFront, setCardFront] = useState(data.nationalCardFront);
  const [cardBack, setCardBack] = useState(data.nationalCardBack);
  const [birthCert, setBirthCert] = useState(data.birthCert);
  const [errors, setErrors] = useState<Record<string, string>>({});

  function validate() {
    const e: Record<string, string> = {};
    if (!nationalId.trim()) e.nationalId = fa ? 'الزامی' : 'Required';
    if (!/^\d{10}$/.test(nationalId.trim())) e.nationalId = fa ? '۱۰ رقم عدد وارد کنید' : 'Must be 10 digits';
    if (!birthDate.trim()) e.birthDate = fa ? 'الزامی' : 'Required';
    if (!cardFront) e.cardFront = fa ? 'الزامی' : 'Required';
    if (!cardBack) e.cardBack = fa ? 'الزامی' : 'Required';
    if (!birthCert) e.birthCert = fa ? 'الزامی' : 'Required';
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  function handleNext() {
    if (!validate()) return;
    onNext({ nationalId, birthDate, nationalCardFront: cardFront, nationalCardBack: cardBack, birthCert });
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <h2 style={{ fontSize: 16, fontWeight: 700, color: 'var(--soul-text)', marginBottom: 4 }}>
        {fa ? 'مدارک شناسایی' : 'Identity Documents'}
      </h2>

      {/* National card uploads */}
      <div>
        <p style={{ fontSize: 11, color: 'var(--soul-text-muted)', marginBottom: 8 }}>
          {fa ? 'تصویر کارت ملی' : 'National ID Card'} <span style={{ color: '#dc2626' }}>*</span>
        </p>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          <div>
            <UploadBox label={fa ? 'رو (Front)' : 'Front side'} uploaded={cardFront}
              onUpload={() => { setCardFront(true); setErrors(e => ({ ...e, cardFront: '' })); }} fa={fa} />
            {errors.cardFront && <p style={{ fontSize: 11, color: '#dc2626', marginTop: 3 }}>{errors.cardFront}</p>}
          </div>
          <div>
            <UploadBox label={fa ? 'پشت (Back)' : 'Back side'} uploaded={cardBack}
              onUpload={() => { setCardBack(true); setErrors(e => ({ ...e, cardBack: '' })); }} fa={fa} />
            {errors.cardBack && <p style={{ fontSize: 11, color: '#dc2626', marginTop: 3 }}>{errors.cardBack}</p>}
          </div>
        </div>
      </div>

      {/* Birth certificate */}
      <div>
        <p style={{ fontSize: 11, color: 'var(--soul-text-muted)', marginBottom: 8 }}>
          {fa ? 'تصویر شناسنامه' : 'Birth Certificate'} <span style={{ color: '#dc2626' }}>*</span>
        </p>
        <UploadBox label={fa ? 'صفحه اول شناسنامه' : 'Birth certificate photo'} uploaded={birthCert}
          onUpload={() => { setBirthCert(true); setErrors(e => ({ ...e, birthCert: '' })); }} fa={fa} />
        {errors.birthCert && <p style={{ fontSize: 11, color: '#dc2626', marginTop: 3 }}>{errors.birthCert}</p>}
      </div>

      {/* National ID number */}
      <div>
        <label style={{ fontSize: 11, color: 'var(--soul-text-muted)', display: 'block', marginBottom: 5 }}>
          {fa ? 'کد ملی' : 'National ID Number'} <span style={{ color: '#dc2626' }}>*</span>
        </label>
        <input
          value={nationalId} onChange={e => { setNationalId(e.target.value); setErrors(e2 => ({ ...e2, nationalId: '' })); }}
          placeholder="0000000000" maxLength={10} inputMode="numeric"
          style={{
            width: '100%', padding: '10px 14px', borderRadius: 10, boxSizing: 'border-box',
            border: `1.5px solid ${errors.nationalId ? '#dc2626' : 'var(--soul-border)'}`,
            background: 'var(--soul-elevated)', color: 'var(--soul-text)', fontSize: 13, outline: 'none', letterSpacing: '0.1em',
          }}
        />
        {errors.nationalId && <p style={{ fontSize: 11, color: '#dc2626', marginTop: 3 }}>{errors.nationalId}</p>}
      </div>

      {/* Birth date */}
      <div>
        <label style={{ fontSize: 11, color: 'var(--soul-text-muted)', display: 'block', marginBottom: 5 }}>
          {fa ? 'تاریخ تولد' : 'Date of Birth'} <span style={{ color: '#dc2626' }}>*</span>
        </label>
        <input
          type="date" value={birthDate} onChange={e => { setBirthDate(e.target.value); setErrors(e2 => ({ ...e2, birthDate: '' })); }}
          style={{
            width: '100%', padding: '10px 14px', borderRadius: 10, boxSizing: 'border-box',
            border: `1.5px solid ${errors.birthDate ? '#dc2626' : 'var(--soul-border)'}`,
            background: 'var(--soul-elevated)', color: 'var(--soul-text)', fontSize: 13, outline: 'none',
          }}
        />
        {errors.birthDate && <p style={{ fontSize: 11, color: '#dc2626', marginTop: 3 }}>{errors.birthDate}</p>}
      </div>

      <button onClick={handleNext} style={{
        width: '100%', padding: '12px 0', borderRadius: 12, border: 'none',
        background: 'var(--soul-primary)', color: '#fff',
        fontSize: 14, fontWeight: 600, cursor: 'pointer', marginTop: 4,
      }}>
        {fa ? 'ادامه' : 'Continue'}
      </button>
    </div>
  );
}

// ─── Step 4: Banking ──────────────────────────────────────────────────────────

function StepBanking({ fa, data, onComplete }: { fa: boolean; data: WizardData; onComplete: (d: Partial<WizardData>) => void }) {
  const [accountNumber, setAccountNumber] = useState(data.accountNumber);
  const [sheba, setSheba] = useState(data.sheba);
  const [cardHolderName, setCardHolderName] = useState(data.cardHolderName);
  const [errors, setErrors] = useState<Record<string, string>>({});

  function validate() {
    const e: Record<string, string> = {};
    if (!accountNumber.trim()) e.accountNumber = fa ? 'الزامی' : 'Required';
    if (!sheba.trim()) e.sheba = fa ? 'الزامی' : 'Required';
    if (!cardHolderName.trim()) e.cardHolderName = fa ? 'الزامی' : 'Required';
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  function handleComplete() {
    if (!validate()) return;
    onComplete({ accountNumber, sheba, cardHolderName });
  }

  function Field({ label, value, onChange, placeholder, error, hint }: {
    label: string; value: string; onChange: (v: string) => void;
    placeholder?: string; error?: string; hint?: string;
  }) {
    return (
      <div>
        <label style={{ fontSize: 11, color: 'var(--soul-text-muted)', display: 'block', marginBottom: 5 }}>
          {label} <span style={{ color: '#dc2626' }}>*</span>
        </label>
        <input
          value={value} onChange={e => onChange(e.target.value)}
          placeholder={placeholder}
          style={{
            width: '100%', padding: '10px 14px', borderRadius: 10, boxSizing: 'border-box',
            border: `1.5px solid ${error ? '#dc2626' : 'var(--soul-border)'}`,
            background: 'var(--soul-elevated)', color: 'var(--soul-text)', fontSize: 13, outline: 'none',
          }}
          onFocus={e => { if (!error) e.target.style.borderColor = 'var(--soul-primary)'; }}
          onBlur={e => { if (!error) e.target.style.borderColor = 'var(--soul-border)'; }}
        />
        {hint && !error && <p style={{ fontSize: 11, color: 'var(--soul-text-muted)', marginTop: 3 }}>{hint}</p>}
        {error && <p style={{ fontSize: 11, color: '#dc2626', marginTop: 3 }}>{error}</p>}
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <h2 style={{ fontSize: 16, fontWeight: 700, color: 'var(--soul-text)', marginBottom: 4 }}>
        {fa ? 'اطلاعات بانکی' : 'Banking Information'}
      </h2>

      <div style={{
        display: 'flex', alignItems: 'flex-start', gap: 10, padding: '10px 14px', borderRadius: 10,
        background: 'color-mix(in srgb, var(--soul-primary) 8%, transparent)',
        border: '1px solid color-mix(in srgb, var(--soul-primary) 20%, transparent)',
      }}>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--soul-primary)" strokeWidth="2" style={{ flexShrink: 0, marginTop: 1 }}>
          <circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" />
        </svg>
        <p style={{ fontSize: 11, color: 'var(--soul-primary)', lineHeight: 1.6 }}>
          {fa
            ? 'این اطلاعات در HR Operations برای پردازش حقوق استفاده می‌شود و فقط خواندنی است.'
            : 'This information is used in HR Operations for payroll processing and will be read-only there.'}
        </p>
      </div>

      <Field
        label={fa ? 'شماره حساب' : 'Account Number'}
        value={accountNumber}
        onChange={v => { setAccountNumber(v); setErrors(e => ({ ...e, accountNumber: '' })); }}
        placeholder={fa ? 'مثلاً: 0123456789' : 'e.g. 0123456789'}
        error={errors.accountNumber}
      />

      <Field
        label={fa ? 'شماره شبا' : 'SHEBA (IBAN)'}
        value={sheba}
        onChange={v => { setSheba(v); setErrors(e => ({ ...e, sheba: '' })); }}
        placeholder="IR000000000000000000000000"
        hint={fa ? 'با IR شروع می‌شود، ۲۶ کاراکتر' : 'Starts with IR, 26 characters'}
        error={errors.sheba}
      />

      <Field
        label={fa ? 'نام دارنده کارت' : 'Card Holder Name'}
        value={cardHolderName}
        onChange={v => { setCardHolderName(v); setErrors(e => ({ ...e, cardHolderName: '' })); }}
        placeholder={fa ? 'نام و نام خانوادگی (همانطور که روی کارت است)' : 'As it appears on the card'}
        error={errors.cardHolderName}
      />

      <button onClick={handleComplete} style={{
        width: '100%', padding: '13px 0', borderRadius: 12, border: 'none',
        background: 'linear-gradient(135deg, var(--soul-primary), #7c3aed)',
        color: '#fff', fontSize: 14, fontWeight: 700, cursor: 'pointer', marginTop: 4,
        boxShadow: '0 4px 16px color-mix(in srgb, var(--soul-primary) 35%, transparent)',
      }}>
        {fa ? 'تکمیل پروفایل' : 'Complete Profile'}
      </button>
    </div>
  );
}

// ─── Success Screen ────────────────────────────────────────────────────────────

function SuccessScreen({ fa, name, onEnter }: { fa: boolean; name: string; onEnter: () => void }) {
  useEffect(() => {
    const t = setTimeout(onEnter, 2800);
    return () => clearTimeout(t);
  }, [onEnter]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0, textAlign: 'center', padding: '20px 0' }}>
      {/* Animated check */}
      <div style={{
        width: 80, height: 80, borderRadius: '50%', background: '#16a34a',
        display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 24,
        boxShadow: '0 8px 32px rgba(22,163,74,0.4)',
        animation: 'pulse 1.5s ease-in-out infinite',
      }}>
        <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round">
          <path d="M20 6L9 17l-5-5" />
        </svg>
      </div>
      <h2 style={{ fontSize: 22, fontWeight: 800, color: 'var(--soul-text)', marginBottom: 8 }}>
        {fa ? 'پروفایل شما تکمیل شد!' : 'Profile Complete!'}
      </h2>
      <p style={{ fontSize: 13, color: 'var(--soul-text-muted)', maxWidth: 320, lineHeight: 1.7 }}>
        {fa
          ? `${name}، اطلاعات شما با موفقیت ذخیره شد. در حال انتقال به پورتال…`
          : `Welcome, ${name}! Your information has been saved. Redirecting to your portal…`}
      </p>
      <div style={{ marginTop: 24, display: 'flex', gap: 6 }}>
        {[0, 1, 2].map(i => (
          <div key={i} style={{
            width: 8, height: 8, borderRadius: '50%',
            background: i === 0 ? 'var(--soul-primary)' : 'var(--soul-border)',
            animation: `bounce 1.2s ${i * 0.2}s ease-in-out infinite`,
          }} />
        ))}
      </div>
    </div>
  );
}

// ─── Profile Completion Wizard ─────────────────────────────────────────────────

function ProfileWizard({ employee, onComplete }: { employee: any; onComplete: (data: WizardData) => void }) {
  const { language } = useApp();
  const fa = language === 'fa';
  const [step, setStep] = useState(1);
  const [showSuccess, setShowSuccess] = useState(false);
  const [otpPhone, setOtpPhone] = useState(employee.phone ?? '+98 912 000 0000');

  const [wizardData, setWizardData] = useState<WizardData>({
    firstName: employee.name?.split(' ')[0] ?? '',
    lastName: employee.name?.split(' ').slice(1).join(' ') ?? '',
    email: employee.email ?? '',
    phone: employee.phone ?? '',
    avatarInitials: employee.avatar ?? '',
    nationalId: employee.nationalId ?? '',
    birthDate: '',
    nationalCardFront: false,
    nationalCardBack: false,
    birthCert: false,
    accountNumber: employee.bankAccount ?? '',
    sheba: employee.sheba ?? '',
    cardHolderName: employee.name ?? '',
  });

  function patch(d: Partial<WizardData>) {
    setWizardData(prev => ({ ...prev, ...d }));
  }

  function handlePhoneChange(newPhone: string) {
    patch({ phone: newPhone });
    setOtpPhone(newPhone);
    setStep(1);
  }

  function handleFinish(d: Partial<WizardData>) {
    const final = { ...wizardData, ...d };
    setWizardData(final);
    setShowSuccess(true);
    setTimeout(() => onComplete(final), 2800);
  }

  // Backdrop click — do nothing (wizard is mandatory)
  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 1000,
      background: 'rgba(0,0,0,0.7)',
      backdropFilter: 'blur(8px)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: '16px',
    }}>
      <div style={{
        width: '100%', maxWidth: 560,
        background: 'var(--soul-card)',
        borderRadius: 20,
        border: '1px solid var(--soul-border)',
        boxShadow: '0 24px 80px rgba(0,0,0,0.5)',
        padding: '32px',
        maxHeight: '92vh', overflowY: 'auto',
        animation: 'fadeIn 0.25s ease',
      }}>
        {/* Header */}
        <div style={{ marginBottom: 32 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
            <div style={{
              width: 32, height: 32, borderRadius: 9, flexShrink: 0,
              background: 'var(--soul-primary)', display: 'flex', alignItems: 'center',
              justifyContent: 'center', fontSize: 11, fontWeight: 700, color: '#fff',
            }}>SOUL</div>
            <div>
              <p style={{ fontSize: 12, color: 'var(--soul-text-muted)' }}>
                {fa ? 'تکمیل پروفایل کارمند' : 'Employee Profile Completion'}
              </p>
            </div>
          </div>

          {!showSuccess && <Timeline current={step} fa={fa} />}
        </div>

        {/* Step content */}
        {showSuccess ? (
          <SuccessScreen
            fa={fa}
            name={`${wizardData.firstName} ${wizardData.lastName}`.trim() || employee.name}
            onEnter={() => onComplete(wizardData)}
          />
        ) : step === 1 ? (
          <StepOTP phone={otpPhone} fa={fa} onVerified={() => setStep(2)} />
        ) : step === 2 ? (
          <StepBasicInfo fa={fa} data={wizardData}
            onNext={d => { patch(d); setStep(3); }}
            onPhoneChange={handlePhoneChange}
          />
        ) : step === 3 ? (
          <StepDocuments fa={fa} data={wizardData}
            onNext={d => { patch(d); setStep(4); }}
          />
        ) : (
          <StepBanking fa={fa} data={wizardData} onComplete={handleFinish} />
        )}

        {/* Back nav for steps 2-4 */}
        {!showSuccess && step > 1 && (
          <button
            onClick={() => setStep(s => s - 1)}
            style={{
              marginTop: 16, background: 'none', border: 'none', cursor: 'pointer',
              display: 'flex', alignItems: 'center', gap: 6,
              color: 'var(--soul-text-muted)', fontSize: 12,
            }}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M19 12H5M12 19l-7-7 7-7" />
            </svg>
            {fa ? 'بازگشت' : 'Back'}
          </button>
        )}
      </div>
    </div>
  );
}

// ─── Tab: Profile ─────────────────────────────────────────────────────────────

function ProfileTab({ employee, onUpdate }: { employee: any; onUpdate: (nationalId: string, phone: string, bankAccount: string, sheba: string) => void }) {
  const { language } = useApp();
  const fa = language === 'fa';
  const [editing, setEditing] = useState(false);
  const [nationalId, setNationalId] = useState(employee.nationalId ?? '');
  const [phone, setPhone] = useState(employee.phone ?? '');
  const [bankAccount, setBankAccount] = useState(employee.bankAccount ?? '');
  const [sheba, setSheba] = useState(employee.sheba ?? '');

  function handleSave() { onUpdate(nationalId, phone, bankAccount, sheba); setEditing(false); }

  const field = (label: string, value: string) => (
    <div>
      <p className="text-xs mb-1" style={{ color: 'var(--soul-text-muted)' }}>{label}</p>
      <p className="text-sm font-medium" style={{ color: 'var(--soul-text)' }}>{value || '—'}</p>
    </div>
  );

  const editField = (label: string, value: string, setter: (v: string) => void, placeholder?: string) => (
    <div>
      <label className="text-xs mb-1 block" style={{ color: 'var(--soul-text-muted)' }}>{label}</label>
      <input value={value} onChange={e => setter(e.target.value)} placeholder={placeholder}
        className="w-full px-3 py-2 rounded-lg text-sm border-0 outline-none"
        style={{ background: 'var(--soul-bg)', color: 'var(--soul-text)' }} />
    </div>
  );

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="soul-glass rounded-xl p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold" style={{ color: 'var(--soul-text)' }}>{fa ? 'اطلاعات شخصی' : 'Personal Information'}</h3>
          <span className="text-xs px-2 py-0.5 rounded-full" style={{ background: 'var(--soul-elevated)', color: 'var(--soul-text-muted)' }}>{fa ? 'فقط خواندنی' : 'Read-only'}</span>
        </div>
        <div className="flex items-center gap-4 mb-5">
          <Avatar initials={employee.avatar} size="lg" />
          <div>
            <p className="font-bold text-lg" style={{ color: 'var(--soul-text)' }}>{employee.name}</p>
            <p className="text-sm" style={{ color: 'var(--soul-text-muted)' }}>{employee.positionTitle}</p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4">
          {field(fa ? 'دپارتمان' : 'Department', employee.department)}
          {field(fa ? 'تیم' : 'Team', employee.team)}
          {field(fa ? 'تاریخ شروع' : 'Start Date', fmtDate(employee.startDate))}
          {field(fa ? 'نوع قرارداد' : 'Contract Type', employee.contractType)}
          {field(fa ? 'مدت قرارداد' : 'Duration', employee.contractDuration)}
          {field(fa ? 'مدت آزمایشی' : 'Probation', employee.probationDuration)}
          {field(fa ? 'ایمیل' : 'Email', employee.email)}
        </div>
      </div>
      <div className="soul-glass rounded-xl p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold" style={{ color: 'var(--soul-text)' }}>{fa ? 'اطلاعات هویتی و بانکی' : 'Identity & Banking'}</h3>
          {!editing && <button onClick={() => setEditing(true)} className="text-xs px-3 py-1.5 rounded-lg transition-all" style={{ background: 'var(--soul-primary)', color: '#fff' }}>{fa ? 'ویرایش' : 'Edit'}</button>}
        </div>
        {editing ? (
          <div className="space-y-3">
            {editField(fa ? 'کد ملی' : 'National ID', nationalId, setNationalId, '0000000000')}
            {editField(fa ? 'تلفن' : 'Phone', phone, setPhone, '+98...')}
            {editField(fa ? 'شماره حساب بانکی' : 'Bank Account', bankAccount, setBankAccount)}
            {editField(fa ? 'شماره شبا' : 'SHEBA (IBAN)', sheba, setSheba, 'IR...')}
            <div className="flex gap-2 pt-1">
              <button onClick={handleSave} className="px-4 py-2 rounded-lg text-sm font-medium" style={{ background: 'var(--soul-primary)', color: '#fff' }}>{fa ? 'ذخیره' : 'Save'}</button>
              <button onClick={() => setEditing(false)} className="px-4 py-2 rounded-lg text-sm font-medium" style={{ background: 'var(--soul-elevated)', color: 'var(--soul-text)' }}>{fa ? 'لغو' : 'Cancel'}</button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4">
            {field(fa ? 'کد ملی' : 'National ID', nationalId)}
            {field(fa ? 'تلفن' : 'Phone', phone)}
            {field(fa ? 'شماره حساب' : 'Bank Account', bankAccount)}
            {field(fa ? 'شماره شبا' : 'SHEBA', sheba)}
          </div>
        )}
      </div>
      <div className="soul-glass rounded-xl p-5">
        <h3 className="text-sm font-semibold mb-3" style={{ color: 'var(--soul-text)' }}>{fa ? 'مزایا' : 'Benefits'}</h3>
        <p className="text-sm" style={{ color: 'var(--soul-text-muted)' }}>{employee.benefits || '—'}</p>
      </div>
    </div>
  );
}

// ─── Tab: Notifications & Tasks (Epic 02) ─────────────────────────────────────

function NotificationsAndTasksTab({ employee }: { employee: any }) {
  const { language } = useApp();
  const fa = language === 'fa';
  const { announcements, readAnnouncements, markAnnouncementRead, employeeTasks, completeTask, approveTaskRequest, rejectTaskRequest } = useData();
  const [selectedAnn, setSelectedAnn] = useState<string | null>(null);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [showArchive, setShowArchive] = useState(false);
  const [taskAction, setTaskAction] = useState<'approve' | 'reject' | 'complete' | null>(null);

  const empId: string = employee.id;
  function isRead(annId: string) { return !!readAnnouncements[`${empId}:${annId}`]; }

  const myTasks = employeeTasks.filter(t => t.employeeId === empId);
  // Priority order: approval first, then action, then activity
  const typePriority: Record<string, number> = { approval: 0, action: 1, activity: 2 };
  const activeTasks = myTasks
    .filter(t => t.status === 'Active')
    .sort((a, b) => (typePriority[a.type] ?? 2) - (typePriority[b.type] ?? 2) || b.createdAt.localeCompare(a.createdAt));
  const completedTasks = myTasks
    .filter(t => t.status === 'Completed')
    .sort((a, b) => (b.completedAt ?? '').localeCompare(a.completedAt ?? ''));

  // Filter by department targeting, then sort: unread first, then by date
  const myAnn = announcements.filter(a =>
    !a.targetDepartments || a.targetDepartments.length === 0 || a.targetDepartments.includes(employee.department)
  );
  const sortedAnn = [...myAnn].sort((a, b) => {
    const aU = isRead(a.id) ? 1 : 0;
    const bU = isRead(b.id) ? 1 : 0;
    return aU - bU || b.publishedAt.localeCompare(a.publishedAt);
  });
  const unread = myAnn.filter(a => !isRead(a.id)).length;

  const ann = selectedAnn ? myAnn.find(a => a.id === selectedAnn) : null;
  const taskDetail = selectedTaskId ? myTasks.find(t => t.id === selectedTaskId) : null;

  function typeIcon(type: string) {
    return type === 'approval' ? '✅' : type === 'action' ? '⚡' : '📋';
  }
  function typeBg(type: string) {
    return type === 'approval'
      ? { background: 'rgba(59,130,246,0.12)', color: '#60a5fa' }
      : type === 'action'
      ? { background: 'rgba(245,158,11,0.12)', color: '#fbbf24' }
      : { background: 'rgba(99,102,241,0.12)', color: '#a5b4fc' };
  }
  function typeLabel(type: string) {
    if (type === 'approval') return fa ? 'تأیید' : 'Approval';
    if (type === 'action') return fa ? 'اقدام' : 'Action';
    return fa ? 'فعالیت' : 'Activity';
  }

  function executeTaskAction() {
    if (!taskDetail || !taskAction) return;
    if (taskAction === 'approve') approveTaskRequest(taskDetail.id, employee.name);
    else if (taskAction === 'reject') rejectTaskRequest(taskDetail.id, employee.name);
    else completeTask(taskDetail.id);
    setTaskAction(null);
    setSelectedTaskId(null);
  }

  // ── Notification detail view ────────────────────────────────────────────────
  if (ann) {
    return (
      <div className="animate-fade-in">
        <div className="soul-glass rounded-xl p-5">
          <button onClick={() => setSelectedAnn(null)} className="flex items-center gap-2 text-sm mb-5" style={{ color: 'var(--soul-primary)' }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M19 12H5M12 19l-7-7 7-7" /></svg>
            {fa ? 'بازگشت به صندوق ورودی' : 'Back to Inbox'}
          </button>
          <div className="flex items-start justify-between mb-3 gap-4">
            <h3 className="font-semibold text-base leading-snug" style={{ color: 'var(--soul-text)' }}>{fa ? ann.titleFa : ann.title}</h3>
            <span className="text-xs flex-shrink-0 mt-1" style={{ color: 'var(--soul-text-muted)' }}>{fmtDate(ann.publishedAt)}</span>
          </div>
          <p className="text-sm leading-relaxed whitespace-pre-wrap" style={{ color: 'var(--soul-text-muted)' }}>{fa ? ann.bodyFa : ann.body}</p>
          {ann.fileUrl && (
            <div className="mt-5 flex items-center gap-3 p-3 rounded-xl" style={{ background: 'var(--soul-elevated)', border: '1px solid var(--soul-border)' }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ color: 'var(--soul-primary)' }}>
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" />
              </svg>
              <div>
                <p className="text-sm font-medium" style={{ color: 'var(--soul-text)' }}>{ann.fileName}</p>
                <p className="text-xs" style={{ color: 'var(--soul-text-muted)' }}>{fa ? 'فایل ضمیمه' : 'Attached file'}</p>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="animate-fade-in">

      {/* ── Two-column layout: Tasks | Notifications ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">

        {/* ──────────── TASKS (left) ──────────── */}
        <div className="soul-glass rounded-xl overflow-hidden flex flex-col">
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3.5 border-b" style={{ borderColor: 'var(--soul-border)' }}>
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg flex items-center justify-center text-sm" style={{ background: 'rgba(59,130,246,0.12)', color: '#60a5fa' }}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="9 11 12 14 22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>
              </div>
              <h3 className="text-sm font-semibold" style={{ color: 'var(--soul-text)' }}>{fa ? 'تسک‌های من' : 'My Tasks'}</h3>
            </div>
            {activeTasks.length > 0 && (
              <span className="text-[11px] px-2 py-0.5 rounded-full font-bold" style={{ background: 'rgba(59,130,246,0.15)', color: '#60a5fa', border: '1px solid rgba(59,130,246,0.25)' }}>
                {activeTasks.length}
              </span>
            )}
          </div>

          {/* Active task rows */}
          <div className="divide-y flex-1" style={{ borderColor: 'var(--soul-border)' }}>
            {activeTasks.length === 0 ? (
              <div className="px-4 py-10 text-center">
                <p className="text-xl mb-1.5">✅</p>
                <p className="text-xs" style={{ color: 'var(--soul-text-muted)' }}>{fa ? 'همه تسک‌ها انجام شده‌اند' : 'All tasks are complete'}</p>
              </div>
            ) : activeTasks.map(task => (
              <button
                key={task.id}
                onClick={() => setSelectedTaskId(task.id)}
                className="w-full text-left px-4 py-3.5 flex items-center gap-3 group transition-colors"
                style={{ background: 'transparent' }}
                onMouseEnter={e => (e.currentTarget.style.background = 'var(--soul-elevated)')}
                onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
              >
                {/* Type indicator */}
                <div className="w-7 h-7 rounded-lg flex items-center justify-center text-sm flex-shrink-0" style={typeBg(task.type)}>
                  {typeIcon(task.type)}
                </div>
                {/* Content */}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium leading-tight truncate" style={{ color: 'var(--soul-text)' }}>
                    {fa ? task.titleFa : task.title}
                  </p>
                  <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                    <span className="text-[10px] px-1.5 py-px rounded font-medium" style={typeBg(task.type)}>{typeLabel(task.type)}</span>
                    <span className="text-[10px]" style={{ color: 'var(--soul-text-muted)' }}>·</span>
                    <span className="text-[10px] truncate" style={{ color: 'var(--soul-text-muted)' }}>{fa ? task.sourceFa : task.source}</span>
                    {task.sourceRecordId && (
                      <>
                        <span className="text-[10px]" style={{ color: 'var(--soul-text-muted)' }}>·</span>
                        <span className="text-[10px] font-mono" style={{ color: 'var(--soul-text-muted)' }}>{task.sourceRecordId}</span>
                      </>
                    )}
                  </div>
                </div>
                {/* Arrow */}
                <svg
                  width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                  className="flex-shrink-0 opacity-40 group-hover:opacity-100 transition-opacity"
                  style={{ color: 'var(--soul-primary)' }}
                >
                  <path d="M9 18l6-6-6-6" />
                </svg>
              </button>
            ))}
          </div>

          {/* Archive toggle */}
          {completedTasks.length > 0 && (
            <div className="border-t" style={{ borderColor: 'var(--soul-border)' }}>
              <button
                onClick={() => setShowArchive(v => !v)}
                className="w-full flex items-center justify-between px-4 py-3 text-xs transition-colors"
                style={{ color: 'var(--soul-text-muted)' }}
              >
                <span className="flex items-center gap-1.5">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 8v13H3V8"/><path d="M1 3h22v5H1z"/></svg>
                  {fa ? `آرشیو (${completedTasks.length})` : `Archive (${completedTasks.length})`}
                </span>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d={showArchive ? 'M18 15l-6-6-6 6' : 'M6 9l6 6 6-6'} />
                </svg>
              </button>
              {showArchive && (
                <div className="px-4 pb-3 space-y-1.5">
                  {completedTasks.map(task => (
                    <div key={task.id} className="flex items-center gap-3 px-3 py-2.5 rounded-xl opacity-50" style={{ background: 'var(--soul-elevated)' }}>
                      <div className="w-6 h-6 rounded-lg flex items-center justify-center text-xs flex-shrink-0" style={{ background: 'rgba(34,197,94,0.12)', color: '#22c55e' }}>✓</div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs line-through truncate" style={{ color: 'var(--soul-text)' }}>{fa ? task.titleFa : task.title}</p>
                        {task.completedAt && (
                          <p className="text-[10px]" style={{ color: 'var(--soul-text-muted)' }}>{fa ? 'انجام‌شده:' : 'Done:'} {fmtDate(task.completedAt)}</p>
                        )}
                      </div>
                      <span className="text-[10px] px-1.5 py-px rounded font-medium flex-shrink-0" style={{ background: 'rgba(34,197,94,0.12)', color: '#22c55e' }}>
                        {fa ? 'تمام' : 'Done'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* ──────────── NOTIFICATIONS & ONBOARDING (right) ──────────── */}
        <div className="soul-glass rounded-xl overflow-hidden flex flex-col">
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3.5 border-b" style={{ borderColor: 'var(--soul-border)' }}>
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg flex items-center justify-center text-sm" style={{ background: 'rgba(99,102,241,0.12)', color: '#a5b4fc' }}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>
              </div>
              <h3 className="text-sm font-semibold" style={{ color: 'var(--soul-text)' }}>{fa ? 'اطلاعیه‌ها و آنبوردینگ' : 'Notifications & Onboarding'}</h3>
            </div>
            {unread > 0 && (
              <span className="text-[11px] px-2 py-0.5 rounded-full font-bold" style={{ background: 'var(--soul-primary)', color: '#fff' }}>
                {unread} {fa ? 'جدید' : 'new'}
              </span>
            )}
          </div>

          {/* Notification rows */}
          <div className="divide-y flex-1" style={{ borderColor: 'var(--soul-border)' }}>
            {sortedAnn.length === 0 ? (
              <div className="px-4 py-10 text-center">
                <p className="text-xs" style={{ color: 'var(--soul-text-muted)' }}>{fa ? 'پیامی موجود نیست' : 'No messages yet'}</p>
              </div>
            ) : sortedAnn.map(a => {
              const read = isRead(a.id);
              // Derive display type for badge
              const annKind = a.type === 'file' ? 'document'
                : a.createdBy ? 'notification'
                : 'onboarding';
              const kindLabel = annKind === 'document' ? (fa ? 'سند' : 'Document')
                : annKind === 'notification' ? (fa ? 'اطلاعیه' : 'Notification')
                : (fa ? 'آنبوردینگ' : 'Onboarding');
              const kindStyle = annKind === 'document'
                ? { background: 'rgba(245,158,11,0.12)', color: '#fbbf24' }
                : annKind === 'notification'
                ? { background: 'rgba(59,130,246,0.12)', color: '#60a5fa' }
                : { background: 'rgba(99,102,241,0.12)', color: '#a5b4fc' };
              return (
                <button
                  key={a.id}
                  onClick={() => { setSelectedAnn(a.id); if (!read) markAnnouncementRead(a.id, empId); }}
                  className="w-full text-left px-4 py-3.5 flex items-start gap-3 group transition-colors"
                  style={{ background: 'transparent' }}
                  onMouseEnter={e => (e.currentTarget.style.background = 'var(--soul-elevated)')}
                  onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                >
                  {/* Unread dot */}
                  <div className="mt-1.5 flex-shrink-0">
                    <div className="w-2 h-2 rounded-full transition-opacity" style={{ background: 'var(--soul-primary)', opacity: read ? 0 : 1 }} />
                  </div>
                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <p className={`text-sm font-medium leading-tight truncate ${read ? 'opacity-50' : ''}`} style={{ color: 'var(--soul-text)' }}>
                        {fa ? a.titleFa : a.title}
                      </p>
                      <span className="text-[10px] flex-shrink-0 mt-px" style={{ color: 'var(--soul-text-muted)' }}>{fmtDate(a.publishedAt)}</span>
                    </div>
                    <p className="text-xs mt-0.5 truncate" style={{ color: 'var(--soul-text-muted)', opacity: read ? 0.6 : 1 }}>
                      {fa ? a.bodyFa : a.body}
                    </p>
                    <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                      <span className="text-[10px] px-1.5 py-px rounded font-medium" style={kindStyle}>{kindLabel}</span>
                      {a.type === 'file' && a.fileName && (
                        <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-md" style={{ background: 'var(--soul-elevated)', color: 'var(--soul-text-muted)', border: '1px solid var(--soul-border)' }}>
                          <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
                          {a.fileName}
                        </span>
                      )}
                    </div>
                  </div>
                  {/* Arrow */}
                  <svg
                    width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                    className="flex-shrink-0 mt-1 opacity-30 group-hover:opacity-70 transition-opacity"
                    style={{ color: 'var(--soul-text-muted)' }}
                  >
                    <path d="M9 18l6-6-6-6" />
                  </svg>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* ── Task Detail Modal ── */}
      {taskDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={() => { setSelectedTaskId(null); setTaskAction(null); }}>
          <div className="absolute inset-0" style={{ background: 'rgba(0,0,0,0.65)', backdropFilter: 'blur(6px)' }} />
          <div
            className="relative z-10 rounded-2xl w-full max-w-md shadow-2xl overflow-hidden"
            style={{ background: 'var(--soul-elevated)', border: '1px solid var(--soul-border)' }}
            onClick={e => e.stopPropagation()}
          >
            {/* Modal header */}
            <div className="flex items-center justify-between px-5 py-4 border-b" style={{ borderColor: 'var(--soul-border)' }}>
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl flex items-center justify-center text-base" style={typeBg(taskDetail.type)}>
                  {typeIcon(taskDetail.type)}
                </div>
                <div>
                  <p className="text-xs font-medium" style={{ color: 'var(--soul-text-muted)' }}>{typeLabel(taskDetail.type)} · {fa ? taskDetail.sourceFa : taskDetail.source}</p>
                  <p className="text-sm font-bold leading-tight" style={{ color: 'var(--soul-text)' }}>{fa ? taskDetail.titleFa : taskDetail.title}</p>
                </div>
              </div>
              <button onClick={() => { setSelectedTaskId(null); setTaskAction(null); }} className="w-8 h-8 rounded-full flex items-center justify-center text-lg leading-none" style={{ color: 'var(--soul-text-muted)', background: 'var(--soul-surface)' }}>×</button>
            </div>

            {/* Modal body */}
            <div className="p-5 space-y-4">
              {/* Meta row */}
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs" style={{ color: 'var(--soul-text-muted)' }}>
                {taskDetail.sourceRecordId && (
                  <span className="font-mono px-2 py-0.5 rounded" style={{ background: 'var(--soul-surface)', border: '1px solid var(--soul-border)' }}>
                    {taskDetail.sourceRecordId}
                  </span>
                )}
                <span>{fmtDate(taskDetail.createdAt)}</span>
              </div>

              {/* Description */}
              {(fa ? taskDetail.descriptionFa : taskDetail.description) && (
                <p className="text-sm leading-relaxed" style={{ color: 'var(--soul-text-muted)' }}>
                  {fa ? taskDetail.descriptionFa : taskDetail.description}
                </p>
              )}

              {/* Approval context block */}
              {taskDetail.type === 'approval' && taskDetail.approvalContext && !taskAction && (
                <div className="rounded-xl p-4 space-y-3" style={{ background: 'var(--soul-surface)', border: '1px solid var(--soul-border)' }}>
                  <p className="text-xs font-semibold" style={{ color: 'var(--soul-text)' }}>
                    {fa ? 'درخواست پیوند‌شده' : 'Linked Request'}
                  </p>
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-xs px-2.5 py-1.5 rounded-lg font-bold" style={{ background: 'color-mix(in srgb, var(--soul-primary) 12%, transparent)', color: 'var(--soul-primary)' }}>
                      {taskDetail.approvalContext.requestId}
                    </span>
                    <span className="text-xs capitalize" style={{ color: 'var(--soul-text-muted)' }}>
                      {taskDetail.approvalContext.requestType} request
                    </span>
                  </div>
                  <p className="text-xs" style={{ color: 'var(--soul-text-muted)' }}>
                    {fa
                      ? `تأییدکننده: ${taskDetail.approvalContext.approverName}`
                      : `Approver: ${taskDetail.approvalContext.approverName}`}
                  </p>
                  <div className="flex gap-2 pt-1">
                    <button
                      onClick={() => setTaskAction('reject')}
                      className="flex-1 py-2.5 rounded-xl text-xs font-semibold transition-all"
                      style={{ background: 'rgba(239,68,68,0.1)', color: '#f87171', border: '1px solid rgba(239,68,68,0.2)' }}
                    >
                      ✕ {fa ? 'رد درخواست' : 'Reject'}
                    </button>
                    <button
                      onClick={() => setTaskAction('approve')}
                      className="flex-1 py-2.5 rounded-xl text-xs font-semibold transition-all"
                      style={{ background: 'rgba(34,197,94,0.1)', color: '#22c55e', border: '1px solid rgba(34,197,94,0.2)' }}
                    >
                      ✓ {fa ? 'تأیید درخواست' : 'Approve'}
                    </button>
                  </div>
                </div>
              )}

              {/* Action task — employee-completable */}
              {taskDetail.type === 'action' && !taskDetail.approvalContext && !taskAction && (
                <div className="rounded-xl p-4" style={{ background: 'var(--soul-surface)', border: '1px solid var(--soul-border)' }}>
                  <p className="text-xs mb-3" style={{ color: 'var(--soul-text-muted)' }}>
                    {fa
                      ? 'این تسک را پس از انجام کار مورد نظر تکمیل کنید.'
                      : 'Mark this task as done once you have completed the required action.'}
                  </p>
                  <button
                    onClick={() => setTaskAction('complete')}
                    className="w-full py-2.5 rounded-xl text-xs font-semibold transition-all"
                    style={{ background: 'color-mix(in srgb, var(--soul-primary) 12%, transparent)', color: 'var(--soul-primary)', border: '1px solid color-mix(in srgb, var(--soul-primary) 25%, transparent)' }}
                  >
                    ✓ {fa ? taskDetail.actionLabelFa ?? 'انجام شد' : taskDetail.actionLabel ?? 'Mark as Done'}
                  </button>
                </div>
              )}

              {/* Activity / process-based — read-only */}
              {taskDetail.type === 'activity' && (
                <div className="rounded-xl p-4 flex items-start gap-3" style={{ background: 'rgba(99,102,241,0.06)', border: '1px solid rgba(99,102,241,0.15)' }}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#a5b4fc" strokeWidth="2" className="flex-shrink-0 mt-0.5">
                    <circle cx="12" cy="12" r="10"/><path d="M12 8v4"/><path d="M12 16h.01"/>
                  </svg>
                  <p className="text-xs leading-relaxed" style={{ color: '#a5b4fc' }}>
                    {fa
                      ? 'این تسک توسط فرآیند HR کنترل می‌شود. پس از تأیید HR، وضعیت تسک به‌صورت خودکار به‌روز می‌شود.'
                      : 'This task is controlled by an HR process. Its status updates automatically when the source process is confirmed.'}
                  </p>
                </div>
              )}

              {/* Confirm action pane */}
              {taskAction && (
                <div className="rounded-xl p-4 space-y-3" style={{
                  background: taskAction === 'reject' ? 'rgba(239,68,68,0.06)' : taskAction === 'approve' ? 'rgba(34,197,94,0.06)' : 'var(--soul-surface)',
                  border: `1px solid ${taskAction === 'reject' ? 'rgba(239,68,68,0.2)' : taskAction === 'approve' ? 'rgba(34,197,94,0.2)' : 'var(--soul-border)'}`,
                }}>
                  <p className="text-xs font-semibold" style={{ color: 'var(--soul-text)' }}>
                    {taskAction === 'approve'
                      ? (fa ? 'تأیید نهایی درخواست' : 'Confirm Approval')
                      : taskAction === 'reject'
                      ? (fa ? 'رد نهایی درخواست' : 'Confirm Rejection')
                      : (fa ? 'تکمیل تسک' : 'Complete Task')}
                  </p>
                  <p className="text-xs" style={{ color: 'var(--soul-text-muted)' }}>
                    {taskAction === 'approve'
                      ? (fa ? 'تأیید این درخواست در سیستم ثبت می‌شود و تسک به آرشیو منتقل می‌شود.' : 'Approval will be recorded and this task will be archived.')
                      : taskAction === 'reject'
                      ? (fa ? 'رد این درخواست در سیستم ثبت می‌شود.' : 'Rejection will be recorded in the linked request.')
                      : (fa ? 'تسک به آرشیو منتقل می‌شود.' : 'Task will be moved to archive.')}
                  </p>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setTaskAction(null)}
                      className="flex-1 py-2 rounded-xl text-xs font-medium"
                      style={{ background: 'var(--soul-surface)', color: 'var(--soul-text)', border: '1px solid var(--soul-border)' }}
                    >
                      {fa ? 'بازگشت' : 'Cancel'}
                    </button>
                    <button
                      onClick={executeTaskAction}
                      className="flex-1 py-2 rounded-xl text-xs font-bold"
                      style={{
                        background: taskAction === 'reject' ? '#ef4444' : taskAction === 'approve' ? '#22c55e' : 'var(--soul-primary)',
                        color: '#fff',
                      }}
                    >
                      {taskAction === 'approve' ? (fa ? 'تأیید' : 'Approve') : taskAction === 'reject' ? (fa ? 'رد' : 'Reject') : (fa ? 'انجام شد' : 'Done')}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Tab: Work Reports ────────────────────────────────────────────────────────

function WorkReportsTab({ empId }: { empId: string }) {
  const { language } = useApp();
  const fa = language === 'fa';
  const { workReports, addWorkReport } = useData();
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [period, setPeriod] = useState('');
  const [fileName, setFileName] = useState('');
  const myReports = workReports.filter(r => r.employeeId === empId);

  function handleSubmit() {
    if (!title.trim()) return;
    addWorkReport({ employeeId: empId, title: title.trim(), fileName: fileName.trim() || 'report.pdf', fileSize: '—', uploadedAt: new Date().toISOString().split('T')[0], period: period.trim() || 'N/A' });
    setTitle(''); setPeriod(''); setFileName(''); setShowForm(false);
  }

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold" style={{ color: 'var(--soul-text)' }}>{fa ? `${myReports.length} گزارش ثبت‌شده` : `${myReports.length} submitted reports`}</h3>
        <button onClick={() => setShowForm(v => !v)} className="flex items-center gap-2 text-sm px-3 py-1.5 rounded-lg" style={{ background: 'var(--soul-primary)', color: '#fff' }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>
          {fa ? 'ارسال گزارش' : 'Submit Report'}
        </button>
      </div>
      {showForm && (
        <div className="soul-glass rounded-xl p-4 space-y-3 animate-fade-in">
          <h4 className="text-sm font-semibold" style={{ color: 'var(--soul-text)' }}>{fa ? 'گزارش جدید' : 'New Report'}</h4>
          <div><label className="text-xs block mb-1" style={{ color: 'var(--soul-text-muted)' }}>{fa ? 'عنوان گزارش' : 'Report Title'}</label>
            <input value={title} onChange={e => setTitle(e.target.value)} className="w-full px-3 py-2 rounded-lg text-sm border-0 outline-none" style={{ background: 'var(--soul-bg)', color: 'var(--soul-text)' }} placeholder={fa ? 'عنوان را وارد کنید' : 'Enter title'} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="text-xs block mb-1" style={{ color: 'var(--soul-text-muted)' }}>{fa ? 'دوره' : 'Period'}</label>
              <input value={period} onChange={e => setPeriod(e.target.value)} className="w-full px-3 py-2 rounded-lg text-sm border-0 outline-none" style={{ background: 'var(--soul-bg)', color: 'var(--soul-text)' }} placeholder={fa ? 'مثلاً شهریور ۱۴۰۵' : 'e.g. Sep 2026'} /></div>
            <div><label className="text-xs block mb-1" style={{ color: 'var(--soul-text-muted)' }}>{fa ? 'نام فایل' : 'File Name'}</label>
              <input value={fileName} onChange={e => setFileName(e.target.value)} className="w-full px-3 py-2 rounded-lg text-sm border-0 outline-none" style={{ background: 'var(--soul-bg)', color: 'var(--soul-text)' }} placeholder="report.pdf" /></div>
          </div>
          <div className="flex gap-2">
            <button onClick={handleSubmit} className="px-4 py-2 rounded-lg text-sm font-medium" style={{ background: 'var(--soul-primary)', color: '#fff' }}>{fa ? 'ارسال' : 'Submit'}</button>
            <button onClick={() => setShowForm(false)} className="px-4 py-2 rounded-lg text-sm font-medium" style={{ background: 'var(--soul-elevated)', color: 'var(--soul-text)' }}>{fa ? 'لغو' : 'Cancel'}</button>
          </div>
        </div>
      )}
      <div className="space-y-2">
        {myReports.length === 0 && <div className="soul-glass rounded-xl p-8 text-center"><p className="text-sm" style={{ color: 'var(--soul-text-muted)' }}>{fa ? 'هنوز گزارشی ارسال نشده' : 'No reports submitted yet'}</p></div>}
        {[...myReports].reverse().map(r => (
          <div key={r.id} className="soul-glass rounded-xl p-4 flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: 'var(--soul-elevated)' }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ color: 'var(--soul-primary)' }}>
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" />
              </svg>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate" style={{ color: 'var(--soul-text)' }}>{r.title}</p>
              <p className="text-xs" style={{ color: 'var(--soul-text-muted)' }}>{r.period} · {r.fileName}</p>
            </div>
            <span className="text-xs flex-shrink-0" style={{ color: 'var(--soul-text-muted)' }}>{fmtDate(r.uploadedAt)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Tab: Payment History ─────────────────────────────────────────────────────

function PaymentHistoryTab({ empId }: { empId: string }) {
  const { language } = useApp();
  const fa = language === 'fa';
  const { payrollPeriods } = useData();
  const myRows = payrollPeriods.flatMap(p => { const row = p.rows.find(r => r.employeeId === empId); if (!row) return []; return [{ period: p, row }]; });
  const statusStyle = (s: string) => s === 'Paid' ? { background: '#16a34a22', color: '#16a34a' } : s === 'Pending' ? { background: '#d9770622', color: '#d97706' } : { background: '#dc262622', color: '#dc2626' };
  const total = myRows.reduce((sum, { row }) => sum + (row.paymentStatus === 'Paid' ? row.finalAmount : 0), 0);

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="soul-glass rounded-xl p-4 flex items-center justify-between">
        <div>
          <p className="text-xs" style={{ color: 'var(--soul-text-muted)' }}>{fa ? 'مجموع پرداخت‌شده' : 'Total Paid'}</p>
          <p className="text-2xl font-bold" style={{ color: 'var(--soul-text)' }}>{fmt(total)} <span className="text-sm font-normal" style={{ color: 'var(--soul-text-muted)' }}>T</span></p>
        </div>
        <div className="text-right">
          <p className="text-xs" style={{ color: 'var(--soul-text-muted)' }}>{fa ? 'دوره‌های ثبت‌شده' : 'Periods'}</p>
          <p className="text-xl font-bold" style={{ color: 'var(--soul-text)' }}>{myRows.length}</p>
        </div>
      </div>
      <div className="space-y-2">
        {myRows.length === 0 && <div className="soul-glass rounded-xl p-8 text-center"><p className="text-sm" style={{ color: 'var(--soul-text-muted)' }}>{fa ? 'سابقه پرداختی موجود نیست' : 'No payment history found'}</p></div>}
        {myRows.map(({ period, row }) => (
          <div key={period.id} className="soul-glass rounded-xl p-4">
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm font-semibold" style={{ color: 'var(--soul-text)' }}>{period.month} {period.year}</p>
              <span className="text-xs px-2 py-0.5 rounded-full font-medium" style={statusStyle(row.paymentStatus)}>{row.paymentStatus}</span>
            </div>
            <div className="grid grid-cols-4 gap-3 text-xs">
              <div><p style={{ color: 'var(--soul-text-muted)' }}>{fa ? 'حقوق پایه' : 'Base Salary'}</p><p className="font-medium mt-0.5" style={{ color: 'var(--soul-text)' }}>{fmt(row.baseSalary)} T</p></div>
              <div><p style={{ color: 'var(--soul-text-muted)' }}>{fa ? 'پاداش' : 'Bonus'}</p><p className="font-medium mt-0.5" style={{ color: '#16a34a' }}>+{fmt(row.bonus)} T</p></div>
              <div><p style={{ color: 'var(--soul-text-muted)' }}>{fa ? 'کسورات' : 'Deductions'}</p><p className="font-medium mt-0.5" style={{ color: '#dc2626' }}>-{fmt(row.deductions)} T</p></div>
              <div><p style={{ color: 'var(--soul-text-muted)' }}>{fa ? 'مبلغ نهایی' : 'Net Pay'}</p><p className="font-bold mt-0.5" style={{ color: 'var(--soul-primary)' }}>{fmt(row.finalAmount)} T</p></div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Main ESS Workspace ───────────────────────────────────────────────────────

type EssTab = 'profile' | 'inbox' | 'reports' | 'payment';

export default function ESSWorkspace() {
  const { currentUser, language } = useApp();
  const fa = language === 'fa';
  const { employees, updateEmployeeIdentity, announcements, readAnnouncements, employeeTasks } = useData();
  const [wizardDone, setWizardDone] = useState(false);
  const [activeTab, setActiveTab] = useState<EssTab>('inbox');

  const employee = employees.find(e => e.id === currentUser.id) ?? employees.find(e => e.name === currentUser.name);

  if (!employee) {
    return (
      <div className="flex-1 flex items-center justify-center" style={{ color: 'var(--soul-text-muted)' }}>
        <p className="text-sm">{fa ? 'پروفایل کارمندی یافت نشد' : 'No employee profile found for this account'}</p>
      </div>
    );
  }

  const myAnnouncements = announcements.filter(a =>
    !a.targetDepartments || a.targetDepartments.length === 0 || a.targetDepartments.includes(employee.department)
  );
  const unreadCount = myAnnouncements.filter(a => !readAnnouncements[`${employee.id}:${a.id}`]).length;
  const activeTaskCount = employeeTasks.filter(t => t.employeeId === employee.id && t.status === 'Active').length;
  const inboxBadge = unreadCount + activeTaskCount;

  const tabs: { id: EssTab; label: string; labelFa: string; badge?: number }[] = [
    { id: 'profile', label: 'Profile', labelFa: 'پروفایل' },
    { id: 'inbox', label: 'Inbox', labelFa: 'صندوق ورودی', badge: inboxBadge > 0 ? inboxBadge : undefined },
    { id: 'reports', label: 'Work Reports', labelFa: 'گزارش‌کاری' },
    { id: 'payment', label: 'Payment History', labelFa: 'سابقه پرداخت' },
  ];

  return (
    <div className="flex-1 flex flex-col min-h-0" style={{ background: 'var(--soul-bg)' }}>
      {/* Profile Completion Wizard — shown as overlay until done */}
      {!wizardDone && (
        <ProfileWizard
          employee={employee}
          onComplete={(_data) => {
            updateEmployeeIdentity(employee.id, _data.nationalId, _data.phone, _data.accountNumber, _data.sheba);
            setWizardDone(true);
          }}
        />
      )}

      {/* Top bar */}
      <div className="px-6 pt-6 pb-4 flex-shrink-0" style={{ borderBottom: '1px solid var(--soul-border)' }}>
        <div className="flex items-center gap-4 mb-5">
          <Avatar initials={employee.avatar} size="lg" />
          <div>
            <h1 className="text-xl font-bold" style={{ color: 'var(--soul-text)' }}>{employee.name}</h1>
            <p className="text-sm" style={{ color: 'var(--soul-text-muted)' }}>{employee.positionTitle} · {employee.department}</p>
          </div>
          <div className="ml-auto">
            <span className="text-xs px-2 py-1 rounded-full" style={{ background: '#16a34a22', color: '#16a34a' }}>{fa ? 'فعال' : 'Active'}</span>
          </div>
        </div>
        <div className="flex gap-1">
          {tabs.map(t => (
            <button key={t.id} onClick={() => setActiveTab(t.id)}
              className="relative flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium transition-all"
              style={{ background: activeTab === t.id ? 'var(--soul-primary)' : 'transparent', color: activeTab === t.id ? '#fff' : 'var(--soul-text-muted)' }}>
              {fa ? t.labelFa : t.label}
              {t.badge ? <span className="text-xs px-1.5 py-0.5 rounded-full font-bold" style={{ background: activeTab === t.id ? 'rgba(255,255,255,0.25)' : 'var(--soul-primary)', color: '#fff', fontSize: '10px' }}>{t.badge}</span> : null}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-6">
        <div className="max-w-2xl mx-auto">
          {activeTab === 'profile' && <ProfileTab employee={employee} onUpdate={(nid, ph, ba, sh) => updateEmployeeIdentity(employee.id, nid, ph, ba, sh)} />}
          {activeTab === 'inbox' && <NotificationsAndTasksTab employee={employee} />}
          {activeTab === 'reports' && <WorkReportsTab empId={employee.id} />}
          {activeTab === 'payment' && <PaymentHistoryTab empId={employee.id} />}
        </div>
      </div>
    </div>
  );
}
