import { useState, useRef, useCallback } from 'react';
import { useApp } from '../context/AppContext';
import { useData } from '../context/DataContext';
import type { Department, Team, Position, JobPosition } from '../data/orgData';
import { SoulSelect } from '../components/ui/SoulSelect';

// ─── i18n helper ─────────────────────────────────────────────────────────────
const t = (en: string, fa: string, lang: string) => (lang === 'fa' ? fa : en);

// ─── Salary formatter ────────────────────────────────────────────────────────
function fmtSal(n: number, isFa: boolean) {
  return isFa ? n.toLocaleString('en-US') : '$' + n.toLocaleString('en-US');
}

// ─── Design tokens ───────────────────────────────────────────────────────────
const CONNECTOR = '1px solid color-mix(in srgb, var(--soul-text) 14%, transparent)';
const DEPT_COL_PAD = 40; // px each side
const TEAM_COL_PAD = 16; // px each side

// ─── Status ──────────────────────────────────────────────────────────────────
const STATUS_COLOR: Record<Position['status'], string> = {
  Filled: '#16a34a',
  Hiring: '#2563EB',
  Vacant: '#6b7280',
};
const STATUS_LABEL: Record<Position['status'], [string, string]> = {
  Filled: ['Filled', 'پر'],
  Hiring: ['Hiring', 'در جذب'],
  Vacant: ['Vacant', 'خالی'],
};

function StatusDot({ status }: { status: Position['status'] }) {
  return (
    <span
      style={{
        display: 'inline-block',
        width: 7,
        height: 7,
        borderRadius: '50%',
        background: STATUS_COLOR[status],
        flexShrink: 0,
        animation: status === 'Hiring' ? 'pulse 2s infinite' : 'none',
      }}
    />
  );
}

function StatusPill({ status, lang }: { status: Position['status']; lang: string }) {
  const [en, fa] = STATUS_LABEL[status];
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 4,
      padding: '2px 7px', borderRadius: 999, fontSize: 10,
      background: `${STATUS_COLOR[status]}18`,
      color: STATUS_COLOR[status], fontWeight: 500,
    }}>
      <StatusDot status={status} />
      {lang === 'fa' ? fa : en}
    </span>
  );
}

// ─── Tree connector ───────────────────────────────────────────────────────────
// Draws the T-junction branch line above a node.
// isFirst → left arm is blank (no leftward line)
// isLast  → right arm is blank (no rightward line)
function BranchConnector({ isFirst, isLast, height = 40 }: { isFirst: boolean; isLast: boolean; height?: number }) {
  const only = isFirst && isLast;
  return (
    <div style={{ display: 'flex', width: '100%', height }}>
      <div style={{
        flex: 1,
        borderTop: !only && !isFirst ? CONNECTOR : 'none',
        borderRight: CONNECTOR,
      }} />
      <div style={{
        flex: 1,
        borderTop: !only && !isLast ? CONNECTOR : 'none',
      }} />
    </div>
  );
}

function VerticalLine({ height = 40 }: { height?: number }) {
  return <div style={{ width: 1, height, background: 'color-mix(in srgb, var(--soul-text) 14%, transparent)', flexShrink: 0 }} />;
}

// ─── Shared UI primitives ────────────────────────────────────────────────────

function ModalShell({ title, onClose, children, size = 'md' }: {
  title: string; onClose: () => void; children: React.ReactNode; size?: 'sm' | 'md' | 'lg';
}) {
  const maxW = { sm: 380, md: 440, lg: 540 }[size];
  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 60,
      display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16,
      background: 'rgba(0,0,0,0.72)', backdropFilter: 'blur(12px)',
    }} onClick={onClose}>
      <div style={{
        width: '100%', maxWidth: maxW,
        background: 'var(--soul-card)', border: '1px solid var(--soul-border)',
        borderRadius: 20, padding: 24, boxShadow: '0 32px 64px rgba(0,0,0,0.4)',
      }} onClick={e => e.stopPropagation()}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
          <span style={{ fontSize: 14, fontWeight: 600, color: 'var(--soul-text)' }}>{title}</span>
          <button onClick={onClose} style={{ fontSize: 14, color: 'var(--soul-text-muted)', opacity: 0.5, cursor: 'pointer', background: 'none', border: 'none' }}>✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}

function Field({ label, children, error }: { label: string; children: React.ReactNode; error?: string }) {
  return (
    <div style={{ marginBottom: 14 }}>
      <div style={{ fontSize: 11, fontWeight: 500, color: 'var(--soul-text-muted)', marginBottom: 6 }}>{label}</div>
      {children}
      {error && <div style={{ fontSize: 11, color: '#dc2626', marginTop: 4 }}>{error}</div>}
    </div>
  );
}

function NInput({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <input value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder}
      style={{
        width: '100%', padding: '8px 12px', borderRadius: 10, fontSize: 13,
        background: 'var(--soul-elevated)', border: '1px solid var(--soul-border)',
        color: 'var(--soul-text)', outline: 'none', boxSizing: 'border-box',
      }} />
  );
}

function NSelect({ value, onChange, options }: { value: string; onChange: (v: string) => void; options: { value: string; label: string; labelFa?: string }[] }) {
  return <SoulSelect value={value} onChange={onChange} options={options} />;
}

function Btn({ onClick, variant = 'ghost', small, disabled, children, block }: {
  onClick?: () => void; variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  small?: boolean; disabled?: boolean; children: React.ReactNode; block?: boolean;
}) {
  const px = small ? 10 : 14; const py = small ? 5 : 8;
  const fs = small ? 11 : 13;
  const bg: Record<string, string> = {
    primary: 'var(--soul-primary)', secondary: 'var(--soul-elevated)', danger: 'rgba(220,38,38,0.1)', ghost: 'transparent',
  };
  const cl: Record<string, string> = {
    primary: '#fff', secondary: 'var(--soul-text)', danger: '#dc2626', ghost: 'var(--soul-text-muted)',
  };
  const bd: Record<string, string> = {
    primary: 'none', secondary: '1px solid var(--soul-border)', danger: '1px solid rgba(220,38,38,0.3)', ghost: 'none',
  };
  return (
    <button onClick={onClick} disabled={disabled}
      style={{
        display: 'inline-flex', alignItems: 'center', gap: 4, padding: `${py}px ${px}px`,
        borderRadius: 9, fontSize: fs, fontWeight: 500, cursor: 'pointer',
        background: bg[variant], color: cl[variant], border: bd[variant],
        width: block ? '100%' : undefined, justifyContent: block ? 'center' : undefined,
        opacity: disabled ? 0.4 : 1,
      }}>
      {children}
    </button>
  );
}

function ConfirmDialog({ title, message, confirmLabel = 'Confirm', onConfirm, onCancel, danger = true, lang = 'en' }: {
  title: string; message: string; confirmLabel?: string; onConfirm: () => void; onCancel: () => void; danger?: boolean; lang?: string;
}) {
  return (
    <ModalShell title={title} onClose={onCancel} size="sm">
      <p style={{ fontSize: 13, color: 'var(--soul-text-muted)', marginBottom: 20, lineHeight: 1.5 }}>{message}</p>
      <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
        <Btn onClick={onCancel} variant="secondary">{t('Cancel', 'لغو', lang)}</Btn>
        <Btn onClick={onConfirm} variant={danger ? 'danger' : 'primary'}>{confirmLabel}</Btn>
      </div>
    </ModalShell>
  );
}

// ─── Modals ───────────────────────────────────────────────────────────────────

function DeptModal({ lang, initial, onSave, onClose }: {
  lang: string; initial?: { name: string; nameFa: string }; onSave: (n: string, nFa: string) => void; onClose: () => void;
}) {
  const [name, setName] = useState(initial?.name ?? '');
  const [err, setErr] = useState('');
  const isEdit = !!initial;
  return (
    <ModalShell title={t(isEdit ? 'Edit Department' : 'Add Department', isEdit ? 'ویرایش دپارتمان' : 'افزودن دپارتمان', lang)} onClose={onClose}>
      <Field label={t('Department Name', 'نام دپارتمان', lang)} error={err}>
        <NInput value={name} onChange={v => { setName(v); setErr(''); }} placeholder={t('e.g. Engineering', 'مثلاً: مهندسی', lang)} />
      </Field>
      <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 4 }}>
        <Btn onClick={onClose} variant="secondary">{t('Cancel', 'لغو', lang)}</Btn>
        <Btn onClick={() => {
          if (!name.trim()) { setErr(t('Required', 'الزامی', lang)); return; }
          onSave(name.trim(), name.trim()); onClose();
        }} variant="primary">{t(isEdit ? 'Save' : 'Add', isEdit ? 'ذخیره' : 'افزودن', lang)}</Btn>
      </div>
    </ModalShell>
  );
}

function TeamModal({ lang, initial, deptName, onSave, onClose }: {
  lang: string; initial?: { name: string; nameFa: string }; deptName: string; onSave: (n: string, nFa: string) => void; onClose: () => void;
}) {
  const [name, setName] = useState(initial?.name ?? '');
  const [err, setErr] = useState('');
  const isEdit = !!initial;
  return (
    <ModalShell title={t(isEdit ? 'Edit Team' : `Add Team — ${deptName}`, isEdit ? 'ویرایش تیم' : `افزودن تیم — ${deptName}`, lang)} onClose={onClose}>
      <Field label={t('Team Name', 'نام تیم', lang)} error={err}>
        <NInput value={name} onChange={v => { setName(v); setErr(''); }} placeholder={t('e.g. Frontend', 'مثلاً: فرانت‌اند', lang)} />
      </Field>
      <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 4 }}>
        <Btn onClick={onClose} variant="secondary">{t('Cancel', 'لغو', lang)}</Btn>
        <Btn onClick={() => {
          if (!name.trim()) { setErr(t('Required', 'الزامی', lang)); return; }
          onSave(name.trim(), name.trim()); onClose();
        }} variant="primary">{t(isEdit ? 'Save' : 'Add Team', isEdit ? 'ذخیره' : 'افزودن تیم', lang)}</Btn>
      </div>
    </ModalShell>
  );
}

function PositionModal({ lang, initial, contextLabel, onSave, onClose }: {
  lang: string; initial?: { title: string; titleFa: string }; contextLabel: string; onSave: (title: string, titleFa: string) => void; onClose: () => void;
}) {
  const [title, setTitle] = useState(initial?.title ?? '');
  const [err, setErr] = useState('');
  const isEdit = !!initial;
  return (
    <ModalShell title={t(isEdit ? 'Edit Position' : `Add Position — ${contextLabel}`, isEdit ? 'ویرایش جایگاه' : `افزودن جایگاه — ${contextLabel}`, lang)} onClose={onClose}>
      <Field label={t('Position Title', 'عنوان جایگاه', lang)} error={err}>
        <NInput value={title} onChange={v => { setTitle(v); setErr(''); }} placeholder={t('e.g. Senior Engineer', 'مثلاً: مهندس ارشد', lang)} />
      </Field>
      <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 4 }}>
        <Btn onClick={onClose} variant="secondary">{t('Cancel', 'لغو', lang)}</Btn>
        <Btn onClick={() => {
          if (!title.trim()) { setErr(t('Required', 'الزامی', lang)); return; }
          onSave(title.trim(), title.trim()); onClose();
        }} variant="primary">{t(isEdit ? 'Save' : 'Add', isEdit ? 'ذخیره' : 'افزودن', lang)}</Btn>
      </div>
    </ModalShell>
  );
}

// ─── Job Position Modal ───────────────────────────────────────────────────────

const DEGREE_OPTIONS: { value: string; en: string; fa: string }[] = [
  { value: 'Diploma', en: 'Diploma', fa: 'دیپلم' },
  { value: 'Associate', en: 'Associate', fa: 'کاردانی' },
  { value: 'Bachelor', en: 'Bachelor', fa: 'کارشناسی' },
  { value: 'Master', en: 'Master', fa: 'کارشناسی ارشد' },
  { value: 'PhD', en: 'PhD', fa: 'دکترا' },
];
const EXP_OPTIONS = [0, 1, 2, 3, 5, 7, 10];

function JobPositionModal({ lang, position, contextLabel, onSave, onClose }: {
  lang: string; position: Position; contextLabel: string;
  onSave: (jp: JobPosition) => void; onClose: () => void;
}) {
  const jp = position.jobPosition;
  const [jpTitle, setJpTitle] = useState(jp?.title ?? position.title);
  const [salaryMin, setSalaryMin] = useState(jp?.salaryMin?.toString() ?? '');
  const [salaryMax, setSalaryMax] = useState(jp?.salaryMax?.toString() ?? '');
  const [expMin, setExpMin] = useState(jp?.experienceMin?.toString() ?? '');
  const [ageMin, setAgeMin] = useState(jp?.ageMin?.toString() ?? '');
  const [ageMax, setAgeMax] = useState(jp?.ageMax?.toString() ?? '');
  const [degree, setDegree] = useState(jp?.educationDegree ?? '');
  const [fieldOfStudy, setFieldOfStudy] = useState(jp?.fieldOfStudy ?? '');
  const [skillInput, setSkillInput] = useState('');
  const [skills, setSkills] = useState<string[]>(jp?.keySkills ?? []);

  function addSkill() {
    const s = skillInput.trim();
    if (s && !skills.includes(s)) setSkills(prev => [...prev, s]);
    setSkillInput('');
  }

  function save() {
    onSave({
      title: jpTitle.trim() || position.title,
      titleFa: jpTitle.trim() || position.titleFa,
      salaryMin: salaryMin ? parseInt(salaryMin) : undefined,
      salaryMax: salaryMax ? parseInt(salaryMax) : undefined,
      experienceMin: expMin !== '' ? parseInt(expMin) : undefined,
      ageMin: ageMin ? parseInt(ageMin) : undefined,
      ageMax: ageMax ? parseInt(ageMax) : undefined,
      educationDegree: degree || undefined,
      fieldOfStudy: fieldOfStudy || undefined,
      fieldOfStudyFa: fieldOfStudy || undefined,
      keySkills: skills,
      updatedAt: new Date().toISOString().split('T')[0],
    });
    onClose();
  }

  const label = (en: string, fa: string) => lang === 'fa' ? fa : en;

  return (
    <ModalShell title={label(`Job Position — ${contextLabel}`, `نیازمندی شغلی — ${contextLabel}`)} onClose={onClose} size="lg">
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14, maxHeight: '65vh', overflowY: 'auto', paddingRight: 4 }}>

        {/* Title */}
        <Field label={label('Position Title', 'عنوان شغلی')}>
          <NInput value={jpTitle} onChange={v => { setJpTitle(v); }} placeholder={label('e.g. Senior Engineer', 'مثلاً: مهندس ارشد')} />
        </Field>

        {/* Salary */}
        <div style={{ display: 'flex', gap: 8 }}>
          <div style={{ flex: 1 }}><Field label={label('Min Salary ($)', 'حداقل حقوق')}>
            <NInput value={salaryMin} onChange={setSalaryMin} placeholder="e.g. 3000" />
          </Field></div>
          <div style={{ flex: 1 }}><Field label={label('Max Salary ($)', 'حداکثر حقوق')}>
            <NInput value={salaryMax} onChange={setSalaryMax} placeholder="e.g. 6000" />
          </Field></div>
        </div>

        {/* Experience */}
        <Field label={label('Min Experience (years)', 'حداقل سابقه کار (سال)')}>
          <NSelect value={expMin} onChange={setExpMin} options={[
            { value: '', label: label('Not specified', 'مشخص نشده') },
            ...EXP_OPTIONS.map(v => ({ value: String(v), label: v === 0 ? label('No experience required', 'بدون تجربه') : `${v}+ ${label('years', 'سال')}` })),
          ]} />
        </Field>

        {/* Age */}
        <div style={{ display: 'flex', gap: 8 }}>
          <div style={{ flex: 1 }}><Field label={label('Min Age', 'حداقل سن')}>
            <NInput value={ageMin} onChange={setAgeMin} placeholder="e.g. 22" />
          </Field></div>
          <div style={{ flex: 1 }}><Field label={label('Max Age', 'حداکثر سن')}>
            <NInput value={ageMax} onChange={setAgeMax} placeholder="e.g. 40" />
          </Field></div>
        </div>

        {/* Education */}
        <Field label={label('Min Education Degree', 'حداقل مدرک تحصیلی')}>
          <NSelect value={degree} onChange={setDegree} options={[
            { value: '', label: label('Not specified', 'مشخص نشده') },
            ...DEGREE_OPTIONS.map(d => ({ value: d.value, label: label(d.en, d.fa) })),
          ]} />
        </Field>
        <Field label={label('Field of Study', 'رشته تحصیلی')}>
          <NInput value={fieldOfStudy} onChange={setFieldOfStudy} placeholder={label('e.g. Computer Science', 'مثلاً: علوم کامپیوتر')} />
        </Field>

        {/* Key Skills */}
        <Field label={label('Key Skills', 'مهارت‌های کلیدی')}>
          <div style={{ display: 'flex', gap: 6 }}>
            <NInput value={skillInput} onChange={setSkillInput} placeholder={label('e.g. Figma', 'مثلاً: Figma')} />
            <Btn onClick={addSkill} variant="secondary">{label('Add', 'افزودن')}</Btn>
          </div>
          {skills.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
              {skills.map(sk => (
                <span key={sk} style={{
                  display: 'inline-flex', alignItems: 'center', gap: 5,
                  padding: '3px 8px', borderRadius: 6, fontSize: 11,
                  background: 'var(--soul-primary-subtle)', color: 'var(--soul-primary)',
                }}>
                  {sk}
                  <button onClick={() => setSkills(prev => prev.filter(s => s !== sk))}
                    style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'inherit', fontSize: 11, lineHeight: 1, padding: 0 }}>×</button>
                </span>
              ))}
            </div>
          )}
        </Field>
      </div>

      <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 16 }}>
        <Btn onClick={onClose} variant="secondary">{label('Cancel', 'لغو')}</Btn>
        <Btn onClick={save} variant="primary">{label('Save Job Position', 'ذخیره نیازمندی شغلی')}</Btn>
      </div>
    </ModalShell>
  );
}

// ─── Hiring Modal ─────────────────────────────────────────────────────────────

function HiringModal({ lang, position, reason, onSave, onClose, onEditJobPosition }: {
  lang: string; position: Position; reason: 'New Position' | 'Replacement';
  onSave: (priority: 'High' | 'Medium' | 'Low') => void;
  onEditJobPosition: () => void;
  onClose: () => void;
}) {
  const [priority, setPriority] = useState<'High' | 'Medium' | 'Low'>('Medium');
  const posTitle = lang === 'fa' ? position.titleFa : position.title;
  const jp = position.jobPosition;
  const hasJP = !!(jp?.salaryMin);
  const label = (en: string, fa: string) => lang === 'fa' ? fa : en;

  return (
    <ModalShell title={reason === 'New Position'
      ? label(`Start Hiring: ${posTitle}`, `شروع جذب: ${posTitle}`)
      : label(`Request Replacement: ${posTitle}`, `درخواست جایگزینی: ${posTitle}`)} onClose={onClose} size="md">

      {/* Job Position summary */}
      <div style={{
        padding: '10px 12px', borderRadius: 10, marginBottom: 14,
        background: 'var(--soul-elevated)', border: '1px solid var(--soul-border)',
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
          <span style={{ fontSize: 10, fontWeight: 600, color: 'var(--soul-text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
            {label('Job Position (Snapshot)', 'نیازمندی شغلی (خلاصه)')}
          </span>
          <button onClick={onEditJobPosition} style={{ fontSize: 10, color: 'var(--soul-primary)', background: 'none', border: 'none', cursor: 'pointer' }}>
            {label('Edit', 'ویرایش')}
          </button>
        </div>
        {jp ? (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '3px 12px' }}>
            {jp.salaryMin != null && <span style={{ fontSize: 11, color: 'var(--soul-text-muted)' }}>{label('Salary', 'حقوق')}: <strong style={{ color: 'var(--soul-text)' }}>{lang === 'fa' ? `${jp.salaryMin.toLocaleString()} – ${jp.salaryMax?.toLocaleString()}` : `$${jp.salaryMin.toLocaleString()} – $${jp.salaryMax?.toLocaleString()}`}</strong></span>}
            {jp.experienceMin != null && <span style={{ fontSize: 11, color: 'var(--soul-text-muted)' }}>{label('Exp.', 'سابقه')}: <strong style={{ color: 'var(--soul-text)' }}>{jp.experienceMin}+ {label('yrs', 'سال')}</strong></span>}
            {jp.educationDegree && <span style={{ fontSize: 11, color: 'var(--soul-text-muted)' }}>{label('Edu.', 'تحصیل')}: <strong style={{ color: 'var(--soul-text)' }}>{jp.educationDegree}</strong></span>}
            {jp.keySkills?.length > 0 && <span style={{ fontSize: 11, color: 'var(--soul-text-muted)', gridColumn: '1/-1' }}>{label('Skills', 'مهارت‌ها')}: <strong style={{ color: 'var(--soul-text)' }}>{jp.keySkills.join(', ')}</strong></span>}
          </div>
        ) : (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 11, color: '#f59e0b' }}>⚠ {label('Job Position not filled in. Recommended before hiring.', 'نیازمندی شغلی تکمیل نشده. پیشنهاد می‌شود قبل از جذب تکمیل شود.')}</span>
          </div>
        )}
      </div>

      <Field label={label('Priority', 'اولویت')}>
        <NSelect value={priority} onChange={v => setPriority(v as 'High' | 'Medium' | 'Low')} options={[
          { value: 'High', label: label('High', 'بالا') },
          { value: 'Medium', label: label('Medium', 'متوسط') },
          { value: 'Low', label: label('Low', 'پایین') },
        ]} />
      </Field>
      <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 4 }}>
        <Btn onClick={onClose} variant="secondary">{label('Cancel', 'لغو')}</Btn>
        <Btn onClick={() => { onSave(priority); onClose(); }} variant="primary">
          {reason === 'New Position' ? label('Start Hiring', 'شروع جذب') : label('Request Replacement', 'درخواست جایگزینی')}
        </Btn>
      </div>
    </ModalShell>
  );
}

// ─── Cancel Hiring with Reason Modal ─────────────────────────────────────────

function CancelHiringReasonModal({ lang, position, onConfirm, onClose }: {
  lang: string; position: Position; onConfirm: (reason: string) => void; onClose: () => void;
}) {
  const [reason, setReason] = useState('');
  const posTitle = lang === 'fa' ? position.titleFa : position.title;
  const label = (en: string, fa: string) => lang === 'fa' ? fa : en;
  return (
    <ModalShell title={label(`Cancel Hiring — ${posTitle}`, `لغو جذب — ${posTitle}`)} onClose={onClose} size="sm">
      <p style={{ fontSize: 12, color: 'var(--soul-text-muted)', marginBottom: 14, lineHeight: 1.5 }}>
        {label(
          'The matching Talent Acquisition card will be locked/stopped. Please provide a reason.',
          'کارت متناظر در Talent Acquisition قفل/متوقف خواهد شد. لطفاً دلیل لغو را وارد کنید.',
        )}
      </p>
      <Field label={label('Cancellation Reason', 'دلیل لغو')}>
        <NInput
          value={reason}
          onChange={setReason}
          placeholder={label('e.g. Cancelled by management', 'مثلاً: لغو شده از مدیریت')}
        />
      </Field>
      <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 4 }}>
        <Btn onClick={onClose} variant="secondary">{label('Back', 'بازگشت')}</Btn>
        <Btn
          onClick={() => { onConfirm(reason.trim() || label('Cancelled by management', 'لغو شده از مدیریت')); onClose(); }}
          variant="danger"
        >
          {label('Cancel Hiring', 'لغو جذب')}
        </Btn>
      </div>
    </ModalShell>
  );
}

// ─── Employee Profile Modal ────────────────────────────────────────────────────

function EmployeeProfileModal({ emp, lang, onClose }: {
  emp: import('../data/hrData').Employee; lang: string; onClose: () => void;
}) {
  const label = (en: string, fa: string) => lang === 'fa' ? fa : en;
  const initials = emp.avatar || emp.name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
  return (
    <ModalShell title={label('Employee Profile', 'پروفایل کارمند')} onClose={onClose} size="md">
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {/* Avatar + name */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '12px 14px', borderRadius: 12, background: 'var(--soul-elevated)' }}>
          <div style={{
            width: 52, height: 52, borderRadius: '50%', flexShrink: 0,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            background: 'linear-gradient(135deg, var(--soul-primary), #7c3aed)',
            fontSize: 16, fontWeight: 800, color: '#fff',
          }}>{initials}</div>
          <div>
            <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--soul-text)' }}>{lang === 'fa' ? emp.nameFa : emp.name}</div>
            {emp.resumeSummary && (
              <div style={{ fontSize: 11, color: 'var(--soul-text-muted)', marginTop: 3, lineHeight: 1.5 }}>{emp.resumeSummary}</div>
            )}
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2px 0' }}>
          {[
            { label: label('Email', 'ایمیل'), value: emp.email },
            { label: label('Phone', 'تلفن'), value: emp.phone },
            { label: label('National ID', 'کد ملی'), value: emp.nationalId },
            { label: label('Contract', 'نوع قرارداد'), value: emp.contractType },
            { label: label('Salary', 'حقوق'), value: emp.salary ? (lang === 'fa' ? emp.salary.toLocaleString() : `$${emp.salary.toLocaleString()}`) : '—' },
            { label: label('Department', 'دپارتمان'), value: lang === 'fa' ? emp.departmentFa : emp.department },
          ].map((row, i) => (
            <div key={i} style={{ padding: '7px 0', borderBottom: '1px solid var(--soul-border)', paddingRight: i % 2 === 0 ? 16 : 0 }}>
              <div style={{ fontSize: 10, color: 'var(--soul-text-muted)', marginBottom: 2 }}>{row.label}</div>
              <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--soul-text)' }}>{row.value || '—'}</div>
            </div>
          ))}
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 4 }}>
          <Btn onClick={onClose} variant="secondary">{label('Close', 'بستن')}</Btn>
        </div>
      </div>
    </ModalShell>
  );
}

// ─── Select Employee Modal ─────────────────────────────────────────────────────

function SelectEmployeeModal({ lang, position, employees, canViewProfile, onSelect, onClose }: {
  lang: string; position: Position;
  employees: import('../data/hrData').Employee[];
  canViewProfile: boolean;
  onSelect: (empId: string) => void;
  onClose: () => void;
}) {
  const [search, setSearch] = useState('');
  const [profileEmp, setProfileEmp] = useState<import('../data/hrData').Employee | null>(null);
  const [confirming, setConfirming] = useState<string | null>(null); // empId being confirmed
  const label = (en: string, fa: string) => lang === 'fa' ? fa : en;

  const inactive = employees.filter(e => e.status === 'Inactive');
  const filtered = search
    ? inactive.filter(e =>
        e.name.toLowerCase().includes(search.toLowerCase()) ||
        e.nameFa.includes(search) ||
        e.email.toLowerCase().includes(search.toLowerCase()) ||
        (lang === 'fa' ? e.departmentFa : e.department).toLowerCase().includes(search.toLowerCase())
      )
    : inactive;

  const posTitle = lang === 'fa' ? position.titleFa : position.title;

  if (profileEmp) {
    return <EmployeeProfileModal emp={profileEmp} lang={lang} onClose={() => setProfileEmp(null)} />;
  }

  if (confirming) {
    const emp = employees.find(e => e.id === confirming);
    return (
      <ModalShell title={label('Confirm Assignment', 'تأیید تخصیص')} onClose={() => setConfirming(null)} size="sm">
        <p style={{ fontSize: 13, color: 'var(--soul-text-muted)', marginBottom: 20, lineHeight: 1.6 }}>
          {label(
            `Assign "${emp?.name}" to the position "${posTitle}"? The employee will become Active and the position will be marked as Filled.`,
            `آیا "${emp?.nameFa}" به جایگاه "${posTitle}" تخصیص داده شود؟ وضعیت کارمند Active و جایگاه Filled خواهد شد.`,
          )}
        </p>
        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
          <Btn onClick={() => setConfirming(null)} variant="secondary">{label('Back', 'بازگشت')}</Btn>
          <Btn onClick={() => { onSelect(confirming); onClose(); }} variant="primary">{label('Confirm', 'تأیید')}</Btn>
        </div>
      </ModalShell>
    );
  }

  return (
    <ModalShell title={label(`Select Employee — ${posTitle}`, `انتخاب کارمند — ${posTitle}`)} onClose={onClose} size="md">
      {/* Search */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '7px 10px', borderRadius: 10, background: 'var(--soul-elevated)', border: '1px solid var(--soul-border)', marginBottom: 14 }}>
        <svg width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2" style={{ color: 'var(--soul-text-muted)', flexShrink: 0 }}>
          <circle cx="5.5" cy="5.5" r="4.5"/><path d="M9 9l2.5 2.5"/>
        </svg>
        <input
          value={search} onChange={e => setSearch(e.target.value)}
          placeholder={label('Search by name, department…', 'جستجو بر اساس نام، دپارتمان…')}
          style={{ background: 'transparent', border: 'none', outline: 'none', fontSize: 12, color: 'var(--soul-text)', flex: 1 }}
        />
        {search && <button onClick={() => setSearch('')} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--soul-text-muted)', fontSize: 13 }}>×</button>}
      </div>

      {/* Info bar */}
      <div style={{ fontSize: 11, color: 'var(--soul-text-muted)', marginBottom: 10 }}>
        {label(`${filtered.length} inactive employee(s) available`, `${filtered.length} کارمند Inactive قابل انتخاب`)}
      </div>

      {/* List */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 320, overflowY: 'auto' }}>
        {filtered.length === 0 && (
          <div style={{ textAlign: 'center', padding: '32px 0', color: 'var(--soul-text-muted)', fontSize: 12 }}>
            {label('No inactive employees found.', 'کارمند Inactive یافت نشد.')}
          </div>
        )}
        {filtered.map(emp => {
          const initials = emp.avatar || emp.name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
          const deptDisplay = lang === 'fa' ? emp.departmentFa : emp.department;
          return (
            <div key={emp.id} style={{
              display: 'flex', alignItems: 'center', gap: 12, padding: '10px 12px',
              borderRadius: 12, background: 'var(--soul-elevated)', border: '1px solid var(--soul-border)',
            }}>
              <div style={{
                width: 36, height: 36, borderRadius: '50%', flexShrink: 0,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                background: 'linear-gradient(135deg, #374151, #1f2937)',
                fontSize: 12, fontWeight: 700, color: '#fff',
              }}>{initials}</div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--soul-text)' }}>
                  {lang === 'fa' ? emp.nameFa : emp.name}
                </div>
                {deptDisplay && (
                  <div style={{ fontSize: 11, color: 'var(--soul-text-muted)' }}>{deptDisplay}</div>
                )}
                {emp.resumeSummary && (
                  <div style={{ fontSize: 10, color: 'var(--soul-text-muted)', marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {emp.resumeSummary}
                  </div>
                )}
              </div>
              <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                {canViewProfile && (
                  <button onClick={() => setProfileEmp(emp)} style={{
                    padding: '5px 10px', borderRadius: 7, fontSize: 11, fontWeight: 500,
                    background: 'var(--soul-elevated)', border: '1px solid var(--soul-border)',
                    cursor: 'pointer', color: 'var(--soul-text-muted)',
                  }}>
                    {label('View Profile', 'پروفایل')}
                  </button>
                )}
                <button onClick={() => setConfirming(emp.id)} style={{
                  padding: '5px 12px', borderRadius: 7, fontSize: 11, fontWeight: 600,
                  background: 'var(--soul-primary)', border: 'none',
                  cursor: 'pointer', color: '#fff',
                }}>
                  {label('Select', 'انتخاب')}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 14 }}>
        <Btn onClick={onClose} variant="secondary">{label('Cancel', 'لغو')}</Btn>
      </div>
    </ModalShell>
  );
}

// ─── Detail panel ─────────────────────────────────────────────────────────────

function InfoRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div style={{ display: 'flex', gap: 8, padding: '7px 0', borderBottom: '1px solid var(--soul-border)' }}>
      <span style={{ fontSize: 11, color: 'var(--soul-text-muted)', width: 100, flexShrink: 0, paddingTop: 1 }}>{label}</span>
      <span style={{ fontSize: 11, color: 'var(--soul-text)', flex: 1 }}>{value}</span>
    </div>
  );
}

function PositionDetailPanel({ posId, lang, dir, canOperate, canEdit, onStartHiring, onRequestReplacement, onTerminate, onCancelHiring, onSelectEmployee, onEditJobPosition, onClose }: {
  posId: string; lang: string; dir: string; canOperate: boolean; canEdit: boolean;
  onStartHiring: (pos: Position) => void; onRequestReplacement: (pos: Position) => void;
  onTerminate: (pos: Position) => void; onCancelHiring: (pos: Position) => void;
  onSelectEmployee: (pos: Position) => void;
  onEditJobPosition: (pos: Position) => void;
  onClose: () => void;
}) {
  const { findPositionContext, ceoPosition } = useData();
  const [tab, setTab] = useState<'overview' | 'jobposition' | 'note'>('overview');
  let position: Position | null = null;
  let deptName = ''; let teamName = '';
  if (posId === ceoPosition.id) { position = ceoPosition; }
  else {
    const ctx = findPositionContext(posId);
    if (ctx) { position = ctx.position; deptName = lang === 'fa' ? ctx.dept.nameFa : ctx.dept.name; teamName = lang === 'fa' ? ctx.team.nameFa : ctx.team.name; }
  }
  if (!position) return null;
  const title = lang === 'fa' ? position.titleFa : position.title;
  const empName = lang === 'fa' ? position.employeeNameFa : position.employeeName;
  const initials = empName ? empName.split(' ').map((w: string) => w[0]).join('').slice(0, 2).toUpperCase() : title.slice(0, 2).toUpperCase();
  const { status } = position;
  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 40, pointerEvents: 'none' }}>
      <div style={{ position: 'absolute', inset: 0, pointerEvents: 'auto' }} onClick={onClose} />
      <div style={{
        position: 'absolute', top: 12, bottom: 12, width: 300,
        [dir === 'rtl' ? 'left' : 'right']: 12,
        display: 'flex', flexDirection: 'column',
        background: 'var(--soul-card)', border: '1px solid var(--soul-border)',
        borderRadius: 20, overflow: 'hidden', backdropFilter: 'blur(20px)',
        boxShadow: '0 24px 48px rgba(0,0,0,0.35)', pointerEvents: 'auto',
      }}>
        {/* header */}
        <div style={{ padding: '18px 18px 14px', borderBottom: '1px solid var(--soul-border)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
            <div style={{
              width: 44, height: 44, borderRadius: 14, display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontWeight: 700, fontSize: 13, color: status === 'Filled' ? '#fff' : 'var(--soul-text-muted)',
              background: status === 'Filled' ? 'linear-gradient(135deg,var(--soul-primary),#7c3aed)' : status === 'Hiring' ? '#2563eb18' : 'var(--soul-elevated)',
              border: status !== 'Filled' ? `1.5px dashed ${status === 'Hiring' ? '#2563eb' : 'var(--soul-border)'}` : 'none',
            }}>{status === 'Filled' ? initials : status === 'Hiring' ? '⟳' : '○'}</div>
            <button onClick={onClose} style={{ fontSize: 14, color: 'var(--soul-text-muted)', opacity: 0.5, cursor: 'pointer', background: 'none', border: 'none', alignSelf: 'flex-start' }}>✕</button>
          </div>
          <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--soul-text)', marginBottom: 2 }}>{title}</div>
          {empName && <div style={{ fontSize: 11, color: 'var(--soul-text-muted)', marginBottom: 6 }}>{empName}</div>}
          {(deptName || teamName) && <div style={{ fontSize: 11, color: 'var(--soul-text-muted)', marginBottom: 6 }}>{[deptName, teamName].filter(Boolean).join(' · ')}</div>}
          <StatusPill status={status} lang={lang} />
        </div>
        {/* tabs */}
        <div style={{ display: 'flex', borderBottom: '1px solid var(--soul-border)' }}>
          {(['overview', 'jobposition', 'note'] as const).map(tb => {
            const labels: Record<string, string> = { overview: t('Overview', 'اطلاعات', lang), jobposition: t('Job Position', 'نیازمندی شغلی', lang), note: t('Note', 'یادداشت', lang) };
            return (
              <button key={tb} onClick={() => setTab(tb)} style={{
                flex: 1, padding: '9px 0', fontSize: 11, fontWeight: 500, cursor: 'pointer', background: 'none', border: 'none',
                color: tab === tb ? 'var(--soul-primary)' : 'var(--soul-text-muted)',
                borderBottom: `2px solid ${tab === tb ? 'var(--soul-primary)' : 'transparent'}`,
              }}>
                {labels[tb]}
              </button>
            );
          })}
        </div>
        <div style={{ flex: 1, overflowY: 'auto', padding: 18 }}>
          {tab === 'overview' && (
            <>
              <InfoRow label={t('Status', 'وضعیت', lang)} value={<StatusPill status={status} lang={lang} />} />
              {deptName && <InfoRow label={t('Department', 'دپارتمان', lang)} value={deptName} />}
              {teamName && <InfoRow label={t('Team', 'تیم', lang)} value={teamName} />}
              {empName && (
                <>
                  <InfoRow label={t('Employee', 'کارمند', lang)} value={
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <div style={{
                        width: 24, height: 24, borderRadius: '50%',
                        background: 'var(--soul-primary)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: 10, fontWeight: 700, color: '#fff', flexShrink: 0,
                      }}>
                        {empName.split(' ').map((w: string) => w[0]).slice(0, 2).join('')}
                      </div>
                      <span style={{ fontSize: 12, color: 'var(--soul-text)' }}>{empName}</span>
                    </div>
                  } />
                  <div style={{ marginTop: 12 }}>
                    <Btn variant="secondary" small onClick={() => {}}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" />
                          <circle cx="12" cy="7" r="4" />
                        </svg>
                        {t('View Profile', 'مشاهده پروفایل', lang)}
                      </span>
                    </Btn>
                  </div>
                </>
              )}
            </>
          )}
          {tab === 'jobposition' && (() => {
            const jp = position!.jobPosition;
            if (!jp) return (
              <div style={{ textAlign: 'center', paddingTop: 32 }}>
                <p style={{ fontSize: 11, color: 'var(--soul-text-muted)', marginBottom: 12 }}>{t('No Job Position data.', 'نیازمندی شغلی تکمیل نشده.', lang)}</p>
                {canEdit && <Btn onClick={() => onEditJobPosition(position!)} variant="primary" small>{t('Define Job Position', 'تعریف نیازمندی شغلی', lang)}</Btn>}
              </div>
            );
            const label = (en: string, fa: string) => t(en, fa, lang);
            return (
              <div style={{ fontSize: 11 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                  <span style={{ fontSize: 10, fontWeight: 600, color: 'var(--soul-text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{t('Source: Job Position', 'منبع: نیازمندی شغلی', lang)}</span>
                  {canEdit && <button onClick={() => onEditJobPosition(position!)} style={{ fontSize: 10, color: 'var(--soul-primary)', background: 'none', border: 'none', cursor: 'pointer' }}>{label('Edit', 'ویرایش')}</button>}
                </div>
                <InfoRow label={label('Title', 'عنوان')} value={lang === 'fa' ? jp.titleFa : jp.title} />
                {jp.salaryMin != null && <InfoRow label={label('Salary', 'حقوق')} value={lang === 'fa' ? `${jp.salaryMin.toLocaleString()} – ${jp.salaryMax?.toLocaleString() ?? '?'}` : `$${jp.salaryMin.toLocaleString()} – $${jp.salaryMax?.toLocaleString() ?? '?'}`} />}
                {jp.experienceMin != null && <InfoRow label={label('Experience', 'سابقه')} value={`${jp.experienceMin}+ ${label('years', 'سال')}`} />}
                {(jp.ageMin != null || jp.ageMax != null) && <InfoRow label={label('Age', 'سن')} value={`${jp.ageMin ?? '?'} – ${jp.ageMax ?? '?'}`} />}
                {jp.educationDegree && <InfoRow label={label('Degree', 'مدرک')} value={jp.educationDegree} />}
                {jp.fieldOfStudy && <InfoRow label={label('Field', 'رشته')} value={lang === 'fa' ? (jp.fieldOfStudyFa ?? jp.fieldOfStudy) : jp.fieldOfStudy} />}
                {jp.keySkills?.length > 0 && (
                  <div style={{ padding: '7px 0', borderBottom: '1px solid var(--soul-border)' }}>
                    <span style={{ fontSize: 11, color: 'var(--soul-text-muted)', display: 'block', marginBottom: 6 }}>{label('Key Skills', 'مهارت‌ها')}</span>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                      {jp.keySkills.map(sk => (
                        <span key={sk} style={{ fontSize: 10, padding: '2px 7px', borderRadius: 5, background: 'var(--soul-primary-subtle)', color: 'var(--soul-primary)' }}>{sk}</span>
                      ))}
                    </div>
                  </div>
                )}
                {jp.updatedAt && <p style={{ fontSize: 10, color: 'var(--soul-text-muted)', marginTop: 10 }}>{label('Updated', 'بروزرسانی')}: {jp.updatedAt} {jp.updatedBy ? `· ${jp.updatedBy}` : ''}</p>}
              </div>
            );
          })()}
          {tab === 'note' && (position!.note
            ? <p style={{ fontSize: 12, lineHeight: 1.6, color: 'var(--soul-text)' }}>{position!.note}</p>
            : <p style={{ fontSize: 11, color: 'var(--soul-text-muted)', textAlign: 'center', paddingTop: 32 }}>{t('No notes.', 'یادداشتی ثبت نشده.', lang)}</p>
          )}
        </div>
        {canOperate && (
          <div style={{ padding: '12px 14px', borderTop: '1px solid var(--soul-border)', display: 'flex', flexDirection: 'column', gap: 6 }}>
            {status === 'Vacant' && <>
              <Btn onClick={() => onStartHiring(position!)} variant="primary" block>{t('Start Hiring', 'شروع جذب', lang)}</Btn>
              <Btn onClick={() => onSelectEmployee(position!)} variant="secondary" block>
                <span style={{ display: 'flex', alignItems: 'center', gap: 5, justifyContent: 'center' }}>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/>
                  </svg>
                  {t('Select Employee', 'انتخاب کارمند موجود', lang)}
                </span>
              </Btn>
            </>}
            {status === 'Filled' && <>
              <Btn onClick={() => onRequestReplacement(position!)} variant="secondary" block>{t('Request Replacement', 'درخواست جایگزینی', lang)}</Btn>
              <Btn onClick={() => onTerminate(position!)} variant="danger" block>{t('Terminate Employee', 'اخراج کارمند', lang)}</Btn>
            </>}
            {status === 'Hiring' && <>
              <Btn onClick={() => onSelectEmployee(position!)} variant="secondary" block>
                <span style={{ display: 'flex', alignItems: 'center', gap: 5, justifyContent: 'center' }}>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/>
                  </svg>
                  {t('Select Employee', 'انتخاب کارمند موجود', lang)}
                </span>
              </Btn>
              <Btn onClick={() => onCancelHiring(position!)} variant="danger" block>{t('Cancel Hiring', 'لغو جذب', lang)}</Btn>
            </>}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── LEVEL 3: Employee / Person Node ─────────────────────────────────────────

function EmployeeNode({ position, lang, selected, highlighted, canEdit, canOperate,
  onSelect, onEdit, onDelete, onStartHiring, onRequestReplacement, onTerminate, onCancelHiring, onSelectEmployee,
}: {
  position: Position; lang: string; selected: boolean; highlighted: boolean;
  canEdit: boolean; canOperate: boolean;
  onSelect: () => void; onEdit: () => void; onDelete?: () => void;
  onStartHiring: () => void; onRequestReplacement: () => void;
  onTerminate: () => void; onCancelHiring: () => void; onSelectEmployee: () => void;
}) {
  const [menu, setMenu] = useState(false);
  const { status } = position;
  const title = lang === 'fa' ? position.titleFa : position.title;
  const name = lang === 'fa' ? position.employeeNameFa : position.employeeName;
  const initials = name ? name.split(' ').map((w: string) => w[0]).join('').slice(0, 2).toUpperCase() : title.slice(0, 2).toUpperCase();

  const menuItems: { label: string; onClick: () => void; danger?: boolean }[] = [];
  if (canOperate) {
    if (status === 'Vacant') {
      menuItems.push({ label: t('Start Hiring', 'شروع جذب', lang), onClick: () => { setMenu(false); onStartHiring(); } });
      menuItems.push({ label: t('Select Employee', 'انتخاب کارمند موجود', lang), onClick: () => { setMenu(false); onSelectEmployee(); } });
    }
    if (status === 'Filled') {
      menuItems.push({ label: t('Request Replacement', 'درخواست جایگزینی', lang), onClick: () => { setMenu(false); onRequestReplacement(); } });
      menuItems.push({ label: t('Terminate', 'اخراج', lang), onClick: () => { setMenu(false); onTerminate(); }, danger: true });
    }
    if (status === 'Hiring') {
      menuItems.push({ label: t('Select Employee', 'انتخاب کارمند موجود', lang), onClick: () => { setMenu(false); onSelectEmployee(); } });
      menuItems.push({ label: t('Cancel Hiring', 'لغو جذب', lang), onClick: () => { setMenu(false); onCancelHiring(); }, danger: true });
    }
  }
  if (canEdit) {
    menuItems.push({ label: t('Edit', 'ویرایش', lang), onClick: () => { setMenu(false); onEdit(); } });
    if (onDelete && status === 'Vacant') menuItems.push({ label: t('Delete', 'حذف', lang), onClick: () => { setMenu(false); onDelete(); }, danger: true });
  }

  return (
    <div
      onClick={onSelect}
      style={{
        display: 'flex', alignItems: 'center', gap: 8,
        padding: '8px 10px', borderRadius: 12, cursor: 'pointer',
        background: selected
          ? 'color-mix(in srgb, var(--soul-primary) 12%, var(--soul-elevated))'
          : highlighted
          ? 'color-mix(in srgb, #f59e0b 12%, var(--soul-elevated))'
          : 'var(--soul-elevated)',
        border: `1px solid ${selected ? 'var(--soul-primary)' : highlighted ? '#f59e0b50' : 'var(--soul-border)'}`,
        boxShadow: selected ? '0 0 0 2px color-mix(in srgb, var(--soul-primary) 20%, transparent)' : 'none',
        position: 'relative', minWidth: 0,
      }}
    >
      {/* Avatar */}
      {status === 'Filled' ? (
        <div style={{
          width: 30, height: 30, borderRadius: '50%', flexShrink: 0,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 11, fontWeight: 700, color: '#fff',
          background: 'linear-gradient(135deg, #374151, #1f2937)',
        }}>{initials}</div>
      ) : (
        <div style={{
          width: 30, height: 30, borderRadius: '50%', flexShrink: 0,
          display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12,
          background: status === 'Hiring' ? '#2563eb10' : 'var(--soul-bg)',
          border: `1.5px dashed ${status === 'Hiring' ? '#2563eb' : 'var(--soul-border)'}`,
          color: status === 'Hiring' ? '#2563eb' : 'var(--soul-text-muted)',
        }}>{status === 'Hiring' ? '⟳' : '+'}</div>
      )}

      {/* Text */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 11, fontWeight: 500, color: 'var(--soul-text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{title}</div>
        <div style={{ fontSize: 10, color: 'var(--soul-text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {name || (status === 'Hiring' ? t('Hiring…', 'جذب…', lang) : t('Vacant', 'خالی', lang))}
        </div>
      </div>

      <StatusDot status={status} />

      {/* Kebab */}
      {menuItems.length > 0 && (
        <div style={{ position: 'relative', flexShrink: 0 }} onClick={e => e.stopPropagation()}>
          <button onClick={() => setMenu(o => !o)} style={{
            width: 20, height: 20, borderRadius: 5, border: 'none', cursor: 'pointer',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 12, background: 'transparent', color: 'var(--soul-text-muted)',
          }}>⋮</button>
          {menu && (
            <div style={{
              position: 'absolute', top: '100%', right: 0, zIndex: 30, minWidth: 170,
              background: 'var(--soul-card)', border: '1px solid var(--soul-border)',
              borderRadius: 12, padding: '4px 0', boxShadow: '0 16px 32px rgba(0,0,0,0.3)',
            }}>
              {menuItems.map((item, i) => (
                <button key={i} onClick={item.onClick} style={{
                  display: 'block', width: '100%', padding: '7px 12px', fontSize: 11,
                  textAlign: 'start', background: 'none', border: 'none', cursor: 'pointer',
                  color: item.danger ? '#dc2626' : 'var(--soul-text)',
                }}>{item.label}</button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ─── LEVEL 2: Team Node ───────────────────────────────────────────────────────
// Standalone card — NOT embedded inside DeptNode

const TEAM_NODE_WIDTH = 260;

function TeamNode({ team, lang, selected, canEdit, canOperate, collapsed, onToggleCollapse,
  selectedPosId, searchTerm, onSelectPos, onEditTeam, onDeleteTeam, onAddPosition,
  onEditPos, onDeletePos, onStartHiring, onRequestReplacement, onTerminate, onCancelHiring, onSelectEmployee,
}: {
  team: Team; lang: string; selected: boolean; canEdit: boolean; canOperate: boolean;
  collapsed: boolean; onToggleCollapse: () => void;
  selectedPosId: string | null; searchTerm: string;
  onSelectPos: (id: string) => void;
  onEditTeam: () => void; onDeleteTeam: () => void; onAddPosition: () => void;
  onEditPos: (posId: string) => void; onDeletePos: (posId: string) => void;
  onStartHiring: (pos: Position) => void; onRequestReplacement: (pos: Position) => void;
  onTerminate: (pos: Position) => void; onCancelHiring: (pos: Position) => void; onSelectEmployee: (pos: Position) => void;
}) {
  const name = lang === 'fa' ? team.nameFa : team.name;
  const mgrPos = team.managerPosition;
  const mgrName = lang === 'fa' ? mgrPos.employeeNameFa : mgrPos.employeeName;
  const mgrTitle = lang === 'fa' ? mgrPos.titleFa : mgrPos.title;
  const mgrInitials = mgrName ? mgrName.split(' ').map((w: string) => w[0]).join('').slice(0, 2).toUpperCase() : mgrTitle.slice(0, 2).toUpperCase();
  const totalMembers = 1 + team.positions.length;
  const filledMembers = [mgrPos, ...team.positions].filter(p => p.status === 'Filled').length;

  function posMatch(pos: Position) {
    if (!searchTerm) return false;
    const q = searchTerm.toLowerCase();
    return pos.title.toLowerCase().includes(q) || pos.titleFa.includes(q) ||
      (pos.employeeName ?? '').toLowerCase().includes(q) || (pos.employeeNameFa ?? '').includes(q);
  }

  function empNodeProps(pos: Position) {
    return {
      position: pos, lang, canEdit, canOperate,
      selected: selectedPosId === pos.id,
      highlighted: !!searchTerm && posMatch(pos),
      onSelect: () => onSelectPos(pos.id),
      onEdit: () => onEditPos(pos.id),
      onDelete: () => onDeletePos(pos.id),
      onStartHiring: () => onStartHiring(pos),
      onRequestReplacement: () => onRequestReplacement(pos),
      onTerminate: () => onTerminate(pos),
      onCancelHiring: () => onCancelHiring(pos),
      onSelectEmployee: () => onSelectEmployee(pos),
    };
  }

  return (
    <div style={{
      width: TEAM_NODE_WIDTH, borderRadius: 18, overflow: 'hidden',
      background: 'var(--soul-card)',
      border: `1px solid ${selected ? 'var(--soul-primary)' : 'var(--soul-border)'}`,
      boxShadow: selected
        ? '0 0 0 2px color-mix(in srgb, var(--soul-primary) 20%, transparent), 0 8px 24px rgba(0,0,0,0.18)'
        : '0 4px 16px rgba(0,0,0,0.14)',
    }}>
      {/* ── Team header ── */}
      <div style={{
        padding: '10px 12px 8px',
        background: 'color-mix(in srgb, var(--soul-text) 2%, var(--soul-elevated))',
        borderBottom: '1px solid var(--soul-border)',
        display: 'flex', alignItems: 'flex-start', gap: 8,
      }}>
        {/* Team badge */}
        <div style={{
          flexShrink: 0, marginTop: 2,
          background: 'color-mix(in srgb, var(--soul-primary) 12%, transparent)',
          borderRadius: 7, padding: '3px 6px',
          fontSize: 9, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase',
          color: 'var(--soul-primary)',
        }}>
          {t('Team', 'تیم', lang)}
        </div>

        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--soul-text)', marginBottom: 2 }}>{name}</div>
          <div style={{ fontSize: 10, color: 'var(--soul-text-muted)' }}>
            {filledMembers}/{totalMembers} {t('members', 'نفر', lang)}
          </div>
        </div>

        {/* Controls */}
        <div style={{ display: 'flex', gap: 2, flexShrink: 0, alignItems: 'center' }}>
          {canEdit && (
            <>
              <button onClick={onEditTeam} title={t('Edit', 'ویرایش', lang)} style={{
                width: 22, height: 22, borderRadius: 6, border: 'none', cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                background: 'transparent', color: 'var(--soul-text-muted)', opacity: 0.5,
              }}>
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/>
                </svg>
              </button>
              <button onClick={onDeleteTeam} title={t('Delete', 'حذف', lang)} style={{
                width: 22, height: 22, borderRadius: 6, border: 'none', cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                background: 'transparent', color: '#dc2626', opacity: 0.45,
              }}>
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a1 1 0 011-1h4a1 1 0 011 1v2"/>
                </svg>
              </button>
            </>
          )}
          <button onClick={onToggleCollapse} style={{
            width: 22, height: 22, borderRadius: 6, border: 'none', cursor: 'pointer',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            background: 'transparent', color: 'var(--soul-text-muted)', fontSize: 10,
            transform: collapsed ? 'rotate(-90deg)' : 'none', transition: 'transform 0.2s',
          }}>▾</button>
        </div>
      </div>

      {/* ── Team Manager (inside the card, prominent) ── */}
      <div style={{ padding: '8px 10px', borderBottom: '1px solid var(--soul-border)', background: 'color-mix(in srgb, var(--soul-primary) 3%, transparent)' }}>
        <div style={{ fontSize: 9, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--soul-text-muted)', marginBottom: 5 }}>
          {t('Team Lead', 'سرپرست تیم', lang)}
        </div>
        <EmployeeNode {...empNodeProps(mgrPos)} />
      </div>

      {/* ── Member positions (collapsed = hide) ── */}
      {!collapsed && (
        <div style={{ padding: '8px 10px', display: 'flex', flexDirection: 'column', gap: 5 }}>
          {team.positions.length === 0 && !canEdit ? (
            <div style={{ fontSize: 11, color: 'var(--soul-text-muted)', textAlign: 'center', padding: '8px 0' }}>
              {t('No positions', 'جایگاهی وجود ندارد', lang)}
            </div>
          ) : (
            team.positions.map(pos => <EmployeeNode key={pos.id} {...empNodeProps(pos)} />)
          )}
          {canEdit && (
            <button onClick={onAddPosition} style={{
              marginTop: 2, padding: '6px 0', borderRadius: 10, fontSize: 11, cursor: 'pointer', fontWeight: 500,
              color: 'var(--soul-primary)', background: 'color-mix(in srgb, var(--soul-primary) 5%, transparent)',
              border: `1px dashed color-mix(in srgb, var(--soul-primary) 30%, transparent)`,
            }}>
              + {t('Add Position', 'افزودن جایگاه', lang)}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

// TeamColumn: TeamNode + branch connector above it
function TeamColumn({ team, isFirst, isLast, lang, canEdit, canOperate,
  teamCollapsed, onToggleTeam, selectedPosId, searchTerm,
  onSelectPos, onEditTeam, onDeleteTeam, onAddPos, onEditPos, onDeletePos,
  onStartHiring, onRequestReplacement, onTerminate, onCancelHiring, onSelectEmployee,
}: {
  team: Team; isFirst: boolean; isLast: boolean; lang: string; canEdit: boolean; canOperate: boolean;
  teamCollapsed: boolean; onToggleTeam: () => void;
  selectedPosId: string | null; searchTerm: string;
  onSelectPos: (id: string) => void;
  onEditTeam: () => void; onDeleteTeam: () => void; onAddPos: () => void;
  onEditPos: (posId: string) => void; onDeletePos: (posId: string) => void;
  onStartHiring: (pos: Position) => void; onRequestReplacement: (pos: Position) => void;
  onTerminate: (pos: Position) => void; onCancelHiring: (pos: Position) => void; onSelectEmployee: (pos: Position) => void;
}) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: `0 ${TEAM_COL_PAD}px` }}>
      <BranchConnector isFirst={isFirst} isLast={isLast} height={32} />
      <TeamNode
        team={team} lang={lang} selected={false} canEdit={canEdit} canOperate={canOperate}
        collapsed={teamCollapsed} onToggleCollapse={onToggleTeam}
        selectedPosId={selectedPosId} searchTerm={searchTerm}
        onSelectPos={onSelectPos} onEditTeam={onEditTeam} onDeleteTeam={onDeleteTeam} onAddPosition={onAddPos}
        onEditPos={onEditPos} onDeletePos={onDeletePos}
        onStartHiring={onStartHiring} onRequestReplacement={onRequestReplacement}
        onTerminate={onTerminate} onCancelHiring={onCancelHiring} onSelectEmployee={onSelectEmployee}
      />
    </div>
  );
}

// ─── LEVEL 1: Department Node ─────────────────────────────────────────────────
// Large standalone card — NOT a wrapper containing team nodes

const DEPT_NODE_WIDTH = 340;

function DeptNode({ dept, lang, canEdit, canOperate, selectedPosId, searchTerm,
  onSelectPos, onEditDept, onDeleteDept, onAddTeam,
  onEditPos, onDeletePos, onStartHiring, onRequestReplacement, onTerminate, onCancelHiring, onSelectEmployee,
  collapsed, onToggleCollapse,
}: {
  dept: Department; lang: string; canEdit: boolean; canOperate: boolean;
  selectedPosId: string | null; searchTerm: string;
  onSelectPos: (id: string) => void;
  onEditDept: () => void; onDeleteDept: () => void; onAddTeam: () => void;
  onEditPos: (posId: string) => void; onDeletePos: (posId: string) => void;
  onStartHiring: (pos: Position) => void; onRequestReplacement: (pos: Position) => void;
  onTerminate: (pos: Position) => void; onCancelHiring: (pos: Position) => void; onSelectEmployee: (pos: Position) => void;
  collapsed: boolean; onToggleCollapse: () => void;
}) {
  const name = lang === 'fa' ? dept.nameFa : dept.name;
  const mgrPos = dept.managerPosition;
  const mgrName = lang === 'fa' ? mgrPos.employeeNameFa : mgrPos.employeeName;
  const mgrTitle = lang === 'fa' ? mgrPos.titleFa : mgrPos.title;

  const allPositions = [dept.managerPosition, ...dept.teams.flatMap(tm => [tm.managerPosition, ...tm.positions])];
  const filledCount = allPositions.filter(p => p.status === 'Filled').length;
  const totalCount = allPositions.length;
  const vacantCount = allPositions.filter(p => p.status === 'Vacant').length;
  const hiringCount = allPositions.filter(p => p.status === 'Hiring').length;

  function mgrNodeProps() {
    return {
      position: mgrPos, lang, canEdit, canOperate,
      selected: selectedPosId === mgrPos.id,
      highlighted: !!searchTerm && (
        mgrPos.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (mgrPos.employeeName ?? '').toLowerCase().includes(searchTerm.toLowerCase())
      ),
      onSelect: () => onSelectPos(mgrPos.id),
      onEdit: () => onEditPos(mgrPos.id),
      onStartHiring: () => onStartHiring(mgrPos),
      onRequestReplacement: () => onRequestReplacement(mgrPos),
      onTerminate: () => onTerminate(mgrPos),
      onCancelHiring: () => onCancelHiring(mgrPos),
      onSelectEmployee: () => onSelectEmployee(mgrPos),
    };
  }

  return (
    <div style={{
      width: DEPT_NODE_WIDTH, borderRadius: 22, overflow: 'hidden',
      background: 'var(--soul-elevated)',
      border: '1px solid var(--soul-border)',
      borderLeft: '3px solid var(--soul-primary)',
      boxShadow: '0 8px 32px rgba(0,0,0,0.2)',
    }}>
      {/* ── Dept header ── */}
      <div style={{
        padding: '14px 16px 12px',
        background: 'color-mix(in srgb, var(--soul-primary) 5%, var(--soul-elevated))',
        borderBottom: '1px solid var(--soul-border)',
      }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
          {/* Dept icon */}
          <div style={{
            width: 36, height: 36, borderRadius: 12, flexShrink: 0,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            background: 'color-mix(in srgb, var(--soul-primary) 15%, transparent)',
            color: 'var(--soul-primary)',
          }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/>
              <polyline points="9 22 9 12 15 12 15 22"/>
            </svg>
          </div>

          <div style={{ flex: 1, minWidth: 0 }}>
            {/* DEPARTMENT label */}
            <div style={{ fontSize: 9, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--soul-primary)', marginBottom: 3 }}>
              {t('Department', 'دپارتمان', lang)}
            </div>
            {/* Dept name */}
            <div style={{ fontSize: 16, fontWeight: 800, color: 'var(--soul-text)', lineHeight: 1.2, marginBottom: 3 }}>{name}</div>
            {/* Manager name */}
            {mgrName && (
              <div style={{ fontSize: 11, color: 'var(--soul-text-muted)' }}>
                {t('Head:', 'مدیر:', lang)} {mgrName} · {mgrTitle}
              </div>
            )}
          </div>

          {/* Action controls */}
          <div style={{ display: 'flex', gap: 3, flexShrink: 0, alignItems: 'center' }}>
            {canEdit && (
              <>
                <button onClick={onEditDept} style={{
                  width: 26, height: 26, borderRadius: 8, border: 'none', cursor: 'pointer',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  background: 'var(--soul-elevated)', color: 'var(--soul-text-muted)', opacity: 0.6,
                }}>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/>
                  </svg>
                </button>
                <button onClick={onDeleteDept} style={{
                  width: 26, height: 26, borderRadius: 8, border: 'none', cursor: 'pointer',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  background: 'rgba(220,38,38,0.1)', color: '#dc2626', opacity: 0.7,
                }}>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a1 1 0 011-1h4a1 1 0 011 1v2"/>
                  </svg>
                </button>
              </>
            )}
            <button onClick={onToggleCollapse} style={{
              width: 26, height: 26, borderRadius: 8, border: '1px solid var(--soul-border)', cursor: 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              background: 'color-mix(in srgb, var(--soul-primary) 10%, transparent)', color: 'var(--soul-primary)',
              fontSize: 11, transform: collapsed ? 'rotate(-90deg)' : 'none', transition: 'transform 0.2s',
            }}>▾</button>
          </div>
        </div>

        {/* Stats row */}
        <div style={{ display: 'flex', gap: 12, marginTop: 10, paddingTop: 10, borderTop: '1px solid var(--soul-border)' }}>
          <span style={{ fontSize: 10, color: 'var(--soul-text-muted)' }}>
            <span style={{ fontWeight: 700, color: 'var(--soul-text)', marginRight: 2 }}>{dept.teams.length}</span>
            {t('teams', 'تیم', lang)}
          </span>
          <span style={{ fontSize: 10, color: 'var(--soul-text-muted)' }}>
            <span style={{ fontWeight: 700, color: 'var(--soul-text)', marginRight: 2 }}>{filledCount}/{totalCount}</span>
            {t('filled', 'پر', lang)}
          </span>
          {vacantCount > 0 && (
            <span style={{ fontSize: 10, color: '#d97706' }}>
              <span style={{ fontWeight: 700, marginRight: 2 }}>{vacantCount}</span>
              {t('vacant', 'خالی', lang)}
            </span>
          )}
          {hiringCount > 0 && (
            <span style={{ fontSize: 10, color: '#2563EB' }}>
              <span style={{ fontWeight: 700, marginRight: 2 }}>{hiringCount}</span>
              {t('hiring', 'در جذب', lang)}
            </span>
          )}
        </div>
      </div>

      {/* ── Dept Manager position ── */}
      <div style={{ padding: '10px 12px', borderBottom: '1px solid var(--soul-border)', background: 'color-mix(in srgb, var(--soul-primary) 3%, transparent)' }}>
        <div style={{ fontSize: 9, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--soul-text-muted)', marginBottom: 6 }}>
          {t('Department Head', 'مدیر دپارتمان', lang)}
        </div>
        <EmployeeNode {...mgrNodeProps()} />
      </div>

      {/* ── Add team button (visible even when collapsed) ── */}
      {canEdit && (
        <div style={{ padding: '8px 12px', borderTop: collapsed ? 'none' : 'none' }}>
          <button onClick={onAddTeam} style={{
            width: '100%', padding: '7px 0', borderRadius: 10, fontSize: 11, cursor: 'pointer', fontWeight: 500,
            color: 'var(--soul-primary)', background: 'color-mix(in srgb, var(--soul-primary) 5%, transparent)',
            border: `1px dashed color-mix(in srgb, var(--soul-primary) 30%, transparent)`,
          }}>
            + {t('Add Team', 'افزودن تیم', lang)}
          </button>
        </div>
      )}
    </div>
  );
}

// DeptColumn: DeptNode + branch connector above + TeamColumns below
function DeptColumn({ dept, isFirst, isLast, lang, canEdit, canOperate,
  deptCollapsed, onToggleDept, teamCollapsedMap, onToggleTeam,
  selectedPosId, searchTerm, onSelectPos,
  onEditDept, onDeleteDept, onAddTeam, onEditTeam, onDeleteTeam, onAddPos,
  onEditPos, onDeletePos, onStartHiring, onRequestReplacement, onTerminate, onCancelHiring, onSelectEmployee,
}: {
  dept: Department; isFirst: boolean; isLast: boolean; lang: string; canEdit: boolean; canOperate: boolean;
  deptCollapsed: boolean; onToggleDept: () => void;
  teamCollapsedMap: Record<string, boolean>; onToggleTeam: (teamId: string) => void;
  selectedPosId: string | null; searchTerm: string; onSelectPos: (id: string) => void;
  onEditDept: () => void; onDeleteDept: () => void; onAddTeam: () => void;
  onEditTeam: (teamId: string) => void; onDeleteTeam: (teamId: string) => void; onAddPos: (teamId: string) => void;
  onEditPos: (posId: string) => void; onDeletePos: (posId: string) => void;
  onStartHiring: (pos: Position) => void; onRequestReplacement: (pos: Position) => void;
  onTerminate: (pos: Position) => void; onCancelHiring: (pos: Position) => void; onSelectEmployee: (pos: Position) => void;
}) {
  const teams = dept.teams;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: `0 ${DEPT_COL_PAD}px` }}>
      {/* Branch connector to CEO above */}
      <BranchConnector isFirst={isFirst} isLast={isLast} height={48} />

      {/* DeptNode */}
      <DeptNode
        dept={dept} lang={lang} canEdit={canEdit} canOperate={canOperate}
        selectedPosId={selectedPosId} searchTerm={searchTerm} onSelectPos={onSelectPos}
        onEditDept={onEditDept} onDeleteDept={onDeleteDept} onAddTeam={onAddTeam}
        onEditPos={onEditPos} onDeletePos={onDeletePos}
        onStartHiring={onStartHiring} onRequestReplacement={onRequestReplacement}
        onTerminate={onTerminate} onCancelHiring={onCancelHiring} onSelectEmployee={onSelectEmployee}
        collapsed={deptCollapsed} onToggleCollapse={onToggleDept}
      />

      {/* Team level: vertical line + team row */}
      {!deptCollapsed && teams.length > 0 && (
        <>
          <VerticalLine height={40} />
          {/* Team row — horizontal flex, NO gap (padding is on each TeamColumn) */}
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 0 }}>
            {teams.map((team, i) => (
              <TeamColumn
                key={team.id}
                team={team}
                isFirst={i === 0}
                isLast={i === teams.length - 1}
                lang={lang}
                canEdit={canEdit}
                canOperate={canOperate}
                teamCollapsed={teamCollapsedMap[team.id] ?? false}
                onToggleTeam={() => onToggleTeam(team.id)}
                selectedPosId={selectedPosId}
                searchTerm={searchTerm}
                onSelectPos={onSelectPos}
                onEditTeam={() => onEditTeam(team.id)}
                onDeleteTeam={() => onDeleteTeam(team.id)}
                onAddPos={() => onAddPos(team.id)}
                onEditPos={onEditPos}
                onDeletePos={onDeletePos}
                onStartHiring={onStartHiring}
                onRequestReplacement={onRequestReplacement}
                onTerminate={onTerminate}
                onCancelHiring={onCancelHiring}
                onSelectEmployee={onSelectEmployee}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

// ─── CEO Node ─────────────────────────────────────────────────────────────────

function CEONode({ position, lang, selected, onSelect }: {
  position: Position; lang: string; selected: boolean; onSelect: () => void;
}) {
  const title = lang === 'fa' ? position.titleFa : position.title;
  const name = lang === 'fa' ? position.employeeNameFa : position.employeeName;
  const initials = name ? name.split(' ').map((w: string) => w[0]).join('').slice(0, 2).toUpperCase() : 'CEO';
  return (
    <div
      onClick={onSelect}
      style={{
        display: 'inline-flex', alignItems: 'center', gap: 14, cursor: 'pointer',
        padding: '14px 22px', borderRadius: 22,
        background: 'linear-gradient(135deg, var(--soul-primary) 0%, #7c3aed 100%)',
        boxShadow: selected
          ? '0 0 0 3px rgba(37,99,235,0.4), 0 12px 40px rgba(37,99,235,0.4)'
          : '0 8px 32px rgba(37,99,235,0.35)',
        outline: selected ? '2px solid rgba(255,255,255,0.6)' : 'none',
        outlineOffset: 2,
      }}
    >
      <div style={{
        width: 48, height: 48, borderRadius: '50%', flexShrink: 0,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontWeight: 800, fontSize: 15, color: '#fff',
        background: 'rgba(255,255,255,0.2)',
        border: '2px solid rgba(255,255,255,0.3)',
      }}>{initials}</div>
      <div>
        <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.7)', marginBottom: 4, display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ padding: '2px 6px', borderRadius: 5, background: 'rgba(255,255,255,0.15)' }}>
            {t('CEO', 'مدیرعامل', lang)}
          </span>
        </div>
        <div style={{ fontSize: 15, fontWeight: 800, color: '#fff', lineHeight: 1.2 }}>{title}</div>
        {name && <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.72)', marginTop: 2 }}>{name}</div>}
      </div>
    </div>
  );
}

// ─── Zoom controls ────────────────────────────────────────────────────────────

function ZoomControls({ zoom, onZoomIn, onZoomOut, onFit }: {
  zoom: number; onZoomIn: () => void; onZoomOut: () => void; onFit: () => void;
}) {
  const btnStyle: React.CSSProperties = {
    width: 32, height: 32, borderRadius: 9, border: 'none', cursor: 'pointer',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    background: 'transparent', color: 'var(--soul-text-muted)',
  };
  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 2, padding: '4px 6px', borderRadius: 14,
      background: 'var(--soul-card)', border: '1px solid var(--soul-border)',
      boxShadow: '0 8px 24px rgba(0,0,0,0.22)',
    }}>
      <button onClick={onZoomOut} style={btnStyle} title="Zoom out">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="5" y1="12" x2="19" y2="12"/></svg>
      </button>
      <span style={{ fontSize: 11, fontFamily: 'monospace', color: 'var(--soul-text-muted)', width: 40, textAlign: 'center', userSelect: 'none' }}>
        {Math.round(zoom * 100)}%
      </span>
      <button onClick={onZoomIn} style={btnStyle} title="Zoom in">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
      </button>
      <div style={{ width: 1, height: 16, background: 'var(--soul-border)', margin: '0 2px' }} />
      <button onClick={onFit} style={btnStyle} title="Fit to screen">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M8 3H5a2 2 0 00-2 2v3m18 0V5a2 2 0 00-2-2h-3m0 18h3a2 2 0 002-2v-3M3 16v3a2 2 0 002 2h3"/></svg>
      </button>
    </div>
  );
}

// ─── Main workspace ───────────────────────────────────────────────────────────

export function OrgWorkspace() {
  const { language: lang, dir, currentUser, setActiveWorkspace } = useApp();
  const data = useData();
  const {
    ceoPosition, departments,
    addDepartment, editDepartment, deleteDepartment,
    addTeam, editTeam, deleteTeam,
    addPosition, editPosition, deletePosition,
    updateJobPosition,
    startHiring, requestReplacement, terminateEmployee, cancelHiringForPosition, assignEmployeeToPosition,
    findPositionContext,
    employees,
  } = data;

  const role = currentUser.role;
  const canManageAll = role === 'CEO' || role === 'HR';
  const isDeptMgr = role === 'DeptManager';
  const canViewProfile = canManageAll; // Rule-13: only CEO and HR Manager
  const canOperate = canManageAll || isDeptMgr;

  const visibleDepts = canManageAll ? departments : departments.filter(d => d.id === currentUser.deptId);

  // ── Pan/zoom ──────────────────────────────────────────────────────────────
  const canvasRef = useRef<HTMLDivElement>(null);
  const [pan, setPan] = useState({ x: 60, y: 60 });
  const [zoom, setZoom] = useState(0.85);
  const dragging = useRef(false);
  const dragStart = useRef({ x: 0, y: 0 });

  const onMouseDown = useCallback((e: React.MouseEvent) => {
    if ((e.target as Element).closest('button,input,select,textarea')) return;
    dragging.current = true;
    dragStart.current = { x: e.clientX - pan.x, y: e.clientY - pan.y };
    e.preventDefault();
  }, [pan]);

  const onMouseMove = useCallback((e: React.MouseEvent) => {
    if (!dragging.current) return;
    setPan({ x: e.clientX - dragStart.current.x, y: e.clientY - dragStart.current.y });
  }, []);

  const onMouseUp = useCallback(() => { dragging.current = false; }, []);

  const onWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const factor = e.deltaY > 0 ? 0.9 : 1.1;
    const nz = Math.max(0.2, Math.min(2.5, zoom * factor));
    setPan(prev => ({ x: mx - (mx - prev.x) * (nz / zoom), y: my - (my - prev.y) * (nz / zoom) }));
    setZoom(nz);
  }, [zoom]);

  function fitToScreen() { setPan({ x: 60, y: 60 }); setZoom(0.85); }

  // ── Collapse state ────────────────────────────────────────────────────────
  const [deptCollapsedMap, setDeptCollapsedMap] = useState<Record<string, boolean>>({});
  const [teamCollapsedMap, setTeamCollapsedMap] = useState<Record<string, boolean>>({});

  function toggleDept(id: string) { setDeptCollapsedMap(m => ({ ...m, [id]: !m[id] })); }
  function toggleTeam(id: string) { setTeamCollapsedMap(m => ({ ...m, [id]: !m[id] })); }

  // ── Search ────────────────────────────────────────────────────────────────
  const [searchTerm, setSearchTerm] = useState('');

  // ── Selection ─────────────────────────────────────────────────────────────
  const [selectedPosId, setSelectedPosId] = useState<string | null>(null);
  function selectPos(id: string) { setSelectedPosId(id === selectedPosId ? null : id); }

  // ── Stats ──────────────────────────────────────────────────────────────────
  function calcStats() {
    let filled = 0, hiring = 0, vacant = 0;
    const count = (p: Position) => { if (p.status === 'Filled') filled++; else if (p.status === 'Hiring') hiring++; else vacant++; };
    if (canManageAll) count(ceoPosition);
    visibleDepts.forEach(d => { count(d.managerPosition); d.teams.forEach(tm => { count(tm.managerPosition); tm.positions.forEach(count); }); });
    return { total: filled + hiring + vacant, filled, hiring, vacant };
  }
  const stats = calcStats();

  // ── Modals state ──────────────────────────────────────────────────────────
  const [deptModal, setDeptModal] = useState<{ mode: 'add' | 'edit'; deptId?: string } | null>(null);
  const [confirmDelDept, setConfirmDelDept] = useState<{ id: string; error?: string } | null>(null);
  const [teamModal, setTeamModal] = useState<{ mode: 'add' | 'edit'; deptId: string; teamId?: string } | null>(null);
  const [confirmDelTeam, setConfirmDelTeam] = useState<{ deptId: string; teamId: string; error?: string } | null>(null);
  const [posModal, setPosModal] = useState<{ mode: 'add' | 'edit'; teamId: string; posId?: string } | null>(null);
  const [confirmDelPos, setConfirmDelPos] = useState<{ posId: string; error?: string } | null>(null);
  const [hiringModal, setHiringModal] = useState<{ pos: Position; reason: 'New Position' | 'Replacement' } | null>(null);
  const [jobPositionModal, setJobPositionModal] = useState<{ pos: Position; afterSave?: () => void } | null>(null);
  const [terminateModal, setTerminateModal] = useState<Position | null>(null);
  const [cancelHiringModal, setCancelHiringModal] = useState<Position | null>(null);
  const [selectEmployeeModal, setSelectEmployeeModal] = useState<Position | null>(null);

  const editDept = deptModal?.mode === 'edit' ? departments.find(d => d.id === deptModal.deptId) : null;
  function getDeptForModal() { return departments.find(d => d.id === teamModal?.deptId) ?? null; }
  function getTeamForModal() { return getDeptForModal()?.teams.find(tm => tm.id === teamModal?.teamId) ?? null; }
  function getPosForModal() { return posModal?.posId ? findPositionContext(posModal.posId)?.position ?? null : null; }
  function getTeamForPosModal() { for (const d of departments) { const tm = d.teams.find(tt => tt.id === posModal?.teamId); if (tm) return tm; } return null; }

  function doStartHiring(priority: 'High' | 'Medium' | 'Low') {
    if (!hiringModal) return;
    if (hiringModal.reason === 'New Position') startHiring(hiringModal.pos.id, priority, currentUser.name, currentUser.nameFa);
    else requestReplacement(hiringModal.pos.id, priority, currentUser.name, currentUser.nameFa);
    setHiringModal(null); setSelectedPosId(null); setActiveWorkspace('talent');
  }

  const isAnyModalOpen = !!(deptModal || confirmDelDept || teamModal || confirmDelTeam || posModal || confirmDelPos || hiringModal || jobPositionModal || terminateModal || cancelHiringModal || selectEmployeeModal);

  // Shared event handlers
  const shared = {
    onStartHiring: (pos: Position) => setHiringModal({ pos, reason: 'New Position' }),
    onRequestReplacement: (pos: Position) => setHiringModal({ pos, reason: 'Replacement' }),
    onTerminate: setTerminateModal,
    onCancelHiring: setCancelHiringModal,
    onSelectEmployee: setSelectEmployeeModal,
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', background: 'var(--soul-bg)' }}>
      {/* ── Toolbar ── */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: 12, padding: '10px 16px', flexShrink: 0,
        borderBottom: '1px solid var(--soul-border)', background: 'var(--soul-elevated)', zIndex: 10,
      }}>
        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
            <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--soul-text)' }}>
              {t('Organization Chart', 'نمودار سازمانی', lang)}
            </span>
          </div>
          <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap' }}>
            {[
              { label: t('Total', 'کل', lang), val: stats.total, color: 'var(--soul-text-muted)' },
              { label: t('Filled', 'پر', lang), val: stats.filled, color: '#16a34a' },
              { label: t('Hiring', 'در جذب', lang), val: stats.hiring, color: '#2563EB' },
              { label: t('Vacant', 'خالی', lang), val: stats.vacant, color: '#d97706' },
            ].map(s => (
              <span key={s.label} style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                <span style={{ width: 6, height: 6, borderRadius: '50%', background: s.color, flexShrink: 0 }} />
                <span style={{ fontSize: 11, color: 'var(--soul-text-muted)' }}>{s.label}</span>
                <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--soul-text)' }}>{s.val}</span>
              </span>
            ))}
          </div>
        </div>

        {/* Search */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '6px 10px', borderRadius: 10, background: 'var(--soul-bg)', border: '1px solid var(--soul-border)', minWidth: 160 }}>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ color: 'var(--soul-text-muted)', flexShrink: 0 }}>
            <circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/>
          </svg>
          <input
            value={searchTerm} onChange={e => setSearchTerm(e.target.value)}
            placeholder={t('Search…', 'جستجو…', lang)}
            style={{ background: 'transparent', border: 'none', outline: 'none', fontSize: 12, color: 'var(--soul-text)', flex: 1 }}
          />
          {searchTerm && (
            <button onClick={() => setSearchTerm('')} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 12, color: 'var(--soul-text-muted)' }}>×</button>
          )}
        </div>

        {canManageAll && (
          <Btn onClick={() => setDeptModal({ mode: 'add' })} variant="primary">
            + {t('Department', 'دپارتمان', lang)}
          </Btn>
        )}
      </div>

      {/* ── Canvas ── */}
      <div
        ref={canvasRef}
        style={{ flex: 1, overflow: 'hidden', position: 'relative', cursor: dragging.current ? 'grabbing' : 'grab', userSelect: 'none' }}
        onMouseDown={onMouseDown}
        onMouseMove={onMouseMove}
        onMouseUp={onMouseUp}
        onMouseLeave={onMouseUp}
        onWheel={onWheel}
      >
        {/* Transformed tree */}
        <div style={{
          transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
          transformOrigin: '0 0',
          position: 'absolute',
          userSelect: 'none',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
        }}>
          {/* ── CEO ── */}
          {canManageAll && (
            <CEONode
              position={ceoPosition} lang={lang}
              selected={selectedPosId === ceoPosition.id}
              onSelect={() => selectPos(ceoPosition.id)}
            />
          )}

          {/* Vertical line CEO → dept row */}
          {canManageAll && visibleDepts.length > 0 && <VerticalLine height={48} />}

          {/* ── Dept row (no gap — padding is on each DeptColumn) ── */}
          {visibleDepts.length > 0 ? (
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 0 }}>
              {visibleDepts.map((dept, i) => {
                const deptCanEdit = canManageAll || (isDeptMgr && dept.id === currentUser.deptId);
                return (
                  <DeptColumn
                    key={dept.id}
                    dept={dept}
                    isFirst={i === 0}
                    isLast={i === visibleDepts.length - 1}
                    lang={lang}
                    canEdit={deptCanEdit}
                    canOperate={canOperate}
                    deptCollapsed={deptCollapsedMap[dept.id] ?? false}
                    onToggleDept={() => toggleDept(dept.id)}
                    teamCollapsedMap={teamCollapsedMap}
                    onToggleTeam={toggleTeam}
                    selectedPosId={selectedPosId}
                    searchTerm={searchTerm}
                    onSelectPos={selectPos}
                    onEditDept={() => setDeptModal({ mode: 'edit', deptId: dept.id })}
                    onDeleteDept={() => setConfirmDelDept({ id: dept.id })}
                    onAddTeam={() => setTeamModal({ mode: 'add', deptId: dept.id })}
                    onEditTeam={teamId => setTeamModal({ mode: 'edit', deptId: dept.id, teamId })}
                    onDeleteTeam={teamId => setConfirmDelTeam({ deptId: dept.id, teamId })}
                    onAddPos={teamId => setPosModal({ mode: 'add', teamId })}
                    onEditPos={posId => {
                      const ctx = findPositionContext(posId);
                      setPosModal({ mode: 'edit', teamId: ctx?.team.id ?? '', posId });
                    }}
                    onDeletePos={posId => setConfirmDelPos({ posId })}
                    onStartHiring={shared.onStartHiring}
                    onRequestReplacement={shared.onRequestReplacement}
                    onTerminate={shared.onTerminate}
                    onCancelHiring={shared.onCancelHiring}
                    onSelectEmployee={shared.onSelectEmployee}
                  />
                );
              })}
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', paddingTop: 80, gap: 12 }}>
              <div style={{ fontSize: 48 }}>🏢</div>
              <div style={{ fontSize: 14, color: 'var(--soul-text)', fontWeight: 500 }}>
                {t('No departments yet', 'هنوز دپارتمانی وجود ندارد', lang)}
              </div>
              {canManageAll && (
                <button onClick={() => setDeptModal({ mode: 'add' })} style={{
                  padding: '8px 18px', borderRadius: 10, fontSize: 13, fontWeight: 500, cursor: 'pointer',
                  background: 'var(--soul-primary)', color: '#fff', border: 'none',
                }}>+ {t('Add Department', 'افزودن دپارتمان', lang)}</button>
              )}
            </div>
          )}
        </div>

        {/* Zoom controls */}
        <div style={{ position: 'absolute', bottom: 20, right: 20, zIndex: 10 }}>
          <ZoomControls
            zoom={zoom}
            onZoomIn={() => setZoom(z => Math.min(2.5, z * 1.15))}
            onZoomOut={() => setZoom(z => Math.max(0.2, z * 0.87))}
            onFit={fitToScreen}
          />
        </div>

        {/* Hint */}
        <div style={{ position: 'absolute', bottom: 24, left: 16, fontSize: 10, color: 'var(--soul-text-muted)', opacity: 0.45, pointerEvents: 'none' }}>
          {t('Scroll to zoom · Drag to pan', 'اسکرول: زوم · درگ: جابجایی', lang)}
        </div>
      </div>

      {/* ── Detail panel ── */}
      {selectedPosId && !isAnyModalOpen && (
        <PositionDetailPanel
          posId={selectedPosId} lang={lang} dir={dir} canOperate={canOperate} canEdit={canOperate}
          onStartHiring={pos => setHiringModal({ pos, reason: 'New Position' })}
          onRequestReplacement={pos => setHiringModal({ pos, reason: 'Replacement' })}
          onTerminate={setTerminateModal}
          onCancelHiring={setCancelHiringModal}
          onSelectEmployee={setSelectEmployeeModal}
          onEditJobPosition={pos => setJobPositionModal({ pos })}
          onClose={() => setSelectedPosId(null)}
        />
      )}

      {/* ── Modals ── */}
      {deptModal && (
        <DeptModal lang={lang}
          initial={editDept ? { name: editDept.name, nameFa: editDept.nameFa } : undefined}
          onClose={() => setDeptModal(null)}
          onSave={(name, nameFa) => {
            if (deptModal.mode === 'add') addDepartment(name, nameFa);
            else if (deptModal.deptId) editDepartment(deptModal.deptId, name, nameFa);
          }} />
      )}
      {confirmDelDept && (
        <ConfirmDialog lang={lang} title={t('Delete Department', 'حذف دپارتمان', lang)}
          message={confirmDelDept.error || t('Remove all teams first.', 'ابتدا تیم‌های داخل را حذف کنید.', lang)}
          confirmLabel={t('Delete', 'حذف', lang)}
          onConfirm={() => {
            const r = deleteDepartment(confirmDelDept.id);
            if (!r.success) setConfirmDelDept({ ...confirmDelDept, error: r.error });
            else setConfirmDelDept(null);
          }}
          onCancel={() => setConfirmDelDept(null)} />
      )}
      {teamModal && getDeptForModal() && (
        <TeamModal lang={lang}
          deptName={lang === 'fa' ? getDeptForModal()!.nameFa : getDeptForModal()!.name}
          initial={getTeamForModal() ? { name: getTeamForModal()!.name, nameFa: getTeamForModal()!.nameFa } : undefined}
          onClose={() => setTeamModal(null)}
          onSave={(name, nameFa) => {
            if (teamModal.mode === 'add') addTeam(teamModal.deptId, name, nameFa);
            else if (teamModal.teamId) editTeam(teamModal.deptId, teamModal.teamId, name, nameFa);
          }} />
      )}
      {confirmDelTeam && (
        <ConfirmDialog lang={lang} title={t('Delete Team', 'حذف تیم', lang)}
          message={confirmDelTeam.error || t('Remove all positions first.', 'ابتدا جایگاه‌ها را حذف کنید.', lang)}
          confirmLabel={t('Delete', 'حذف', lang)}
          onConfirm={() => {
            const r = deleteTeam(confirmDelTeam.deptId, confirmDelTeam.teamId);
            if (!r.success) setConfirmDelTeam({ ...confirmDelTeam, error: r.error });
            else setConfirmDelTeam(null);
          }}
          onCancel={() => setConfirmDelTeam(null)} />
      )}
      {posModal && getTeamForPosModal() && (
        <PositionModal lang={lang}
          contextLabel={lang === 'fa' ? getTeamForPosModal()!.nameFa : getTeamForPosModal()!.name}
          initial={getPosForModal() ? { title: getPosForModal()!.title, titleFa: getPosForModal()!.titleFa } : undefined}
          onClose={() => setPosModal(null)}
          onSave={(title, titleFa) => {
            if (posModal.mode === 'add') addPosition(posModal.teamId, title, titleFa);
            else if (posModal.posId) editPosition(posModal.posId, title, titleFa);
          }} />
      )}
      {confirmDelPos && (
        <ConfirmDialog lang={lang} title={t('Delete Position', 'حذف جایگاه', lang)}
          message={confirmDelPos.error || t('Only Vacant positions can be deleted.', 'فقط جایگاه‌های خالی قابل حذف هستند.', lang)}
          confirmLabel={t('Delete', 'حذف', lang)}
          onConfirm={() => {
            const r = deletePosition(confirmDelPos.posId);
            if (!r.success) setConfirmDelPos({ ...confirmDelPos, error: r.error });
            else setConfirmDelPos(null);
          }}
          onCancel={() => setConfirmDelPos(null)} />
      )}
      {jobPositionModal && (
        <JobPositionModal
          lang={lang}
          position={jobPositionModal.pos}
          contextLabel={lang === 'fa' ? jobPositionModal.pos.titleFa : jobPositionModal.pos.title}
          onSave={jp => {
            updateJobPosition(jobPositionModal.pos.id, jp);
            jobPositionModal.afterSave?.();
          }}
          onClose={() => setJobPositionModal(null)}
        />
      )}
      {hiringModal && (
        <HiringModal lang={lang} position={hiringModal.pos} reason={hiringModal.reason}
          onClose={() => setHiringModal(null)} onSave={doStartHiring}
          onEditJobPosition={() => {
            const pos = hiringModal.pos;
            setHiringModal(null);
            setJobPositionModal({ pos, afterSave: () => setHiringModal({ pos, reason: hiringModal.reason }) });
          }} />
      )}
      {terminateModal && (
        <ConfirmDialog lang={lang} title={t('Terminate Employee', 'اخراج کارمند', lang)}
          message={t(
            `Terminate ${terminateModal.employeeName ?? ''} from "${terminateModal.title}"? The position will become Vacant.`,
            `آیا ${terminateModal.employeeNameFa ?? ''} از "${terminateModal.titleFa}" اخراج شود؟`,
            lang
          )}
          confirmLabel={t('Terminate', 'اخراج', lang)}
          onConfirm={() => { terminateEmployee(terminateModal.id); setTerminateModal(null); if (selectedPosId === terminateModal.id) setSelectedPosId(null); }}
          onCancel={() => setTerminateModal(null)} />
      )}
      {cancelHiringModal && (
        <CancelHiringReasonModal
          lang={lang}
          position={cancelHiringModal}
          onConfirm={reason => {
            cancelHiringForPosition(cancelHiringModal.id, reason, currentUser.name);
            if (selectedPosId === cancelHiringModal.id) setSelectedPosId(null);
          }}
          onClose={() => setCancelHiringModal(null)}
        />
      )}
      {selectEmployeeModal && (
        <SelectEmployeeModal
          lang={lang}
          position={selectEmployeeModal}
          employees={employees}
          canViewProfile={canViewProfile}
          onSelect={empId => {
            assignEmployeeToPosition(selectEmployeeModal.id, empId, currentUser.name);
            setSelectEmployeeModal(null);
            setSelectedPosId(null);
          }}
          onClose={() => setSelectEmployeeModal(null)}
        />
      )}
    </div>
  );
}
