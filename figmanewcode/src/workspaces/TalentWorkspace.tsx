import { useState, useMemo, useRef, useEffect } from 'react';
import { useApp } from '@/context/AppContext';
import { useData } from '@/context/DataContext';
import { SoulSelect } from '@/components/ui/SoulSelect';
import type { HiringRequest, HiringStage, Candidate, Interview } from '@/data/talentData';

// ─── Utility ──────────────────────────────────────────────────────────────────

function cls(...args: (string | boolean | null | undefined)[]) {
  return args.filter(Boolean).join(' ');
}

function today() {
  return new Date().toISOString().split('T')[0];
}

// ─── Badge ────────────────────────────────────────────────────────────────────

type BadgeVariant = 'pending' | 'active' | 'approved' | 'rejected' | 'success' | 'info';

function Badge({ v, children, small }: { v: BadgeVariant; children: React.ReactNode; small?: boolean }) {
  const styles: Record<BadgeVariant, string> = {
    pending:  'bg-amber-500/15 text-amber-400 border-amber-500/20',
    active:   'bg-blue-500/15 text-blue-400 border-blue-500/20',
    approved: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/20',
    rejected: 'bg-red-500/15 text-red-400 border-red-500/20',
    success:  'bg-emerald-600/20 text-emerald-300 border-emerald-500/25',
    info:     'bg-sky-500/15 text-sky-400 border-sky-500/20',
  };
  return (
    <span className={cls('inline-flex items-center rounded-full border font-medium', small ? 'text-[10px] px-2 py-0.5' : 'text-[11px] px-2.5 py-0.5', styles[v])}>
      {children}
    </span>
  );
}

function Avatar({ initials, size = 32 }: { initials: string; size?: number }) {
  return (
    <div className="rounded-full bg-gradient-to-br from-blue-500 to-violet-600 flex items-center justify-center text-white font-bold flex-shrink-0"
      style={{ width: size, height: size, fontSize: size * 0.35 }}>
      {initials}
    </div>
  );
}

function PriorityBadge({ priority }: { priority: string }) {
  const { language } = useApp();
  const fa = language === 'fa';
  const s = priority === 'High' ? 'bg-red-500/15 text-red-400 border-red-500/20' :
    priority === 'Medium' ? 'bg-amber-500/15 text-amber-400 border-amber-500/20' :
    'bg-slate-500/15 text-slate-400 border-slate-500/20';
  const label = priority === 'High' ? (fa ? 'بالا' : 'High') : priority === 'Medium' ? (fa ? 'متوسط' : 'Medium') : (fa ? 'پایین' : 'Low');
  return <span className={cls('inline-flex items-center rounded-full border font-medium text-[10px] px-2 py-0.5', s)}>{label}</span>;
}

function StageBadge({ stage }: { stage: number }) {
  const { language } = useApp();
  const fa = language === 'fa';
  const labels = ['', fa ? 'تأیید' : 'Approval', fa ? 'شرح شغل و انتشار' : 'JD & Publish', fa ? 'کاندیداها' : 'Candidates', fa ? 'مصاحبه‌ها' : 'Interviews', fa ? 'پیشنهاد' : 'Offer'];
  const colors = ['', 'text-amber-400 bg-amber-500/10 border-amber-500/20', 'text-blue-400 bg-blue-500/10 border-blue-500/20', 'text-violet-400 bg-violet-500/10 border-violet-500/20', 'text-sky-400 bg-sky-500/10 border-sky-500/20', 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20'];
  return (
    <span className={cls('inline-flex items-center gap-1 rounded-full border font-medium text-[10px] px-2 py-0.5', colors[stage])}>
      <span className="opacity-70">S{stage}</span> {labels[stage]}
    </span>
  );
}

const STAGES = [
  { n: 1, label: 'Approval' },
  { n: 2, label: 'JD & Publish' },
  { n: 3, label: 'Candidates' },
  { n: 4, label: 'Interviews' },
  { n: 5, label: 'Offer' },
];

// ─── Input primitives ──────────────────────────────────────────────────────────

function Inp({ label, value, onChange, type = 'text', placeholder, required }: { label: string; value: string; onChange: (v: string) => void; type?: string; placeholder?: string; required?: boolean }) {
  return (
    <div className="flex flex-col gap-1">
      <label className="text-[11px] font-medium text-[var(--soul-text-secondary)] uppercase tracking-wide">
        {label}{required && <span className="text-red-400 ml-0.5">*</span>}
      </label>
      <input
        type={type}
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        className="bg-[var(--soul-surface)] border border-[var(--soul-border)] rounded-lg px-3 py-2 text-sm text-[var(--soul-text)] placeholder:text-[var(--soul-text-muted)] focus:outline-none focus:ring-1 focus:ring-[var(--soul-primary)] focus:border-[var(--soul-primary)] transition-colors"
      />
    </div>
  );
}

function Sel({ label, value, onChange, options, required }: { label: string; value: string; onChange: (v: string) => void; options: { v: string; l: string; lFa?: string }[]; required?: boolean }) {
  return (
    <div className="flex flex-col gap-1">
      <label className="text-[11px] font-medium text-[var(--soul-text-secondary)] uppercase tracking-wide">
        {label}{required && <span className="text-red-400 ml-0.5">*</span>}
      </label>
      <SoulSelect value={value} onChange={onChange} options={options.map(o => ({ value: o.v, label: o.l, labelFa: o.lFa }))} />
    </div>
  );
}

function Textarea({ label, value, onChange, rows = 4, placeholder }: { label: string; value: string; onChange: (v: string) => void; rows?: number; placeholder?: string }) {
  return (
    <div className="flex flex-col gap-1">
      <label className="text-[11px] font-medium text-[var(--soul-text-secondary)] uppercase tracking-wide">{label}</label>
      <textarea
        value={value}
        onChange={e => onChange(e.target.value)}
        rows={rows}
        placeholder={placeholder}
        className="bg-[var(--soul-surface)] border border-[var(--soul-border)] rounded-lg px-3 py-2 text-sm text-[var(--soul-text)] placeholder:text-[var(--soul-text-muted)] focus:outline-none focus:ring-1 focus:ring-[var(--soul-primary)] focus:border-[var(--soul-primary)] transition-colors resize-none"
      />
    </div>
  );
}

function Btn({ children, onClick, variant = 'primary', small, disabled, className }: { children: React.ReactNode; onClick?: () => void; variant?: 'primary' | 'secondary' | 'ghost' | 'danger'; small?: boolean; disabled?: boolean; className?: string }) {
  const base = cls('inline-flex items-center gap-1.5 font-medium rounded-lg transition-all disabled:opacity-40 disabled:cursor-not-allowed', small ? 'text-xs px-3 py-1.5' : 'text-sm px-4 py-2');
  const styles: Record<string, string> = {
    primary: 'bg-blue-600 hover:bg-blue-500 text-white',
    secondary: 'bg-[var(--soul-surface)] hover:bg-[var(--soul-surface-hover)] text-[var(--soul-text)] border border-[var(--soul-border)]',
    ghost: 'hover:bg-[var(--soul-surface-hover)] text-[var(--soul-text-secondary)] hover:text-[var(--soul-text)]',
    danger: 'bg-red-500/15 hover:bg-red-500/25 text-red-400 border border-red-500/20',
  };
  return (
    <button className={cls(base, styles[variant], className)} onClick={onClick} disabled={disabled}>
      {children}
    </button>
  );
}

// ─── Modal shell ──────────────────────────────────────────────────────────────

function Modal({ title, onClose, children, wide, extraWide }: { title: string; onClose: () => void; children: React.ReactNode; wide?: boolean; extraWide?: boolean }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
      <div
        className={cls('relative z-10 bg-[var(--soul-elevated)] border border-[var(--soul-border)] rounded-2xl shadow-2xl w-full flex flex-col max-h-[90vh]', extraWide ? 'max-w-4xl' : wide ? 'max-w-2xl' : 'max-w-lg')}
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between p-5 border-b border-[var(--soul-border)] flex-shrink-0">
          <h3 className="font-semibold text-[var(--soul-text)]">{title}</h3>
          <button onClick={onClose} className="w-7 h-7 rounded-lg hover:bg-white/10 flex items-center justify-center text-[var(--soul-text-muted)] hover:text-[var(--soul-text)] transition-colors text-lg leading-none">✕</button>
        </div>
        <div className="overflow-y-auto p-5 flex flex-col gap-4 flex-1">{children}</div>
      </div>
    </div>
  );
}

function ConfirmModal({ title, message, onConfirm, onCancel, danger }: { title: string; message: string; onConfirm: () => void; onCancel: () => void; danger?: boolean }) {
  const { language } = useApp();
  const fa = language === 'fa';
  return (
    <Modal title={title} onClose={onCancel}>
      <p className="text-sm text-[var(--soul-text-secondary)]">{message}</p>
      <div className="flex gap-2 justify-end">
        <Btn variant="secondary" onClick={onCancel}>{fa ? 'لغو' : 'Cancel'}</Btn>
        <Btn variant={danger ? 'danger' : 'primary'} onClick={onConfirm}>{danger ? (fa ? 'تأیید' : 'Confirm') : 'OK'}</Btn>
      </div>
    </Modal>
  );
}

// ─── Add Request Modal ─────────────────────────────────────────────────────────

function AddRequestModal({ onClose }: { onClose: () => void }) {
  const { currentUser, language, allUsers } = useApp();
  const fa = language === 'fa';
  const { addHiringRequest } = useData();
  const [positionTitle, setPositionTitle] = useState('');
  const [positionTitleFa, setPositionTitleFa] = useState('');
  const [department, setDepartment] = useState('Engineering');
  const [departmentFa, setDepartmentFa] = useState('مهندسی');
  const [team, setTeam] = useState('');
  const [teamFa, setTeamFa] = useState('');
  const [reason, setReason] = useState('New Position');
  const [salaryRange, setSalaryRange] = useState('');
  const [priority, setPriority] = useState('Medium');
  const [ownerId, setOwnerId] = useState('');

  // Only HR-role users can be Hiring Owner
  const hrUsers = allUsers.filter(u => u.role === 'HR');

  function handleSubmit() {
    if (!positionTitle.trim() || !salaryRange.trim() || !ownerId) return;
    const owner = hrUsers.find(u => u.id === ownerId);
    addHiringRequest({
      positionTitle: positionTitle.trim(),
      positionTitleFa: positionTitleFa.trim() || positionTitle.trim(),
      department,
      departmentFa,
      team: team || department,
      teamFa: teamFa || departmentFa,
      reason: reason as any,
      salaryRange,
      priority: priority as any,
      requestedBy: currentUser.name,
      requestedByFa: currentUser.nameFa,
      requestDate: today(),
      hiringOwnerId: owner?.id,
      hiringOwnerName: owner?.name,
      hiringOwnerNameFa: owner?.nameFa,
      hiringOwnerTitle: owner?.positionTitle,
    });
    onClose();
  }

  const DEPTS = [
    { v: 'Engineering', l: 'Engineering', fa: 'مهندسی' },
    { v: 'Marketing', l: 'Marketing', fa: 'بازاریابی' },
    { v: 'Finance', l: 'Finance', fa: 'مالی' },
    { v: 'HR', l: 'HR', fa: 'منابع انسانی' },
  ];

  const canSubmit = positionTitle.trim() && salaryRange.trim() && ownerId;

  return (
    <Modal title={fa ? 'درخواست استخدام جدید' : 'New Hiring Request'} onClose={onClose}>
      <Inp label={fa ? 'عنوان موقعیت' : 'Position Title'} value={positionTitle} onChange={setPositionTitle} placeholder="e.g. Senior React Developer" required />
      <Inp label={fa ? 'عنوان موقعیت (فارسی)' : 'Position Title (Farsi)'} value={positionTitleFa} onChange={setPositionTitleFa} placeholder="e.g. توسعه‌دهنده ارشد React" />
      <Sel label={fa ? 'دپارتمان' : 'Department'} value={department} onChange={v => { setDepartment(v); setDepartmentFa(DEPTS.find(d => d.v === v)?.fa ?? v); }}
        options={DEPTS.map(d => ({ v: d.v, l: d.l }))} required />
      <Inp label={fa ? 'تیم' : 'Team'} value={team} onChange={setTeam} placeholder="e.g. Frontend Team" />
      <Sel label={fa ? 'دلیل' : 'Reason'} value={reason} onChange={setReason} options={[{ v: 'New Position', l: fa ? 'موقعیت جدید' : 'New Position' }, { v: 'Replacement', l: fa ? 'جایگزینی' : 'Replacement' }]} />
      <Inp label={fa ? 'بازه حقوق' : 'Salary Range'} value={salaryRange} onChange={setSalaryRange} placeholder={fa ? 'مثال: 3,000 – 5,000' : 'e.g. $3,000 – $5,000'} required />
      <Sel label={fa ? 'اولویت' : 'Priority'} value={priority} onChange={setPriority} options={[{ v: 'High', l: fa ? 'بالا' : 'High' }, { v: 'Medium', l: fa ? 'متوسط' : 'Medium' }, { v: 'Low', l: fa ? 'پایین' : 'Low' }]} />

      {/* Hiring Owner — required, HR users only */}
      <div className="flex flex-col gap-1.5">
        <label className="text-xs font-medium text-[var(--soul-text-muted)] flex items-center gap-1">
          {fa ? 'مسئول جذب' : 'Hiring Owner'} <span className="text-red-400">*</span>
        </label>
        <div className="flex flex-col gap-1.5">
          {hrUsers.map(u => (
            <button
              key={u.id}
              type="button"
              onClick={() => setOwnerId(u.id)}
              className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-all"
              style={{
                background: ownerId === u.id ? 'color-mix(in srgb, var(--soul-primary) 12%, var(--soul-surface))' : 'var(--soul-surface)',
                border: `2px solid ${ownerId === u.id ? 'var(--soul-primary)' : 'var(--soul-border)'}`,
              }}
            >
              <Avatar initials={u.initials} size={32} />
              <div className="flex-1 min-w-0 text-left">
                <p className="text-sm font-medium text-[var(--soul-text)]">{fa ? u.nameFa : u.name}</p>
                <p className="text-[11px] text-[var(--soul-text-muted)]">{fa ? u.positionTitleFa : u.positionTitle}</p>
              </div>
              {ownerId === u.id && <span className="text-[var(--soul-primary)] text-sm">✓</span>}
            </button>
          ))}
        </div>
        {!ownerId && <p className="text-[10px] text-amber-400">{fa ? 'انتخاب مسئول جذب الزامی است.' : 'Hiring Owner is required before submitting.'}</p>}
      </div>

      <div className="flex gap-2 justify-end pt-2">
        <Btn variant="secondary" onClick={onClose}>{fa ? 'لغو' : 'Cancel'}</Btn>
        <Btn onClick={handleSubmit} disabled={!canSubmit}>{fa ? 'ایجاد درخواست' : 'Create Request'}</Btn>
      </div>
    </Modal>
  );
}

function ApprovalConfigModal({ onClose }: { onClose: () => void }) {
  const { language } = useApp();
  const fa = language === 'fa';
  return (
    <Modal title={fa ? 'تنظیمات تأیید جهانی' : 'Global Approval Configuration'} onClose={onClose}>
      <p className="text-sm text-[var(--soul-text-secondary)]">{fa ? 'زنجیره تأیید پیش‌فرض برای همه درخواست‌های استخدام جدید را تعریف کنید. تنظیمات اختصاصی در هر درخواست در دسترس است.' : 'Define the default approval chain for all new hiring requests. Per-request overrides are available inside each request.'}</p>
      <div className="flex flex-col gap-2 p-3 bg-[var(--soul-surface)] rounded-xl">
        <label className="flex items-center gap-2 text-sm cursor-pointer"><input type="radio" name="chain" defaultChecked className="accent-blue-500" /> {fa ? 'فقط مدیر منابع انسانی' : 'HR Director only'}</label>
        <label className="flex items-center gap-2 text-sm cursor-pointer"><input type="radio" name="chain" className="accent-blue-500" /> {fa ? 'CEO + CFO + مدیر منابع انسانی' : 'CEO + CFO + HR Director'}</label>
        <label className="flex items-center gap-2 text-sm cursor-pointer"><input type="radio" name="chain" className="accent-blue-500" /> {fa ? 'فقط CFO' : 'CFO only'}</label>
      </div>
      <div className="flex gap-2 justify-end">
        <Btn variant="secondary" onClick={onClose}>{fa ? 'لغو' : 'Cancel'}</Btn>
        <Btn onClick={onClose}>{fa ? 'ذخیره تنظیمات' : 'Save Configuration'}</Btn>
      </div>
    </Modal>
  );
}

// ─── Stage 01: Approval ────────────────────────────────────────────────────────

function Stage01Panel({ req }: { req: HiringRequest }) {
  const { currentUser, language, allUsers } = useApp();
  const fa = language === 'fa';
  const { setHiringOwner, approveRequest, rejectRequest, cancelRequest, configureApprovalChain } = useData();
  const [configOpen, setConfigOpen] = useState(false);
  const [approvers, setApprovers] = useState(req.approvers.map(a => ({ ...a })));
  const [cancelOpen, setCancelOpen] = useState(false);
  const [ownerOpen, setOwnerOpen] = useState(false);
  const [pendingOwner, setPendingOwner] = useState('');

  const canApprove = req.approvers.some(a => a.name === currentUser.name && a.status === 'Pending');
  const canCancel = currentUser.role === 'CEO' || currentUser.role === 'HR';
  const canConfigure = currentUser.role === 'CEO' || currentUser.role === 'HR';
  const canChangeOwner = currentUser.role === 'CEO' || currentUser.role === 'HR';

  const hrUsers = allUsers.filter(u => u.role === 'HR');
  const hasOwner = !!req.hiringOwnerName;
  const noOwnerWarning = !hasOwner && req.stage === 1 && req.status === 'Active';

  return (
    <div className="flex flex-col gap-5">
      <div className="soul-glass rounded-xl p-4">
        <h4 className="text-xs font-semibold text-[var(--soul-text-muted)] uppercase tracking-wider mb-3">{fa ? 'جزئیات درخواست' : 'Request Details'}</h4>
        <div className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
          <div><span className="text-[var(--soul-text-muted)]">{fa ? 'موقعیت: ' : 'Position: '}</span><span className="text-[var(--soul-text)] font-medium">{fa ? (req.positionTitleFa || req.positionTitle) : req.positionTitle}</span></div>
          <div><span className="text-[var(--soul-text-muted)]">{fa ? 'دپارتمان: ' : 'Department: '}</span><span className="text-[var(--soul-text)]">{fa ? (req.departmentFa || req.department) : req.department}</span></div>
          <div><span className="text-[var(--soul-text-muted)]">{fa ? 'حقوق: ' : 'Salary: '}</span><span className="text-[var(--soul-text)]">{req.salaryRange}</span></div>
          <div><span className="text-[var(--soul-text-muted)]">{fa ? 'دلیل: ' : 'Reason: '}</span><span className="text-[var(--soul-text)]">{req.reason === 'New Position' ? (fa ? 'موقعیت جدید' : 'New Position') : req.reason === 'Replacement' ? (fa ? 'جایگزینی' : 'Replacement') : req.reason}</span></div>
          <div><span className="text-[var(--soul-text-muted)]">{fa ? 'اولویت: ' : 'Priority: '}</span><PriorityBadge priority={req.priority} /></div>
          <div><span className="text-[var(--soul-text-muted)]">{fa ? 'درخواست‌دهنده: ' : 'Requested by: '}</span><span className="text-[var(--soul-text)]">{fa ? (req.requestedByFa || req.requestedBy) : req.requestedBy}</span></div>
        </div>
      </div>

      {/* Hiring Owner block */}
      <div className="soul-glass rounded-xl p-4">
        <div className="flex items-center justify-between mb-3">
          <h4 className="text-xs font-semibold text-[var(--soul-text-muted)] uppercase tracking-wider">{fa ? 'مسئول جذب' : 'Hiring Owner'}</h4>
          {canChangeOwner && req.status === 'Active' && (
            <Btn variant="ghost" small onClick={() => { setPendingOwner(req.hiringOwnerId ?? ''); setOwnerOpen(true); }}>
              ✏ {fa ? 'تغییر' : 'Change'}
            </Btn>
          )}
        </div>
        {hasOwner ? (
          <div className="flex items-center gap-3 p-2.5 rounded-lg bg-[var(--soul-surface)]">
            <Avatar initials={(req.hiringOwnerName ?? 'HR').split(' ').map(w => w[0]).join('').slice(0, 2)} size={32} />
            <div>
              <p className="text-sm font-medium text-[var(--soul-text)]">{fa ? (req.hiringOwnerNameFa || req.hiringOwnerName) : req.hiringOwnerName}</p>
              <p className="text-[11px] text-[var(--soul-text-muted)]">{req.hiringOwnerTitle}</p>
            </div>
            <span className="ml-auto text-[10px] px-2 py-0.5 rounded-full font-medium" style={{ background: 'rgba(99,102,241,0.12)', color: '#a5b4fc' }}>
              {fa ? 'مسئول جذب' : 'Hiring Owner'}
            </span>
          </div>
        ) : (
          <div className="flex items-center gap-2 p-3 rounded-lg border border-dashed border-amber-500/40 bg-amber-500/5">
            <span className="text-amber-400 text-base">⚠</span>
            <p className="text-xs text-amber-400">
              {fa ? 'مسئول جذب تعیین نشده. قبل از تأیید نهایی باید مشخص شود.' : 'No Hiring Owner assigned. Must be set before the request can be fully approved.'}
            </p>
            {canChangeOwner && (
              <Btn variant="ghost" small onClick={() => { setPendingOwner(''); setOwnerOpen(true); }}>
                {fa ? 'تعیین' : 'Assign'}
              </Btn>
            )}
          </div>
        )}
      </div>

      <div className="soul-glass rounded-xl p-4">
        <div className="flex items-center justify-between mb-3">
          <h4 className="text-xs font-semibold text-[var(--soul-text-muted)] uppercase tracking-wider">{fa ? 'زنجیره تأیید' : 'Approval Chain'}</h4>
          {canConfigure && req.status === 'Active' && req.stage === 1 && (
            <Btn variant="ghost" small onClick={() => setConfigOpen(true)}>⚙ {fa ? 'تنظیمات' : 'Configure'}</Btn>
          )}
        </div>
        <div className="flex flex-col gap-2">
          {req.approvers.map((a, i) => (
            <div key={i} className="flex items-center justify-between p-2.5 rounded-lg bg-[var(--soul-surface)]">
              <div className="flex items-center gap-2.5">
                <Avatar initials={a.name.split(' ').map(w => w[0]).join('').slice(0, 2)} size={28} />
                <div>
                  <p className="text-sm font-medium text-[var(--soul-text)]">{a.name}</p>
                  <p className="text-[11px] text-[var(--soul-text-muted)]">{a.role}</p>
                </div>
              </div>
              <Badge v={a.status === 'Approved' ? 'approved' : a.status === 'Rejected' ? 'rejected' : 'pending'}>{a.status === 'Approved' ? (fa ? 'تأیید شد' : 'Approved') : a.status === 'Rejected' ? (fa ? 'رد شد' : 'Rejected') : (fa ? 'در انتظار' : 'Pending')}</Badge>
            </div>
          ))}
        </div>
      </div>

      {req.status === 'Active' && req.stage === 1 && (
        <div className="flex gap-2 flex-wrap items-center">
          {canApprove && (
            <>
              <Btn
                onClick={() => approveRequest(req.id, currentUser.name)}
                disabled={noOwnerWarning}
              >
                ✓ {fa ? 'تأیید' : 'Approve'}
              </Btn>
              <Btn variant="danger" onClick={() => rejectRequest(req.id, currentUser.name)}>✕ {fa ? 'رد' : 'Reject'}</Btn>
            </>
          )}
          {canCancel && <Btn variant="secondary" onClick={() => setCancelOpen(true)}>{fa ? 'لغو درخواست' : 'Cancel Request'}</Btn>}
        </div>
      )}

      {/* Change Hiring Owner modal */}
      {ownerOpen && (
        <Modal title={fa ? 'تعیین / تغییر مسئول جذب' : 'Assign Hiring Owner'} onClose={() => setOwnerOpen(false)}>
          <p className="text-xs text-[var(--soul-text-muted)] mb-3">
            {fa ? 'مسئول جذب باید از اعضای تیم HR انتخاب شود.' : 'Hiring Owner must be a member of the HR team.'}
          </p>
          <div className="flex flex-col gap-2">
            {hrUsers.map(u => (
              <button
                key={u.id}
                type="button"
                onClick={() => setPendingOwner(u.id)}
                className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-all"
                style={{
                  background: pendingOwner === u.id ? 'color-mix(in srgb, var(--soul-primary) 12%, var(--soul-surface))' : 'var(--soul-surface)',
                  border: `2px solid ${pendingOwner === u.id ? 'var(--soul-primary)' : 'var(--soul-border)'}`,
                }}
              >
                <Avatar initials={u.initials} size={32} />
                <div className="flex-1 min-w-0 text-left">
                  <p className="text-sm font-medium text-[var(--soul-text)]">{fa ? u.nameFa : u.name}</p>
                  <p className="text-[11px] text-[var(--soul-text-muted)]">{fa ? u.positionTitleFa : u.positionTitle}</p>
                </div>
                {pendingOwner === u.id && <span className="text-[var(--soul-primary)]">✓</span>}
              </button>
            ))}
          </div>
          <div className="flex gap-2 justify-end mt-2">
            <Btn variant="secondary" onClick={() => setOwnerOpen(false)}>{fa ? 'لغو' : 'Cancel'}</Btn>
            <Btn
              onClick={() => {
                const u = hrUsers.find(x => x.id === pendingOwner);
                if (!u) return;
                setHiringOwner(req.id, u.id, u.name, u.nameFa, u.positionTitle, currentUser.name);
                setOwnerOpen(false);
              }}
              disabled={!pendingOwner}
            >
              {fa ? 'ذخیره' : 'Save'}
            </Btn>
          </div>
        </Modal>
      )}

      {configOpen && (
        <Modal title={fa ? 'تنظیم زنجیره تأیید' : 'Configure Approval Chain'} onClose={() => setConfigOpen(false)}>
          <p className="text-xs text-[var(--soul-text-muted)]">{fa ? 'تأییدکنندگان فعلی (افزودن/حذف در صورت نیاز):' : 'Current approvers (add/remove as needed):'}</p>
          {approvers.map((a, i) => (
            <div key={i} className="flex items-center gap-2 p-2 rounded-lg bg-[var(--soul-surface)]">
              <span className="flex-1 text-sm">{a.name} — {a.role}</span>
              <button onClick={() => setApprovers(prev => prev.filter((_, j) => j !== i))} className="text-red-400 hover:text-red-300 text-xs">{fa ? 'حذف' : 'Remove'}</button>
            </div>
          ))}
          <div className="flex gap-2 justify-end">
            <Btn variant="secondary" onClick={() => setConfigOpen(false)}>{fa ? 'لغو' : 'Cancel'}</Btn>
            <Btn onClick={() => { configureApprovalChain(req.id, approvers); setConfigOpen(false); }}>{fa ? 'ذخیره' : 'Save'}</Btn>
          </div>
        </Modal>
      )}

      {cancelOpen && (
        <ConfirmModal title={fa ? 'لغو درخواست' : 'Cancel Request'} message={fa ? 'آیا مطمئن هستید که می‌خواهید این درخواست استخدام را لغو کنید؟ موقعیت به حالت خالی بازمی‌گردد.' : 'Are you sure you want to cancel this hiring request? The position will revert to Vacant.'} danger
          onConfirm={() => { cancelRequest(req.id, currentUser.name); setCancelOpen(false); }}
          onCancel={() => setCancelOpen(false)} />
      )}
    </div>
  );
}

// ─── Stage 02: JD & Publishing ────────────────────────────────────────────────

const WORK_DAYS = ['Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
const EMPLOYMENT_TYPES = ['Full-time', 'Part-time', 'Contract', 'Internship', 'Freelance'];
const MILITARY_OPTIONS = ['Required', 'Not Required', 'Completed', 'Exempt', 'Not Applicable'];
const CHANNELS: { id: string; name: string; status: 'Connected' | 'Not Connected' | 'Configured' }[] = [
  { id: 'jobinja', name: 'Jobinja', status: 'Connected' },
  { id: 'jobvision', name: 'JobVision', status: 'Connected' },
  { id: 'linkedin', name: 'LinkedIn Jobs', status: 'Not Connected' },
  { id: 'indeed', name: 'Indeed', status: 'Not Connected' },
  { id: 'internal', name: 'Internal Career Page', status: 'Configured' },
];

function completionCount(req: HiringRequest): { done: number; total: number } {
  const jd = req.jobDesc ?? {};
  const snap = req.positionSnapshot ?? {};
  const fields = [!!(snap.salaryMin), !!(snap.experienceMin != null), !!(jd.gender), !!(jd.workDays?.length), !!(jd.workStart && jd.workEnd), !!(jd.workCity), !!(jd.employmentType), !!(jd.descriptionText?.trim())];
  return { done: fields.filter(Boolean).length, total: fields.length };
}

function SnapshotSection({ req }: { req: HiringRequest }) {
  const { language } = useApp();
  const fa = language === 'fa';
  const { updatePositionSnapshot } = useData();
  const snap = req.positionSnapshot ?? {};
  const [editing, setEditing] = useState(false);
  const [salaryMin, setSalaryMin] = useState(snap.salaryMin?.toString() ?? '');
  const [salaryMax, setSalaryMax] = useState(snap.salaryMax?.toString() ?? '');
  const [exp, setExp] = useState(snap.experienceMin?.toString() ?? '');
  const [ageMin, setAgeMin] = useState(snap.ageMin?.toString() ?? '');
  const [ageMax, setAgeMax] = useState(snap.ageMax?.toString() ?? '');
  const [degree, setDegree] = useState(snap.educationDegree ?? '');
  const [field, setField] = useState(snap.fieldOfStudy ?? '');
  const [skillInput, setSkillInput] = useState('');
  const [skills, setSkills] = useState<string[]>(snap.keySkills ?? []);

  function save() {
    updatePositionSnapshot(req.id, {
      salaryMin: salaryMin ? parseInt(salaryMin) : undefined,
      salaryMax: salaryMax ? parseInt(salaryMax) : undefined,
      experienceMin: exp !== '' ? parseInt(exp) : undefined,
      ageMin: ageMin ? parseInt(ageMin) : undefined,
      ageMax: ageMax ? parseInt(ageMax) : undefined,
      educationDegree: degree || undefined,
      fieldOfStudy: field || undefined,
      keySkills: skills,
    });
    setEditing(false);
  }

  const inputCls = 'w-full px-3 py-1.5 rounded-lg text-xs outline-none';
  const inputStyle = { background: 'var(--soul-elevated)', border: '1px solid var(--soul-border)', color: 'var(--soul-text)' } as React.CSSProperties;

  return (
    <div className="soul-glass rounded-xl p-4">
      <div className="flex items-center justify-between mb-3">
        <div>
          <h4 className="text-xs font-semibold text-[var(--soul-text-muted)] uppercase tracking-wider">{fa ? 'اطلاعات موقعیت' : 'Position Information'}</h4>
          <p className="text-[10px] text-[var(--soul-text-muted)] mt-0.5">{fa ? 'منبع: اسنپ‌شات موقعیت شغلی' : 'Source: Job Position Snapshot'}</p>
        </div>
        {!editing && <Btn variant="ghost" small onClick={() => setEditing(true)}>{fa ? 'ویرایش برای این استخدام' : 'Edit for this Hiring'}</Btn>}
      </div>
      {!editing ? (
        <div className="grid grid-cols-2 gap-x-6 gap-y-1.5">
          {[
            [fa ? 'عنوان' : 'Title', fa ? (req.positionTitleFa || req.positionTitle) : req.positionTitle],
            [fa ? 'حقوق' : 'Salary', snap.salaryMin ? (fa ? `${snap.salaryMin.toLocaleString()} – ${snap.salaryMax?.toLocaleString() ?? '?'}` : `$${snap.salaryMin.toLocaleString()} – $${snap.salaryMax?.toLocaleString() ?? '?'}`) : '—'],
            [fa ? 'تجربه' : 'Experience', snap.experienceMin != null ? `${snap.experienceMin}+ ${fa ? 'سال' : 'years'}` : '—'],
            [fa ? 'محدوده سنی' : 'Age Range', snap.ageMin ? `${snap.ageMin} – ${snap.ageMax ?? '?'}` : '—'],
            [fa ? 'تحصیلات' : 'Education', snap.educationDegree ? (fa ? (snap.educationDegree === 'Bachelor' ? 'کارشناسی' : snap.educationDegree === 'Master' ? 'کارشناسی ارشد' : snap.educationDegree === 'PhD' ? 'دکترا' : snap.educationDegree === 'Associate' ? 'کاردانی' : snap.educationDegree === 'Diploma' ? 'دیپلم' : snap.educationDegree === 'Any' ? 'هر مدرکی' : snap.educationDegree) : snap.educationDegree) : '—'],
            [fa ? 'رشته تحصیلی' : 'Field of Study', snap.fieldOfStudy ?? '—'],
          ].map(([k, v]) => (
            <div key={k} className="flex flex-col gap-0.5">
              <span className="text-[10px] text-[var(--soul-text-muted)]">{k}</span>
              <span className="text-xs text-[var(--soul-text)] font-medium">{v}</span>
            </div>
          ))}
          {(snap.keySkills?.length ?? 0) > 0 && (
            <div className="col-span-2 flex flex-col gap-1 mt-1">
              <span className="text-[10px] text-[var(--soul-text-muted)]">{fa ? 'مهارت‌های کلیدی' : 'Key Skills'}</span>
              <div className="flex flex-wrap gap-1.5">
                {snap.keySkills!.map(sk => <span key={sk} className="text-[10px] px-2 py-0.5 rounded-full font-medium bg-blue-500/10 text-blue-400">{sk}</span>)}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <p className="text-[10px] text-amber-400">{fa ? 'ویرایش این بخش فقط بر این درخواست استخدام تأثیر می‌گذارد — موقعیت شغلی اصلی تغییر نمی‌کند.' : 'Editing this section only affects this Hiring Request — the original Job Position remains unchanged.'}</p>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="text-[10px] text-[var(--soul-text-muted)] block mb-1">{fa ? 'حداقل حقوق' : 'Min Salary ($)'}</label><input className={inputCls} style={inputStyle} value={salaryMin} onChange={e => setSalaryMin(e.target.value)} placeholder="e.g. 3000" /></div>
            <div><label className="text-[10px] text-[var(--soul-text-muted)] block mb-1">{fa ? 'حداکثر حقوق' : 'Max Salary ($)'}</label><input className={inputCls} style={inputStyle} value={salaryMax} onChange={e => setSalaryMax(e.target.value)} placeholder="e.g. 6000" /></div>
            <div>
              <label className="text-[10px] text-[var(--soul-text-muted)] block mb-1">{fa ? 'حداقل تجربه (سال)' : 'Min Experience (years)'}</label>
              <SoulSelect value={exp} onChange={setExp} options={[{ value: '', label: fa ? 'مشخص نشده' : 'Not specified' }, ...[0,1,2,3,5,7,10].map(v => ({ value: String(v), label: v === 0 ? (fa ? 'بدون تجربه' : 'No experience') : `${v}+ ${fa ? 'سال' : 'years'}` }))]} />
            </div>
            <div>
              <label className="text-[10px] text-[var(--soul-text-muted)] block mb-1">{fa ? 'مدرک تحصیلی' : 'Education Degree'}</label>
              <SoulSelect value={degree} onChange={setDegree} options={[{ value: '', label: fa ? 'مشخص نشده' : 'Not specified' }, ...['Diploma','Associate','Bachelor','Master','PhD'].map(d => ({ value: d, label: fa ? (d === 'Bachelor' ? 'کارشناسی' : d === 'Master' ? 'کارشناسی ارشد' : d === 'PhD' ? 'دکترا' : d === 'Associate' ? 'کاردانی' : d === 'Diploma' ? 'دیپلم' : d) : d }))]} />
            </div>
            <div><label className="text-[10px] text-[var(--soul-text-muted)] block mb-1">{fa ? 'حداقل سن' : 'Min Age'}</label><input className={inputCls} style={inputStyle} value={ageMin} onChange={e => setAgeMin(e.target.value)} placeholder="e.g. 22" /></div>
            <div><label className="text-[10px] text-[var(--soul-text-muted)] block mb-1">{fa ? 'حداکثر سن' : 'Max Age'}</label><input className={inputCls} style={inputStyle} value={ageMax} onChange={e => setAgeMax(e.target.value)} placeholder="e.g. 40" /></div>
            <div className="col-span-2"><label className="text-[10px] text-[var(--soul-text-muted)] block mb-1">{fa ? 'رشته تحصیلی' : 'Field of Study'}</label><input className={inputCls} style={inputStyle} value={field} onChange={e => setField(e.target.value)} placeholder="e.g. Computer Science" /></div>
            <div className="col-span-2">
              <label className="text-[10px] text-[var(--soul-text-muted)] block mb-1">{fa ? 'مهارت‌های کلیدی' : 'Key Skills'}</label>
              <div className="flex gap-2 mb-2">
                <input className={inputCls} style={{ ...inputStyle, flex: 1 }} value={skillInput} onChange={e => setSkillInput(e.target.value)} placeholder={fa ? 'افزودن مهارت…' : 'Add skill…'} />
                <button onClick={() => { const s = skillInput.trim(); if (s && !skills.includes(s)) setSkills(p => [...p, s]); setSkillInput(''); }} className="text-[10px] px-3 rounded-lg font-medium" style={{ background: 'var(--soul-primary)', color: '#fff' }}>+ {fa ? 'افزودن' : 'Add'}</button>
              </div>
              {skills.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {skills.map(sk => (
                    <span key={sk} className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-400">
                      {sk}<button onClick={() => setSkills(p => p.filter(s => s !== sk))} className="opacity-60 hover:opacity-100">×</button>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
          <div className="flex gap-2 justify-end mt-1">
            <Btn variant="secondary" small onClick={() => setEditing(false)}>{fa ? 'لغو' : 'Cancel'}</Btn>
            <Btn small onClick={save}>{fa ? 'ذخیره تغییرات' : 'Save Changes'}</Btn>
          </div>
        </div>
      )}
    </div>
  );
}

function JobDescSection({ req }: { req: HiringRequest }) {
  const { language } = useApp();
  const fa = language === 'fa';
  const { updateJobDescFields } = useData();
  const jd = req.jobDesc ?? {};
  function field<K extends keyof typeof jd>(k: K, v: typeof jd[K]) { updateJobDescFields(req.id, { [k]: v } as any); }
  const inputStyle = { background: 'var(--soul-elevated)', border: '1px solid var(--soul-border)', color: 'var(--soul-text)', outline: 'none', borderRadius: 8, padding: '6px 10px', fontSize: 12, width: '100%' } as React.CSSProperties;
  const labelCls = 'text-[10px] font-medium text-[var(--soul-text-muted)] uppercase tracking-wide block mb-1';

  return (
    <div className="soul-glass rounded-xl p-4">
      <h4 className="text-xs font-semibold text-[var(--soul-text-muted)] uppercase tracking-wider mb-4">{fa ? 'شرح شغل' : 'Job Description'}</h4>
      <div className="flex flex-col gap-4">
        <div>
          <label className={labelCls}>{fa ? 'جنسیت' : 'Gender'}</label>
          <div className="flex gap-2">
            {(['Any', 'Male', 'Female'] as const).map(g => (
              <button key={g} onClick={() => field('gender', g)}
                className={cls('flex-1 py-2 rounded-lg text-xs font-medium border transition-all',
                  jd.gender === g ? 'bg-blue-600/15 border-blue-500/40 text-blue-400' : 'border-[var(--soul-border)] text-[var(--soul-text-muted)]')}>
                {g === 'Any' ? (fa ? 'همه' : 'Any') : g === 'Male' ? (fa ? 'مرد' : 'Male') : (fa ? 'زن' : 'Female')}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className={labelCls}>{fa ? 'روزهای کاری' : 'Working Days'}</label>
          <div className="flex flex-wrap gap-1.5">
            {WORK_DAYS.map(d => {
              const sel = jd.workDays?.includes(d);
              const faAbbr: Record<string, string> = { Saturday: 'ش', Sunday: 'ی', Monday: 'د', Tuesday: 'س', Wednesday: 'چ', Thursday: 'پ', Friday: 'ج' };
              return (
                <button key={d} onClick={() => field('workDays', sel ? (jd.workDays ?? []).filter(x => x !== d) : [...(jd.workDays ?? []), d])}
                  className={cls('text-[10px] px-2.5 py-1 rounded-full border transition-all',
                    sel ? 'bg-blue-600/15 border-blue-500/40 text-blue-400' : 'border-[var(--soul-border)] text-[var(--soul-text-muted)]')}>
                  {fa ? faAbbr[d] : d.slice(0, 3)}
                </button>
              );
            })}
          </div>
          <div className="grid grid-cols-2 gap-2 mt-2">
            <div><label className={labelCls}>{fa ? 'ساعت شروع' : 'Start Time'}</label><input type="time" style={inputStyle} value={jd.workStart ?? ''} onChange={e => field('workStart', e.target.value)} /></div>
            <div><label className={labelCls}>{fa ? 'ساعت پایان' : 'End Time'}</label><input type="time" style={inputStyle} value={jd.workEnd ?? ''} onChange={e => field('workEnd', e.target.value)} /></div>
          </div>
        </div>
        {(jd.gender === 'Male' || !jd.gender) && (
          <div>
            <label className={labelCls}>{fa ? 'نظام وظیفه' : 'Military Service'}{!jd.gender ? (fa ? ' (در صورت مرد بودن)' : ' (applies if Male)') : ''}</label>
            <SoulSelect value={jd.militaryService ?? ''} onChange={v => field('militaryService', v)} options={[{ value: '', label: fa ? 'مشخص نشده' : 'Not specified' }, ...MILITARY_OPTIONS.map(o => ({ value: o, label: o }))]} />
          </div>
        )}
        <div className="grid grid-cols-2 gap-3">
          <div><label className={labelCls}>{fa ? 'شهر' : 'City'}</label><input style={inputStyle} value={jd.workCity ?? ''} onChange={e => field('workCity', e.target.value)} placeholder="e.g. Muscat" /></div>
          <div><label className={labelCls}>{fa ? 'منطقه / محله' : 'District / Neighborhood'}</label><input style={inputStyle} value={jd.workDistrict ?? ''} onChange={e => field('workDistrict', e.target.value)} placeholder="e.g. Al Khuwair" /></div>
        </div>
        <div>
          <label className={labelCls}>{fa ? 'نوع استخدام' : 'Employment Type'}</label>
          <div className="flex flex-wrap gap-1.5">
            {EMPLOYMENT_TYPES.map(et => {
              const sel = jd.employmentType === et;
              const etFa: Record<string, string> = { 'Full-time': 'تمام‌وقت', 'Part-time': 'پاره‌وقت', 'Contract': 'قراردادی', 'Internship': 'کارآموزی', 'Freelance': 'آزاد' };
              return (
                <button key={et} onClick={() => field('employmentType', et)}
                  className={cls('text-[10px] px-3 py-1.5 rounded-lg border transition-all',
                    sel ? 'bg-blue-600/15 border-blue-500/40 text-blue-400' : 'border-[var(--soul-border)] text-[var(--soul-text-muted)]')}>
                  {fa ? (etFa[et] ?? et) : et}
                </button>
              );
            })}
          </div>
        </div>
        <div>
          <label className={labelCls}>{fa ? 'شرح شغل' : 'Job Description'}</label>
          <Textarea label="" value={jd.descriptionText ?? ''} onChange={v => field('descriptionText', v)} rows={8}
            placeholder={fa ? 'نمای کلی نقش، مسئولیت‌های اصلی، وظایف روزانه و هر چیزی که کاندیداها باید بدانند را توضیح دهید…' : 'Describe the role overview, key responsibilities, day-to-day tasks, and anything candidates should know…'} />
        </div>
      </div>
    </div>
  );
}

function PublishingSection({ req }: { req: HiringRequest }) {
  const { publishToChannels, pausePublishing } = useData();
  const { setActiveWorkspace: navTo, language } = useApp();
  const fa = language === 'fa';
  const published = req.publishedChannels ?? [];
  const { done, total } = completionCount(req);
  const isComplete = done === total;
  const isApproved = req.jdApproved;
  const canPublish = isComplete && isApproved;

  return (
    <div className="soul-glass rounded-xl p-4">
      <div className="flex items-center justify-between mb-4">
        <h4 className="text-xs font-semibold text-[var(--soul-text-muted)] uppercase tracking-wider">{fa ? 'انتشار' : 'Publishing'}</h4>
        {published.length > 0 && <Btn variant="secondary" small onClick={() => pausePublishing(req.id)}>{fa ? 'توقف انتشار' : 'Pause Publishing'}</Btn>}
      </div>
      {!canPublish && (
        <div className="rounded-lg p-3 mb-4 text-xs" style={{ background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.2)', color: '#d97706' }}>
          {!isComplete ? (fa ? `⚠ همه فیلدهای اجباری را تکمیل کنید (${done}/${total}) تا انتشار فعال شود.` : `⚠ Complete all required fields (${done}/${total}) to enable publishing.`) : (fa ? '⚠ قبل از انتشار تأیید منابع انسانی لازم است.' : '⚠ HR approval required before publishing.')}
        </div>
      )}
      <div className="flex flex-col gap-2">
        {CHANNELS.map(ch => {
          const isPub = published.includes(ch.id);
          const isConnected = ch.status === 'Connected' || ch.status === 'Configured';
          return (
            <div key={ch.id} className="flex items-center justify-between py-2.5 px-3 rounded-lg" style={{ background: 'var(--soul-elevated)', border: '1px solid var(--soul-border)' }}>
              <div className="flex items-center gap-3">
                <div className="w-7 h-7 rounded-md flex items-center justify-center text-[10px] font-bold" style={{ background: isPub ? 'rgba(34,197,94,0.15)' : 'var(--soul-card)', color: isPub ? '#22c55e' : 'var(--soul-text-muted)' }}>{ch.name.slice(0, 2)}</div>
                <div>
                  <p className="text-xs font-medium" style={{ color: 'var(--soul-text)' }}>{ch.name}</p>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span className={cls('text-[10px]', ch.status === 'Connected' ? 'text-emerald-400' : ch.status === 'Configured' ? 'text-blue-400' : 'text-[var(--soul-text-muted)]')}>● {ch.status === 'Connected' ? (fa ? 'متصل' : 'Connected') : ch.status === 'Not Connected' ? (fa ? 'متصل نیست' : 'Not Connected') : ch.status}</span>
                    {isPub && <span className="text-[10px] text-emerald-400">· {fa ? 'منتشر شده' : 'Published'}</span>}
                    {!isPub && isConnected && <span className="text-[10px] text-[var(--soul-text-muted)]">· {fa ? 'منتشر نشده' : 'Not Published'}</span>}
                  </div>
                </div>
              </div>
              <div>
                {isConnected ? (
                  isPub ? <span className="text-[10px] text-emerald-400 font-medium">{fa ? 'زنده ●' : 'Live ●'}</span> :
                  <Btn small disabled={!canPublish} onClick={() => publishToChannels(req.id, [...published, ch.id])}>{fa ? 'انتشار' : 'Publish'}</Btn>
                ) : (
                  <button onClick={() => navTo('settings')} className="text-[10px] px-2.5 py-1.5 rounded-lg font-medium" style={{ background: 'var(--soul-elevated)', border: '1px solid var(--soul-border)', color: 'var(--soul-text-muted)' }}>{fa ? 'اتصال →' : 'Connect →'}</button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Stage02Panel({ req }: { req: HiringRequest }) {
  const { currentUser, language } = useApp();
  const fa = language === 'fa';
  const { approveJD } = useData();
  const { done, total } = completionCount(req);
  const isHR = currentUser.role === 'CEO' || currentUser.role === 'HR';

  return (
    <div className="flex flex-col gap-5">
      <div className="soul-glass rounded-xl p-4">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-semibold text-[var(--soul-text-muted)] uppercase tracking-wider">{fa ? 'پیشرفت شرح شغل' : 'Job Description Progress'}</span>
          <span className={cls('text-xs font-bold', done === total ? 'text-emerald-400' : 'text-amber-400')}>{done} / {total} {fa ? 'فیلد تکمیل شده' : 'Required Fields'}</span>
        </div>
        <div className="w-full h-1.5 rounded-full overflow-hidden" style={{ background: 'var(--soul-elevated)' }}>
          <div className="h-full rounded-full transition-all duration-500" style={{ width: `${(done / total) * 100}%`, background: done === total ? '#22c55e' : '#f59e0b' }} />
        </div>
        {req.jdApproved && <p className="text-[10px] text-emerald-400 mt-2">✓ HR Approved</p>}
      </div>
      <SnapshotSection req={req} />
      <JobDescSection req={req} />
      {isHR && !req.jdApproved && done === total && (
        <div className="soul-glass rounded-xl p-4 flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold" style={{ color: 'var(--soul-text)' }}>{fa ? 'تأیید منابع انسانی لازم است' : 'HR Approval Required'}</p>
            <p className="text-[10px] text-[var(--soul-text-muted)] mt-0.5">{fa ? 'شرح شغل را بررسی کنید و برای فعال‌سازی انتشار تأیید کنید.' : 'Review the Job Description and approve to enable publishing.'}</p>
          </div>
          <Btn onClick={() => approveJD(req.id, currentUser.name)}>{fa ? 'تأیید شرح شغل' : 'Approve JD'}</Btn>
        </div>
      )}
      <PublishingSection req={req} />
    </div>
  );
}

// ─── Stage 03: Candidate Screening ─────────────────────────────────────────────

function AIScoreDisplay({ candidate }: { candidate: Candidate }) {
  const state = candidate.resumeUrl ? (candidate.aiAnalysisState ?? 'Pending') : null;

  if (!candidate.resumeUrl) return (
    <span className="text-[10px] text-[var(--soul-text-muted)] italic">No resume</span>
  );

  if (state === 'Pending') return (
    <span className="text-[10px] text-[var(--soul-text-muted)] flex items-center gap-1">
      <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-pulse" />
      AI Pending
    </span>
  );

  if (state === 'Analyzing') return (
    <span className="text-[10px] text-blue-400 flex items-center gap-1">
      <span className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-ping" />
      Analyzing…
    </span>
  );

  if (state === 'Failed') return (
    <span className="text-[10px] text-red-400 flex items-center gap-1">⚠ AI Failed</span>
  );

  // Complete
  const score = candidate.aiScore;
  const color = score >= 85 ? 'text-emerald-400' : score >= 70 ? 'text-amber-400' : 'text-red-400';
  const bg = score >= 85 ? 'bg-emerald-500/10 border-emerald-500/20' : score >= 70 ? 'bg-amber-500/10 border-amber-500/20' : 'bg-red-500/10 border-red-500/20';
  return (
    <span className={cls('inline-flex items-center gap-1.5 text-[11px] font-semibold px-2 py-0.5 rounded-full border', bg, color)}>
      AI {score}%
    </span>
  );
}

function ResumeViewerModal({ candidate, onClose }: { candidate: Candidate; onClose: () => void }) {
  return (
    <Modal title={`Resume — ${candidate.name}`} onClose={onClose} wide>
      <div className="flex items-center justify-between mb-2">
        <p className="text-xs text-[var(--soul-text-muted)]">{candidate.resumeUrl}</p>
        <div className="flex items-center gap-2">
          <a href="#" className="text-xs text-blue-400 hover:text-blue-300 transition-colors" onClick={e => e.preventDefault()}>⬇ Download</a>
        </div>
      </div>
      <div className="rounded-xl border border-[var(--soul-border)] bg-[var(--soul-surface)] min-h-[400px] flex flex-col items-center justify-center gap-4 p-8">
        <div className="w-16 h-16 rounded-2xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-3xl">📄</div>
        <div className="text-center">
          <p className="font-semibold text-[var(--soul-text)] mb-1">{candidate.resumeUrl}</p>
          <p className="text-sm text-[var(--soul-text-muted)] max-w-sm leading-relaxed">
            {candidate.resumeSummary || 'Resume uploaded. Preview requires document viewer integration.'}
          </p>
        </div>
        {candidate.skills.length > 0 && (
          <div className="flex flex-wrap gap-1.5 justify-center mt-2">
            {candidate.skills.map(s => (
              <span key={s} className="text-[10px] px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20">{s}</span>
            ))}
          </div>
        )}
        <div className="grid grid-cols-2 gap-3 w-full max-w-xs mt-2">
          <div className="text-center p-3 rounded-xl bg-[var(--soul-elevated)] border border-[var(--soul-border)]">
            <p className="text-[10px] text-[var(--soul-text-muted)] mb-0.5">Contact</p>
            <p className="text-xs text-[var(--soul-text)] font-medium">{candidate.email}</p>
          </div>
          <div className="text-center p-3 rounded-xl bg-[var(--soul-elevated)] border border-[var(--soul-border)]">
            <p className="text-[10px] text-[var(--soul-text-muted)] mb-0.5">Phone</p>
            <p className="text-xs text-[var(--soul-text)] font-medium">{candidate.phone}</p>
          </div>
        </div>
      </div>
      <div className="flex justify-end">
        <Btn variant="secondary" onClick={onClose}>Close</Btn>
      </div>
    </Modal>
  );
}

function CandidateDetailModal({ candidate, reqId, canAct, onClose }: { candidate: Candidate; reqId: string; canAct: boolean; onClose: () => void }) {
  const { selectCandidate, rejectCandidate } = useData();
  const [showResume, setShowResume] = useState(false);
  const initials = candidate.name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
  const statusV: BadgeVariant = candidate.status === 'Selected' ? 'approved' : candidate.status === 'Rejected' ? 'rejected' : candidate.status === 'Hired' ? 'success' : candidate.status === 'Offer Sent' ? 'info' : 'pending';

  return (
    <>
      <Modal title="Candidate Profile" onClose={onClose} wide>
        <div className="flex items-start gap-4">
          <Avatar initials={initials} size={56} />
          <div className="flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-lg font-bold text-[var(--soul-text)]">{candidate.name}</h3>
              <Badge v={statusV} small>{candidate.status}</Badge>
            </div>
            <p className="text-sm text-[var(--soul-text-muted)] mt-0.5">{candidate.email} · {candidate.phone}</p>
            <div className="flex items-center gap-3 mt-2">
              <AIScoreDisplay candidate={candidate} />
              {candidate.source && <span className="text-[10px] text-[var(--soul-text-muted)]">via {candidate.source}</span>}
              {candidate.appliedDate && <span className="text-[10px] text-[var(--soul-text-muted)]">Applied {candidate.appliedDate}</span>}
            </div>
          </div>
        </div>

        {/* Resume */}
        <div className="soul-glass rounded-xl p-4">
          <div className="flex items-center justify-between mb-2">
            <h4 className="text-xs font-semibold text-[var(--soul-text-muted)] uppercase tracking-wider">Resume</h4>
            {candidate.resumeUrl && (
              <Btn variant="ghost" small onClick={() => setShowResume(true)}>View Resume</Btn>
            )}
          </div>
          {candidate.resumeUrl ? (
            <div className="flex items-center gap-3 p-3 rounded-lg bg-[var(--soul-elevated)] border border-[var(--soul-border)]">
              <span className="text-lg">📄</span>
              <div className="flex-1">
                <p className="text-xs font-medium text-[var(--soul-text)]">{candidate.resumeUrl}</p>
                <AIScoreDisplay candidate={candidate} />
              </div>
            </div>
          ) : (
            <p className="text-xs text-[var(--soul-text-muted)]">No resume uploaded by this candidate.</p>
          )}
        </div>

        {candidate.resumeSummary && (
          <div className="soul-glass rounded-xl p-4">
            <h4 className="text-xs font-semibold text-[var(--soul-text-muted)] uppercase tracking-wider mb-2">AI Resume Summary</h4>
            <p className="text-sm text-[var(--soul-text-secondary)] leading-relaxed">{candidate.resumeSummary}</p>
          </div>
        )}

        {candidate.skills.length > 0 && (
          <div>
            <p className="text-[10px] font-medium text-[var(--soul-text-muted)] uppercase tracking-wider mb-2">Skills</p>
            <div className="flex flex-wrap gap-1.5">
              {candidate.skills.map(s => <span key={s} className="text-[10px] px-2 py-0.5 rounded-full bg-[var(--soul-surface)] text-[var(--soul-text-muted)] border border-[var(--soul-border)]">{s}</span>)}
            </div>
          </div>
        )}

        {canAct && candidate.status === 'In Review' && (
          <div className="flex gap-2 pt-2 border-t border-[var(--soul-border)]">
            <Btn onClick={() => { selectCandidate(reqId, candidate.id); onClose(); }}>✓ Select Candidate</Btn>
            <Btn variant="danger" onClick={() => { rejectCandidate(reqId, candidate.id); onClose(); }}>✕ Reject</Btn>
          </div>
        )}
      </Modal>
      {showResume && <ResumeViewerModal candidate={candidate} onClose={() => setShowResume(false)} />}
    </>
  );
}

function CandidateRow({ candidate: c, reqId, canAct, onSelect, onReject }: { candidate: Candidate; reqId: string; canAct: boolean; onSelect: () => void; onReject: () => void }) {
  const [showDetail, setShowDetail] = useState(false);
  const [showResume, setShowResume] = useState(false);
  const initials = c.name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
  const statusV: BadgeVariant = c.status === 'Selected' ? 'approved' : c.status === 'Rejected' ? 'rejected' : c.status === 'Hired' ? 'success' : c.status === 'Offer Sent' ? 'info' : 'pending';

  return (
    <>
      <div className="soul-glass rounded-xl p-3.5 flex items-center gap-3 hover:border-[var(--soul-border-strong)] transition-all animate-fade-in">
        <Avatar initials={initials} size={36} />

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-semibold text-sm text-[var(--soul-text)]">{c.name}</span>
            <Badge v={statusV} small>{c.status}</Badge>
            <AIScoreDisplay candidate={c} />
          </div>
          <div className="flex items-center gap-3 mt-0.5 flex-wrap">
            {c.source && <span className="text-[10px] text-[var(--soul-text-muted)]">via {c.source}</span>}
            {c.appliedDate && <span className="text-[10px] text-[var(--soul-text-muted)]">Applied {c.appliedDate}</span>}
            {/* Resume availability */}
            {c.resumeUrl ? (
              <button onClick={() => setShowResume(true)} className="text-[10px] text-blue-400 hover:text-blue-300 transition-colors flex items-center gap-0.5">
                📄 View Resume
              </button>
            ) : (
              <span className="text-[10px] text-[var(--soul-text-muted)] italic">Resume not uploaded</span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5 flex-shrink-0">
          <Btn variant="ghost" small onClick={() => setShowDetail(true)}>View</Btn>
          {canAct && c.status === 'In Review' && (
            <>
              <Btn small onClick={onSelect}>✓ Select</Btn>
              <Btn variant="danger" small onClick={onReject}>✕</Btn>
            </>
          )}
        </div>
      </div>

      {showDetail && <CandidateDetailModal candidate={c} reqId={reqId} canAct={canAct} onClose={() => setShowDetail(false)} />}
      {showResume && <ResumeViewerModal candidate={c} onClose={() => setShowResume(false)} />}
    </>
  );
}

function Stage03Panel({ req }: { req: HiringRequest }) {
  const { currentUser, language } = useApp();
  const fa = language === 'fa';
  const { selectCandidate, rejectCandidate, addCandidates } = useData();
  const [showAdd, setShowAdd] = useState(false);
  const [showRejected, setShowRejected] = useState(false);

  const visible = req.candidates.filter(c => c.status !== 'Rejected');
  const rejected = req.candidates.filter(c => c.status === 'Rejected');
  const canAct = currentUser.role === 'CEO' || currentUser.role === 'HR' || currentUser.role === 'DeptManager';

  function handleAddDemo() {
    const demo: Candidate = {
      id: `cand-${Date.now()}`,
      name: 'Demo Candidate',
      nameFa: 'کاندیدای نمونه',
      email: 'demo@email.com',
      phone: '+98 912 000 0000',
      aiScore: Math.floor(Math.random() * 40) + 60,
      skills: ['Communication', 'Teamwork', 'Problem Solving'],
      status: 'In Review',
      resumeSummary: 'Experienced professional with strong background in relevant domain.',
      resumeSummaryFa: 'متخصص با سابقه قوی در حوزه مرتبط.',
      resumeUrl: 'demo-candidate-resume.pdf',
      aiAnalysisState: 'Pending',
      appliedDate: today(),
      source: 'Direct',
    };
    addCandidates(req.id, [demo]);
    setShowAdd(false);
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-[var(--soul-text)]">{visible.length} {fa ? 'کاندیدا در بررسی' : `candidate${visible.length !== 1 ? 's' : ''} in review`}</p>
          <p className="text-xs text-[var(--soul-text-muted)]">{fa ? 'مرتب بر اساس امتیاز AI' : 'Sorted by AI Match Score'} · {rejected.length} {fa ? 'رد شده' : 'rejected'}</p>
        </div>
        {canAct && req.status === 'Active' && <Btn small onClick={() => setShowAdd(true)}>+ {fa ? 'افزودن کاندیدا' : 'Add Candidate'}</Btn>}
      </div>

      {visible.length === 0 && (
        <div className="soul-glass rounded-xl p-8 text-center">
          <p className="text-2xl mb-2">📄</p>
          <p className="text-sm text-[var(--soul-text-muted)]">{fa ? 'هنوز کاندیدایی نیست. رزومه‌ها پس از انتشار شرح شغل نمایش داده می‌شوند.' : 'No candidates yet. Resumes will appear here after publishing the JD.'}</p>
        </div>
      )}

      <div className="flex flex-col gap-2">
        {[...visible].sort((a, b) => b.aiScore - a.aiScore).map(c => (
          <CandidateRow key={c.id} candidate={c} reqId={req.id} canAct={canAct && req.status === 'Active'}
            onSelect={() => selectCandidate(req.id, c.id)}
            onReject={() => rejectCandidate(req.id, c.id)} />
        ))}
      </div>

      {rejected.length > 0 && (
        <button onClick={() => setShowRejected(p => !p)} className="text-xs text-[var(--soul-text-muted)] hover:text-[var(--soul-text)] text-left transition-colors">
          {showRejected ? '▲' : '▼'} {rejected.length} rejected candidate{rejected.length !== 1 ? 's' : ''} (hidden)
        </button>
      )}

      {showRejected && (
        <div className="flex flex-col gap-2 opacity-50 pointer-events-none">
          {rejected.map(c => (
            <CandidateRow key={c.id} candidate={c} reqId={req.id} canAct={false} onSelect={() => {}} onReject={() => {}} />
          ))}
        </div>
      )}

      {showAdd && (
        <Modal title={fa ? 'افزودن کاندیدا' : 'Add Candidate'} onClose={() => setShowAdd(false)}>
          <p className="text-sm text-[var(--soul-text-secondary)]">{fa ? 'در محیط واقعی، رزومه‌ها به صورت خودکار از پورتال‌های شغلی منتشرشده دریافت می‌شوند و توسط AI امتیازدهی می‌شوند. برای شبیه‌سازی کاندیدای جدید کلیک کنید.' : 'In production, resumes auto-arrive from published job portals and are scored by AI. Click below to simulate a new candidate arriving.'}</p>
          <div className="flex gap-2 justify-end">
            <Btn variant="secondary" onClick={() => setShowAdd(false)}>{fa ? 'لغو' : 'Cancel'}</Btn>
            <Btn onClick={handleAddDemo}>{fa ? 'شبیه‌سازی دریافت رزومه' : 'Simulate Resume Received'}</Btn>
          </div>
        </Modal>
      )}
    </div>
  );
}

// ─── Stage 04: Interviews ─────────────────────────────────────────────────────

function InterviewItem({ iv, index, canAct, onRecord, onCancel }: { iv: Interview; index: number; canAct: boolean; onRecord: () => void; onCancel: () => void }) {
  const typeIcon = iv.type === 'Phone' ? '📞' : iv.type === 'Online' ? '💻' : '🏢';
  const statusV: BadgeVariant = iv.status === 'Completed' ? 'approved' : iv.status === 'Cancelled' ? 'rejected' : 'pending';
  const resultV: BadgeVariant = iv.result === 'Pass' ? 'approved' : iv.result === 'Fail' ? 'rejected' : 'pending';

  return (
    <div className="border border-[var(--soul-border)] rounded-xl p-3.5 animate-fade-in">
      <div className="flex items-start justify-between gap-2 mb-2">
        <div className="flex items-center gap-2">
          <span className="text-base">{typeIcon}</span>
          <div>
            <p className="text-sm font-semibold text-[var(--soul-text)]">Interview {index + 1} — {iv.stage}</p>
            <p className="text-xs text-[var(--soul-text-muted)]">{iv.type} · {iv.interviewer}</p>
          </div>
        </div>
        <Badge v={statusV} small>{iv.status}</Badge>
      </div>
      <div className="flex gap-4 text-xs text-[var(--soul-text-secondary)] mb-2">
        <span>📅 {iv.date}</span>
        <span>🕐 {iv.time}</span>
      </div>
      {iv.result && iv.result !== 'Pending' && (
        <div className="flex items-center gap-2 mt-2 pt-2 border-t border-[var(--soul-border)]">
          <Badge v={resultV} small>{iv.result}</Badge>
          {iv.score !== undefined && <span className="text-xs text-[var(--soul-text-muted)]">Score: {iv.score}/10</span>}
          {iv.notes && <span className="text-xs text-[var(--soul-text-muted)] truncate">{iv.notes}</span>}
        </div>
      )}
      {canAct && iv.status === 'Scheduled' && (
        <div className="flex gap-2 mt-3 pt-2 border-t border-[var(--soul-border)]">
          <Btn small onClick={onRecord}>Record Result</Btn>
          <Btn variant="danger" small onClick={onCancel}>Cancel</Btn>
        </div>
      )}
    </div>
  );
}

function AddInterviewModal({ req, onClose }: { req: HiringRequest; onClose: () => void }) {
  const { language } = useApp();
  const fa = language === 'fa';
  const { addInterview } = useData();
  const [stage, setStage] = useState('Technical Screen');
  const [type, setType] = useState<'Phone' | 'Online' | 'In-person'>('Online');
  const [interviewer, setInterviewer] = useState('');
  const [date, setDate] = useState(today());
  const [time, setTime] = useState('10:00');

  function handleSubmit() {
    if (!stage || !interviewer || !date) return;
    addInterview(req.id, { stage, type, interviewer, date, time });
    onClose();
  }

  return (
    <Modal title={fa ? 'برنامه‌ریزی مصاحبه' : 'Schedule Interview'} onClose={onClose}>
      <Inp label={fa ? 'مرحله مصاحبه' : 'Interview Stage'} value={stage} onChange={setStage} placeholder="e.g. Technical Screen, Final Interview" required />
      <Sel label={fa ? 'نوع مصاحبه' : 'Interview Type'} value={type} onChange={v => setType(v as any)} options={[{ v: 'Phone', l: 'Phone' }, { v: 'Online', l: 'Online' }, { v: 'In-person', l: 'In-person' }]} />
      <Inp label={fa ? 'مصاحبه‌کننده' : 'Interviewer'} value={interviewer} onChange={setInterviewer} placeholder={fa ? 'نام کامل مصاحبه‌کننده' : 'Full name of interviewer'} required />
      <div className="grid grid-cols-2 gap-3">
        <Inp label={fa ? 'تاریخ' : 'Date'} value={date} onChange={setDate} type="date" required />
        <Inp label={fa ? 'زمان' : 'Time'} value={time} onChange={setTime} type="time" required />
      </div>
      <div className="flex gap-2 justify-end pt-1">
        <Btn variant="secondary" onClick={onClose}>{fa ? 'لغو' : 'Cancel'}</Btn>
        <Btn onClick={handleSubmit} disabled={!stage || !interviewer}>{fa ? 'برنامه‌ریزی' : 'Schedule'}</Btn>
      </div>
    </Modal>
  );
}

function RecordResultModal({ req, ivId, onClose }: { req: HiringRequest; ivId: string; onClose: () => void }) {
  const { recordInterviewResult } = useData();
  const [result, setResult] = useState<'Pass' | 'Fail'>('Pass');
  const [score, setScore] = useState('8');
  const [notes, setNotes] = useState('');

  return (
    <Modal title="Record Interview Result" onClose={onClose}>
      <Sel label="Result" value={result} onChange={v => setResult(v as any)} options={[{ v: 'Pass', l: 'Pass' }, { v: 'Fail', l: 'Fail' }]} />
      <Sel label="Score (out of 10)" value={score} onChange={setScore} options={Array.from({ length: 10 }, (_, i) => ({ v: String(i + 1), l: String(i + 1) }))} />
      <Textarea label="Notes" value={notes} onChange={setNotes} rows={3} placeholder="Strengths, weaknesses, overall impression…" />
      <div className="flex gap-2 justify-end">
        <Btn variant="secondary" onClick={onClose}>Cancel</Btn>
        <Btn onClick={() => { recordInterviewResult(req.id, ivId, result, parseInt(score, 10), notes); onClose(); }}>Save Result</Btn>
      </div>
    </Modal>
  );
}

function CandidateTimeline({ req }: { req: HiringRequest }) {
  const { language } = useApp();
  const fa = language === 'fa';
  return (
    <div className="soul-glass rounded-xl p-4">
      <h4 className="text-xs font-semibold text-[var(--soul-text-muted)] uppercase tracking-wider mb-3">{fa ? 'تاریخچه کاندیدا' : 'Candidate Timeline'}</h4>
      <div className="flex flex-col gap-2">
        {req.activity.map((a, i) => (
          <div key={a.id} className="flex gap-3">
            <div className="flex flex-col items-center">
              <div className="w-2 h-2 rounded-full bg-blue-500 mt-1.5 flex-shrink-0" />
              {i < req.activity.length - 1 && <div className="flex-1 w-px bg-[var(--soul-border)] mt-1" />}
            </div>
            <div className="pb-3 min-w-0 flex-1">
              <p className="text-xs text-[var(--soul-text-secondary)] leading-relaxed">{a.action}</p>
              <p className="text-[10px] text-[var(--soul-text-muted)] mt-0.5">{a.date} · {a.actor}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function Stage04Panel({ req }: { req: HiringRequest }) {
  const { currentUser, language } = useApp();
  const fa = language === 'fa';
  const { cancelInterview } = useData();
  const [showAddIv, setShowAddIv] = useState(false);
  const [resultModal, setResultModal] = useState<string | null>(null);

  const selected = req.candidates.filter(c => c.status === 'Selected' || c.status === 'Offer Sent' || c.status === 'Hired');
  const canAct = currentUser.role === 'CEO' || currentUser.role === 'HR' || currentUser.role === 'DeptManager';

  return (
    <div className="flex flex-col gap-5">
      {selected.length > 0 && (
        <div className="soul-glass rounded-xl p-4">
          <h4 className="text-xs font-semibold text-[var(--soul-text-muted)] uppercase tracking-wider mb-3">{fa ? 'کاندیداهای انتخاب‌شده' : 'Selected Candidates'}</h4>
          {selected.map(c => {
            const initials = c.name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
            return (
              <div key={c.id} className="flex items-center gap-3 p-2 rounded-lg bg-[var(--soul-surface)]">
                <Avatar initials={initials} size={32} />
                <div className="flex-1">
                  <p className="text-sm font-medium text-[var(--soul-text)]">{c.name}</p>
                  <p className="text-xs text-[var(--soul-text-muted)]">AI Score: {c.aiScore}</p>
                </div>
                <Badge v={c.status === 'Offer Sent' ? 'info' : c.status === 'Hired' ? 'success' : 'approved'} small>{c.status}</Badge>
              </div>
            );
          })}
        </div>
      )}

      <div className="soul-glass rounded-xl p-4">
        <div className="flex items-center justify-between mb-3">
          <h4 className="text-xs font-semibold text-[var(--soul-text-muted)] uppercase tracking-wider">{fa ? 'مصاحبه‌ها' : 'Interviews'}</h4>
          {canAct && req.status === 'Active' && <Btn small onClick={() => setShowAddIv(true)}>+ {fa ? 'برنامه‌ریزی مصاحبه' : 'Schedule Interview'}</Btn>}
        </div>
        {req.interviews.length === 0 && <p className="text-sm text-[var(--soul-text-muted)] text-center py-4">{fa ? 'هنوز مصاحبه‌ای برنامه‌ریزی نشده.' : 'No interviews scheduled yet.'}</p>}
        <div className="flex flex-col gap-3">
          {req.interviews.map((iv, i) => (
            <InterviewItem key={iv.id} iv={iv} index={i} canAct={canAct && req.status === 'Active'}
              onRecord={() => setResultModal(iv.id)} onCancel={() => cancelInterview(req.id, iv.id)} />
          ))}
        </div>
      </div>

      <CandidateTimeline req={req} />

      {showAddIv && <AddInterviewModal req={req} onClose={() => setShowAddIv(false)} />}
      {resultModal && <RecordResultModal req={req} ivId={resultModal} onClose={() => setResultModal(null)} />}
    </div>
  );
}

// ─── Stage 05: Offer & Contract ───────────────────────────────────────────────

function Stage05Panel({ req }: { req: HiringRequest }) {
  const { currentUser, language } = useApp();
  const fa = language === 'fa';
  const { sendOffer, confirmHire } = useData();
  const [showOffer, setShowOffer] = useState(false);
  const [showHire, setShowHire] = useState<string | null>(null);
  const [salary, setSalary] = useState('');
  const [startDate, setStartDate] = useState(today());
  const [contractType, setContractType] = useState('Full-time');
  const [duration, setDuration] = useState('12 months');
  const [probationSalary, setProbationSalary] = useState('');
  const [probationDuration, setProbationDuration] = useState('3 months');
  const [benefits, setBenefits] = useState('Health insurance, Annual bonus');
  const [employeeName, setEmployeeName] = useState('');
  const [employeeNameFa, setEmployeeNameFa] = useState('');

  const canAct = currentUser.role === 'CEO' || currentUser.role === 'HR';
  const interviewedCandidates = req.candidates.filter(c => c.status === 'Selected' || c.status === 'Offer Sent' || c.status === 'Hired');

  function handleSendOffer(candidateId: string) {
    sendOffer(req.id, candidateId);
    setShowOffer(false);
  }

  function handleConfirmHire() {
    if (!showHire) return;
    const cand = req.candidates.find(c => c.id === showHire);
    confirmHire(req.id, showHire, employeeName || cand?.name || '', employeeNameFa || cand?.nameFa || '');
    setShowHire(null);
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="soul-glass rounded-xl p-4">
        <h4 className="text-xs font-semibold text-[var(--soul-text-muted)] uppercase tracking-wider mb-3">{fa ? 'کاندیداهای نهایی' : 'Final Candidates'}</h4>
        {interviewedCandidates.length === 0 && <p className="text-sm text-[var(--soul-text-muted)] text-center py-4">{fa ? 'هنوز کاندیدایی از مصاحبه‌ها انتخاب نشده.' : 'No candidates selected from interviews yet.'}</p>}
        <div className="flex flex-col gap-2">
          {interviewedCandidates.map(c => {
            const initials = c.name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
            const statusV: BadgeVariant = c.status === 'Hired' ? 'success' : c.status === 'Offer Sent' ? 'info' : 'approved';
            return (
              <div key={c.id} className="flex items-center gap-3 p-3 rounded-xl bg-[var(--soul-surface)] border border-[var(--soul-border)]">
                <Avatar initials={initials} size={36} />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-[var(--soul-text)]">{c.name}</p>
                  <p className="text-xs text-[var(--soul-text-muted)]">{c.email}</p>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <Badge v={statusV} small>{c.status}</Badge>
                  {canAct && req.status === 'Active' && c.status === 'Selected' && <Btn small onClick={() => setShowOffer(true)}>{fa ? 'ارسال پیشنهاد' : 'Send Offer'}</Btn>}
                  {canAct && req.status === 'Active' && c.status === 'Offer Sent' && (
                    <Btn small onClick={() => { setEmployeeName(c.name); setEmployeeNameFa(c.nameFa); setShowHire(c.id); }}>{fa ? 'تأیید استخدام' : 'Confirm Hire'}</Btn>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {req.status === 'Active' && canAct && (
        <div className="soul-glass rounded-xl p-4">
          <h4 className="text-xs font-semibold text-[var(--soul-text-muted)] uppercase tracking-wider mb-4">{fa ? 'شرایط پیشنهاد و قرارداد' : 'Offer & Contract Terms'}</h4>
          <div className="grid grid-cols-2 gap-3">
            <Inp label={fa ? 'حقوق' : 'Salary'} value={salary} onChange={setSalary} placeholder={fa ? 'مثال: 5,000/ماه' : 'e.g. $5,000/month'} />
            <Inp label={fa ? 'حقوق دوره آزمایشی' : 'Probation Salary'} value={probationSalary} onChange={setProbationSalary} placeholder={fa ? 'مثال: 4,500/ماه' : 'e.g. $4,500/month'} />
            <Inp label={fa ? 'مدت دوره آزمایشی' : 'Probation Duration'} value={probationDuration} onChange={setProbationDuration} placeholder="e.g. 3 months" />
            <Inp label={fa ? 'تاریخ شروع' : 'Start Date'} value={startDate} onChange={setStartDate} type="date" />
            <Sel label={fa ? 'نوع قرارداد' : 'Contract Type'} value={contractType} onChange={setContractType} options={[{ v: 'Full-time', l: fa ? 'تمام‌وقت' : 'Full-time' }, { v: 'Part-time', l: fa ? 'پاره‌وقت' : 'Part-time' }, { v: 'Contract', l: fa ? 'قراردادی' : 'Contract' }, { v: 'Freelance', l: fa ? 'آزاد' : 'Freelance' }]} />
            <Inp label={fa ? 'مدت قرارداد' : 'Contract Duration'} value={duration} onChange={setDuration} placeholder="e.g. 12 months" />
          </div>
          <div className="mt-3"><Inp label={fa ? 'مزایا' : 'Benefits'} value={benefits} onChange={setBenefits} placeholder="e.g. Health insurance, Annual bonus" /></div>
        </div>
      )}

      <CandidateTimeline req={req} />

      {showOffer && (
        <Modal title={fa ? 'ارسال پیشنهاد' : 'Send Offer'} onClose={() => setShowOffer(false)}>
          <p className="text-sm text-[var(--soul-text-secondary)]">{fa ? 'کاندیدایی را برای ارسال نامه پیشنهاد انتخاب کنید.' : 'Select the candidate to send the offer letter to.'}</p>
          <div className="flex flex-col gap-2">
            {interviewedCandidates.filter(c => c.status === 'Selected').map(c => (
              <button key={c.id} onClick={() => handleSendOffer(c.id)} className="flex items-center gap-3 p-3 rounded-xl bg-[var(--soul-surface)] border border-[var(--soul-border)] hover:border-blue-500/40 transition-colors text-left">
                <Avatar initials={c.name.split(' ').map(w => w[0]).join('').slice(0, 2)} size={32} />
                <div>
                  <p className="text-sm font-medium text-[var(--soul-text)]">{c.name}</p>
                  <p className="text-xs text-[var(--soul-text-muted)]">AI Score: {c.aiScore}</p>
                </div>
              </button>
            ))}
          </div>
          <div className="flex justify-end"><Btn variant="secondary" onClick={() => setShowOffer(false)}>{fa ? 'لغو' : 'Cancel'}</Btn></div>
        </Modal>
      )}

      {showHire && (
        <Modal title={fa ? 'تأیید استخدام و بستن درخواست' : 'Confirm Hire & Close Request'} onClose={() => setShowHire(null)}>
          <p className="text-sm text-[var(--soul-text-secondary)]">{fa ? 'استخدام نهایی را تأیید کنید. این موقعیت را به عنوان پر شده علامت‌گذاری می‌کند و درخواست استخدام را می‌بندد.' : 'Confirm the final hire. This will mark the position as Filled and close the hiring request.'}</p>
          <Inp label={fa ? 'نام کارمند (انگلیسی)' : 'Employee Name (English)'} value={employeeName} onChange={setEmployeeName} placeholder="Full name as it appears in HR" required />
          <Inp label={fa ? 'نام کارمند (فارسی)' : 'Employee Name (Farsi)'} value={employeeNameFa} onChange={setEmployeeNameFa} placeholder="نام و نام خانوادگی" />
          <div className="flex gap-2 justify-end">
            <Btn variant="secondary" onClick={() => setShowHire(null)}>{fa ? 'لغو' : 'Cancel'}</Btn>
            <Btn onClick={handleConfirmHire} disabled={!employeeName.trim()}>✓ {fa ? 'تأیید استخدام' : 'Confirm Hire'}</Btn>
          </div>
        </Modal>
      )}
    </div>
  );
}

// ─── Process Navigation ────────────────────────────────────────────────────────

function ProcessNav({ req, viewStage, onViewStage }: { req: HiringRequest; viewStage: HiringStage; onViewStage: (s: HiringStage) => void }) {
  const { language } = useApp();
  const fa = language === 'fa';
  const stageLabels = fa
    ? ['', 'تأیید', 'شرح شغل و انتشار', 'کاندیداها', 'مصاحبه‌ها', 'پیشنهاد']
    : ['', 'Approval', 'JD & Publish', 'Candidates', 'Interviews', 'Offer'];
  const isClosed = req.status === 'Completed' || req.status === 'Cancelled';
  return (
    <div className="flex gap-1">
      {STAGES.map((s) => {
        const done = (isClosed && req.status === 'Completed') || s.n < req.stage;
        const current = s.n === req.stage && !isClosed;
        const viewing = s.n === viewStage;
        const accessible = s.n <= req.stage || isClosed;
        return (
          <button
            key={s.n}
            onClick={() => accessible && onViewStage(s.n as HiringStage)}
            disabled={!accessible}
            className={cls(
              'flex-1 flex flex-col items-center gap-1.5 px-2 py-2.5 rounded-xl transition-all disabled:opacity-35 disabled:cursor-not-allowed',
              viewing ? 'bg-blue-600/12 border border-blue-500/30' : 'hover:bg-white/5 border border-transparent'
            )}
          >
            <div className={cls(
              'w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold transition-all',
              isClosed && req.status === 'Cancelled' ? 'bg-red-500/20 text-red-400 border border-red-500/30' :
              done ? 'bg-emerald-500 text-white' :
              current ? 'bg-blue-500 text-white ring-2 ring-blue-400/30' :
              'bg-white/5 text-[var(--soul-text-muted)] border border-white/10'
            )}>
              {done && req.status !== 'Cancelled' ? '✓' : s.n}
            </div>
            <span className={cls(
              'text-[9px] font-medium leading-tight text-center hidden sm:block',
              viewing ? 'text-blue-400' : current ? 'text-blue-300' : done ? 'text-emerald-400' : 'text-[var(--soul-text-muted)]'
            )}>
              {stageLabels[s.n]}
            </span>
          </button>
        );
      })}
    </div>
  );
}

// ─── Contextual Action ─────────────────────────────────────────────────────────

function ContextualAction({ req, viewStage }: { req: HiringRequest; viewStage: HiringStage }) {
  const { currentUser, language } = useApp();
  const fa = language === 'fa';
  const { approveRequest, advanceToStage } = useData();
  const isClosed = req.status === 'Completed' || req.status === 'Cancelled';
  if (isClosed) return null;

  const canApprove = req.approvers.some(a => a.name === currentUser.name && a.status === 'Pending');
  const canHR = currentUser.role === 'CEO' || currentUser.role === 'HR';

  let message = '';
  let action: (() => void) | null = null;
  let actionLabel = '';

  if (viewStage === 1) {
    if (canApprove) { message = fa ? 'تأیید شما لازم است' : 'Your approval is needed'; actionLabel = fa ? 'تأیید کن' : 'Approve Now'; action = () => approveRequest(req.id, currentUser.name); }
    else { message = req.approvers.some(a => a.status === 'Pending') ? (fa ? 'در انتظار تأییدکنندگان' : 'Waiting for approvers') : (fa ? 'همه تأییدیه‌ها کامل شد' : 'All approvals complete'); }
  } else if (viewStage === 2) {
    const { done, total } = completionCount(req);
    if (done < total) message = fa ? `شرح شغل ${done}/${total} فیلد تکمیل شده` : `Job Description ${done}/${total} fields complete`;
    else if (!req.jdApproved && canHR) { message = fa ? 'شرح شغل کامل است — تأیید منابع انسانی لازم است' : 'JD complete — HR approval needed'; actionLabel = fa ? 'تأیید شرح شغل' : 'Approve JD'; }
    else if ((req.publishedChannels?.length ?? 0) === 0) message = fa ? 'آماده انتشار — کانال‌ها را انتخاب کنید' : 'Ready to publish — select channels below';
    else message = fa ? `در ${req.publishedChannels!.length} کانال منتشر شد` : `Published on ${req.publishedChannels!.length} channel${req.publishedChannels!.length > 1 ? 's' : ''}`;
  } else if (viewStage === 3) {
    const inReview = req.candidates.filter(c => c.status === 'In Review').length;
    message = inReview > 0 ? (fa ? `${inReview} کاندیدا در انتظار بررسی` : `${inReview} candidate${inReview > 1 ? 's' : ''} awaiting review`) : (fa ? 'کاندیداهای زیر را بررسی کنید' : 'Review candidates below');
  } else if (viewStage === 4) {
    const scheduled = req.interviews.filter(i => i.status === 'Scheduled').length;
    message = scheduled > 0 ? (fa ? `${scheduled} مصاحبه برنامه‌ریزی شده` : `${scheduled} interview${scheduled > 1 ? 's' : ''} scheduled`) : (fa ? 'هنوز مصاحبه‌ای برنامه‌ریزی نشده' : 'No interviews scheduled yet');
    if (!scheduled && canHR) { actionLabel = fa ? 'برنامه‌ریزی مصاحبه' : 'Schedule Interview'; }
  } else if (viewStage === 5) {
    const offerSent = req.candidates.some(c => c.status === 'Offer Sent');
    message = offerSent ? (fa ? 'پیشنهاد ارسال شد — در انتظار پذیرش' : 'Offer sent — awaiting acceptance') : (fa ? 'آماده ارسال پیشنهاد به کاندیدای انتخاب‌شده' : 'Ready to send offer to selected candidate');
  }

  if (!message) return null;

  return (
    <div className="flex items-center gap-3 px-4 py-2.5 rounded-xl border border-[var(--soul-border)] bg-[var(--soul-surface)]">
      <span className="w-1.5 h-1.5 rounded-full bg-blue-400 flex-shrink-0" />
      <p className="text-xs text-[var(--soul-text-secondary)] flex-1">{message}</p>
      {action && actionLabel && (
        <Btn small onClick={action}>{actionLabel}</Btn>
      )}
    </div>
  );
}

// ─── Request Detail View (full-page) ──────────────────────────────────────────

function RequestDetailView({ req, onBack }: { req: HiringRequest; onBack: () => void }) {
  const { currentUser, language } = useApp();
  const fa = language === 'fa';
  const { advanceToStage } = useData();
  const [viewStage, setViewStage] = useState<HiringStage>(req.stage);
  const [activeTab, setActiveTab] = useState<'request' | 'activity'>('request');

  const canAdvance = (currentUser.role === 'CEO' || currentUser.role === 'HR') && req.status === 'Active' && req.stage < 5;
  const isClosed = req.status === 'Completed' || req.status === 'Cancelled';
  const overallStatusV: BadgeVariant = req.status === 'Completed' ? 'success' : req.status === 'Cancelled' ? 'rejected' : 'active';

  // Sync viewStage when req.stage advances
  useEffect(() => {
    setViewStage(req.stage);
  }, [req.stage]);

  return (
    <div className="flex flex-col h-full min-h-0 bg-[var(--soul-bg)]">
      {/* Header */}
      <div className="flex-shrink-0 soul-topbar px-5 py-3 border-b border-[var(--soul-border)]">
        <div className="flex items-start gap-4">
          <button onClick={onBack} className="flex items-center gap-1.5 text-sm text-[var(--soul-text-muted)] hover:text-[var(--soul-text)] transition-colors mt-0.5 flex-shrink-0">
            {fa ? '→ بازگشت' : '← Back'}
          </button>
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-[var(--soul-text)] leading-tight">{fa ? (req.positionTitleFa || req.positionTitle) : req.positionTitle}</h2>
                <div className="flex items-center gap-2 mt-1 flex-wrap">
                  <span className="text-xs text-[var(--soul-text-muted)]">{fa ? (req.departmentFa || req.department) : req.department} · {fa ? (req.teamFa || req.team) : req.team}</span>
                  <span className="text-[10px] text-[var(--soul-text-muted)] border border-[var(--soul-border)] px-1.5 py-0.5 rounded">{req.id}</span>
                  <PriorityBadge priority={req.priority} />
                  <Badge v={overallStatusV} small>{req.status}</Badge>
                  <span className="text-[11px] text-[var(--soul-text-muted)]">{req.reason === 'New Position' ? (fa ? 'موقعیت جدید' : 'New Position') : req.reason === 'Replacement' ? (fa ? 'جایگزینی' : 'Replacement') : req.reason}</span>
                </div>
              </div>
              {canAdvance && !isClosed && (
                <Btn small variant="secondary" onClick={() => advanceToStage(req.id, (req.stage + 1) as HiringStage)}>
                  {fa ? 'مرحله بعد ←' : 'Next Stage →'}
                </Btn>
              )}
            </div>
          </div>
        </div>

        {/* Process Navigation */}
        <div className="mt-3">
          <ProcessNav req={req} viewStage={viewStage} onViewStage={setViewStage} />
        </div>
      </div>

      {/* Tabs */}
      <div className="flex-shrink-0 flex border-b border-[var(--soul-border)] px-5">
        {(['request', 'activity'] as const).map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={cls(
              'px-3 py-3 text-xs font-semibold uppercase tracking-wide transition-colors border-b-2 -mb-px',
              activeTab === tab ? 'border-blue-500 text-blue-400' : 'border-transparent text-[var(--soul-text-muted)] hover:text-[var(--soul-text)]'
            )}
          >
            {tab === 'request' ? `${fa ? 'مرحله' : 'Stage'} ${viewStage}` : (fa ? 'فعالیت' : 'Activity')}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-5 flex flex-col gap-4">
        {activeTab === 'request' && (
          <>
            <ContextualAction req={req} viewStage={viewStage} />
            {viewStage === 1 && <Stage01Panel req={req} />}
            {viewStage === 2 && <Stage02Panel req={req} />}
            {viewStage === 3 && <Stage03Panel req={req} />}
            {viewStage === 4 && <Stage04Panel req={req} />}
            {viewStage === 5 && <Stage05Panel req={req} />}
          </>
        )}
        {activeTab === 'activity' && (
          <div className="flex flex-col gap-2">
            {[...req.activity].reverse().map((a, i) => (
              <div key={a.id} className="flex gap-3 animate-fade-in">
                <div className="flex flex-col items-center">
                  <div className="w-2 h-2 rounded-full bg-blue-500 mt-1.5 flex-shrink-0" />
                  {i < req.activity.length - 1 && <div className="flex-1 w-px bg-[var(--soul-border)] mt-1" />}
                </div>
                <div className="pb-3 min-w-0 flex-1">
                  <p className="text-xs text-[var(--soul-text-secondary)] leading-relaxed">{a.action}</p>
                  <p className="text-[10px] text-[var(--soul-text-muted)] mt-0.5">{a.date} · {a.actor}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Compact Request Row (list item) ──────────────────────────────────────────

function RequestRow({ req, onClick }: { req: HiringRequest; onClick: () => void }) {
  const { language } = useApp();
  const fa = language === 'fa';
  const isClosed = req.status === 'Completed' || req.status === 'Cancelled';
  const statusV: BadgeVariant = req.status === 'Completed' ? 'success' : req.status === 'Cancelled' ? 'rejected' : req.status === 'Active' ? 'active' : 'pending';

  return (
    <button
      onClick={onClick}
      className="w-full text-left px-4 py-3.5 rounded-xl border border-[var(--soul-border)] soul-glass soul-glass-hover hover:border-[var(--soul-border-strong)] transition-all animate-fade-in flex items-center gap-4"
    >
      {/* Stage progress strip */}
      <div className="flex flex-col gap-1 flex-shrink-0 w-1.5">
        {[1,2,3,4,5].map(s => (
          <div key={s} className={cls(
            'h-4 w-1.5 rounded-full',
            isClosed && req.status === 'Completed' ? 'bg-emerald-500' :
            isClosed ? 'bg-red-500/40' :
            s < req.stage ? 'bg-emerald-500' :
            s === req.stage ? 'bg-blue-500' :
            'bg-white/8'
          )} />
        ))}
      </div>

      {/* Main info */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap mb-1">
          <p className="font-semibold text-sm text-[var(--soul-text)] truncate">{fa ? (req.positionTitleFa || req.positionTitle) : req.positionTitle}</p>
          <PriorityBadge priority={req.priority} />
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-[11px] text-[var(--soul-text-muted)]">{fa ? (req.departmentFa || req.department) : req.department} · {fa ? (req.teamFa || req.team) : req.team}</span>
          <span className="text-[10px] text-[var(--soul-text-muted)] border border-[var(--soul-border)] px-1.5 py-0.5 rounded">{req.id}</span>
          <span className="text-[11px] text-[var(--soul-text-muted)]">{req.reason === 'New Position' ? (fa ? 'موقعیت جدید' : 'New Position') : req.reason === 'Replacement' ? (fa ? 'جایگزینی' : 'Replacement') : req.reason}</span>
        </div>
        {/* Hiring Owner chip */}
        <div className="mt-1.5 flex items-center gap-1.5">
          {req.hiringOwnerName ? (
            <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full font-medium" style={{ background: 'rgba(99,102,241,0.12)', color: '#a5b4fc', border: '1px solid rgba(99,102,241,0.2)' }}>
              <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><circle cx="12" cy="8" r="4"/><path d="M6 20v-2a6 6 0 0 1 12 0v2"/></svg>
              {fa ? (req.hiringOwnerNameFa || req.hiringOwnerName) : req.hiringOwnerName}
            </span>
          ) : req.stage === 1 && req.status === 'Active' ? (
            <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full font-medium border border-dashed border-amber-500/40 text-amber-400">
              ⚠ {fa ? 'مسئول جذب تعیین نشده' : 'No Hiring Owner'}
            </span>
          ) : null}
        </div>
      </div>

      {/* Right meta */}
      <div className="flex flex-col items-end gap-1.5 flex-shrink-0">
        <div className="flex items-center gap-1.5">
          <StageBadge stage={req.stage} />
          <Badge v={statusV} small>{req.status}</Badge>
        </div>
        <span className="text-[10px] text-[var(--soul-text-muted)]">{req.requestDate}</span>
      </div>
    </button>
  );
}

// ─── Filter Chip ──────────────────────────────────────────────────────────────

function FilterChip({ label, onRemove }: { label: string; onRemove: () => void }) {
  return (
    <span className="inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20">
      {label}
      <button onClick={onRemove} className="opacity-70 hover:opacity-100 ml-0.5">×</button>
    </span>
  );
}

// ─── Requests List View ────────────────────────────────────────────────────────

function RequestsView({ requests, onSelect }: { requests: HiringRequest[]; onSelect: (id: string) => void }) {
  const { language } = useApp();
  const fa = language === 'fa';
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('All');
  const [filterStage, setFilterStage] = useState('All');
  const [filterDept, setFilterDept] = useState('All');
  const [filterPriority, setFilterPriority] = useState('All');
  const [filterReason, setFilterReason] = useState('All');
  const [showFilters, setShowFilters] = useState(false);
  const filterRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handle(e: MouseEvent) {
      if (filterRef.current && !filterRef.current.contains(e.target as Node)) setShowFilters(false);
    }
    document.addEventListener('mousedown', handle);
    return () => document.removeEventListener('mousedown', handle);
  }, []);

  const depts = useMemo(() => Array.from(new Set(requests.map(r => r.department))), [requests]);

  const filtered = useMemo(() => requests.filter(r => {
    if (filterStatus !== 'All' && r.status !== filterStatus) return false;
    if (filterStage !== 'All' && String(r.stage) !== filterStage) return false;
    if (filterDept !== 'All' && r.department !== filterDept) return false;
    if (filterPriority !== 'All' && r.priority !== filterPriority) return false;
    if (filterReason !== 'All' && r.reason !== filterReason) return false;
    if (search && !r.positionTitle.toLowerCase().includes(search.toLowerCase()) && !r.id.toLowerCase().includes(search.toLowerCase()) && !r.department.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  }), [requests, filterStatus, filterStage, filterDept, filterPriority, filterReason, search]);

  const activeChips: { label: string; clear: () => void }[] = [];
  if (filterStatus !== 'All') activeChips.push({ label: `Status: ${filterStatus}`, clear: () => setFilterStatus('All') });
  if (filterStage !== 'All') activeChips.push({ label: `Stage: ${filterStage}`, clear: () => setFilterStage('All') });
  if (filterDept !== 'All') activeChips.push({ label: `Dept: ${filterDept}`, clear: () => setFilterDept('All') });
  if (filterPriority !== 'All') activeChips.push({ label: `Priority: ${filterPriority}`, clear: () => setFilterPriority('All') });
  if (filterReason !== 'All') activeChips.push({ label: filterReason, clear: () => setFilterReason('All') });

  return (
    <div className="flex flex-col h-full min-h-0">
      {/* Filter bar */}
      <div className="flex-shrink-0 px-5 py-3 border-b border-[var(--soul-border)] flex flex-col gap-2">
        <div className="flex items-center gap-2">
          {/* Search */}
          <div className="flex-1 relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--soul-text-muted)] text-xs pointer-events-none">🔍</span>
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder={fa ? 'جستجوی درخواست‌ها…' : 'Search requests…'}
              className="w-full bg-[var(--soul-surface)] border border-[var(--soul-border)] rounded-lg pl-8 pr-3 py-2 text-sm text-[var(--soul-text)] placeholder:text-[var(--soul-text-muted)] focus:outline-none focus:ring-1 focus:ring-[var(--soul-primary)] transition-colors"
            />
          </div>
          {/* Primary filters */}
          <div className="w-32">
            <SoulSelect small value={filterStage} onChange={setFilterStage}
              options={[{ value: 'All', label: fa ? 'همه مراحل' : 'All Stages' }, ...[1,2,3,4,5].map(s => ({ value: String(s), label: `${fa ? 'مرحله' : 'Stage'} ${s}` }))]} />
          </div>
          <div className="w-28">
            <SoulSelect small value={filterStatus} onChange={setFilterStatus}
              options={['All', 'Active', 'Completed', 'Cancelled'].map(s => ({ value: s, label: fa ? (s === 'All' ? 'همه' : s === 'Active' ? 'فعال' : s === 'Completed' ? 'تکمیل شده' : 'لغو شده') : s }))} />
          </div>
          {/* More filters button */}
          <div className="relative" ref={filterRef}>
            <button
              onClick={() => setShowFilters(p => !p)}
              className={cls(
                'flex items-center gap-1.5 text-xs px-3 py-2 rounded-lg border transition-all',
                (filterDept !== 'All' || filterPriority !== 'All' || filterReason !== 'All')
                  ? 'bg-blue-500/10 border-blue-500/30 text-blue-400'
                  : 'border-[var(--soul-border)] text-[var(--soul-text-muted)] hover:text-[var(--soul-text)] bg-[var(--soul-surface)]'
              )}
            >
              ⚙ {fa ? 'فیلترها' : 'Filters'} {(filterDept !== 'All' || filterPriority !== 'All' || filterReason !== 'All') && `(${[filterDept !== 'All', filterPriority !== 'All', filterReason !== 'All'].filter(Boolean).length})`}
            </button>
            {showFilters && (
              <div className="absolute right-0 top-full mt-2 w-56 bg-[var(--soul-elevated)] border border-[var(--soul-border)] rounded-xl shadow-xl z-30 p-4 flex flex-col gap-3">
                <p className="text-[10px] font-semibold text-[var(--soul-text-muted)] uppercase tracking-wider">More Filters</p>
                <div>
                  <label className="text-[10px] text-[var(--soul-text-muted)] block mb-1">Department</label>
                  <SoulSelect small value={filterDept} onChange={setFilterDept} options={[{ value: 'All', label: 'All Depts' }, ...depts.map(d => ({ value: d, label: d }))]} />
                </div>
                <div>
                  <label className="text-[10px] text-[var(--soul-text-muted)] block mb-1">Priority</label>
                  <SoulSelect small value={filterPriority} onChange={setFilterPriority} options={['All', 'High', 'Medium', 'Low'].map(p => ({ value: p, label: fa ? (p === 'All' ? 'همه' : p === 'High' ? 'بالا' : p === 'Medium' ? 'متوسط' : 'پایین') : p }))} />
                </div>
                <div>
                  <label className="text-[10px] text-[var(--soul-text-muted)] block mb-1">Reason</label>
                  <SoulSelect small value={filterReason} onChange={setFilterReason} options={[{ value: 'All', label: fa ? 'همه دلایل' : 'All Reasons' }, { value: 'New Position', label: fa ? 'موقعیت جدید' : 'New Position' }, { value: 'Replacement', label: fa ? 'جایگزینی' : 'Replacement' }]} />
                </div>
                <button onClick={() => { setFilterDept('All'); setFilterPriority('All'); setFilterReason('All'); setShowFilters(false); }}
                  className="text-[10px] text-[var(--soul-text-muted)] hover:text-[var(--soul-text)] transition-colors text-left">Clear filters</button>
              </div>
            )}
          </div>
        </div>
        {/* Active chips */}
        {activeChips.length > 0 && (
          <div className="flex items-center gap-1.5 flex-wrap">
            {activeChips.map((chip, i) => <FilterChip key={i} label={chip.label} onRemove={chip.clear} />)}
            <button onClick={() => { setFilterStatus('All'); setFilterStage('All'); setFilterDept('All'); setFilterPriority('All'); setFilterReason('All'); setSearch(''); }}
              className="text-[10px] text-[var(--soul-text-muted)] hover:text-[var(--soul-text)] transition-colors">
              Clear all
            </button>
          </div>
        )}
      </div>

      {/* Result count */}
      <div className="flex-shrink-0 px-5 py-2 border-b border-[var(--soul-border)]">
        <p className="text-xs text-[var(--soul-text-muted)]">{filtered.length} request{filtered.length !== 1 ? 's' : ''}</p>
      </div>

      {/* List */}
      <div className="flex-1 overflow-y-auto px-5 py-4 flex flex-col gap-2">
        {filtered.length === 0 && (
          <div className="flex-1 flex flex-col items-center justify-center py-16">
            <p className="text-3xl mb-3">🔍</p>
            <p className="text-sm text-[var(--soul-text-muted)]">No requests match your filters.</p>
          </div>
        )}
        {filtered.map(req => (
          <RequestRow key={req.id} req={req} onClick={() => onSelect(req.id)} />
        ))}
      </div>
    </div>
  );
}

// ─── Candidates View (aggregate) ──────────────────────────────────────────────

function CandidatesView({ requests }: { requests: HiringRequest[] }) {
  const allCandidates = useMemo(() => {
    const result: { candidate: Candidate; req: HiringRequest }[] = [];
    for (const req of requests) {
      for (const c of req.candidates) {
        result.push({ candidate: c, req });
      }
    }
    return result;
  }, [requests]);

  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('All');

  const filtered = useMemo(() => allCandidates.filter(({ candidate: c }) => {
    if (filterStatus !== 'All' && c.status !== filterStatus) return false;
    if (search && !c.name.toLowerCase().includes(search.toLowerCase()) && !c.email.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  }), [allCandidates, filterStatus, search]);

  return (
    <div className="flex flex-col h-full min-h-0">
      <div className="flex-shrink-0 px-5 py-3 border-b border-[var(--soul-border)] flex items-center gap-2">
        <div className="flex-1 relative">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--soul-text-muted)] text-xs pointer-events-none">🔍</span>
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search candidates…"
            className="w-full bg-[var(--soul-surface)] border border-[var(--soul-border)] rounded-lg pl-8 pr-3 py-2 text-sm text-[var(--soul-text)] placeholder:text-[var(--soul-text-muted)] focus:outline-none focus:ring-1 focus:ring-[var(--soul-primary)] transition-colors" />
        </div>
        <div className="w-32">
          <SoulSelect small value={filterStatus} onChange={setFilterStatus}
            options={['All', 'In Review', 'Selected', 'Offer Sent', 'Hired', 'Rejected'].map(s => ({ value: s, label: s }))} />
        </div>
      </div>
      <div className="flex-shrink-0 px-5 py-2 border-b border-[var(--soul-border)]">
        <p className="text-xs text-[var(--soul-text-muted)]">{filtered.length} candidate{filtered.length !== 1 ? 's' : ''} across all requests</p>
      </div>
      <div className="flex-1 overflow-y-auto px-5 py-4 flex flex-col gap-3">
        {filtered.length === 0 && (
          <div className="flex flex-col items-center justify-center py-16">
            <p className="text-3xl mb-3">👤</p>
            <p className="text-sm text-[var(--soul-text-muted)]">No candidates match your search.</p>
          </div>
        )}
        {filtered.map(({ candidate: c, req }) => {
          const initials = c.name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
          const statusV: BadgeVariant = c.status === 'Selected' ? 'approved' : c.status === 'Rejected' ? 'rejected' : c.status === 'Hired' ? 'success' : c.status === 'Offer Sent' ? 'info' : 'pending';
          return (
            <div key={`${req.id}-${c.id}`} className="soul-glass rounded-xl p-3.5 flex items-center gap-3">
              <Avatar initials={initials} size={36} />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-semibold text-sm text-[var(--soul-text)]">{c.name}</span>
                  <Badge v={statusV} small>{c.status}</Badge>
                  <AIScoreDisplay candidate={c} />
                </div>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="text-[11px] text-[var(--soul-text-muted)]">{req.positionTitle}</span>
                  <span className="text-[10px] text-[var(--soul-text-muted)] border border-[var(--soul-border)] px-1.5 py-0.5 rounded">{req.id}</span>
                </div>
              </div>
              {c.resumeUrl && (
                <span className="text-[10px] text-[var(--soul-text-muted)] flex items-center gap-1">📄 Resume</span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── Interviews View (aggregate) ──────────────────────────────────────────────

function InterviewsView({ requests }: { requests: HiringRequest[] }) {
  const allInterviews = useMemo(() => {
    const result: { interview: Interview; req: HiringRequest }[] = [];
    for (const req of requests) {
      for (const iv of req.interviews) {
        result.push({ interview: iv, req });
      }
    }
    return result.sort((a, b) => a.interview.date.localeCompare(b.interview.date));
  }, [requests]);

  return (
    <div className="flex flex-col h-full min-h-0">
      <div className="flex-shrink-0 px-5 py-2 border-b border-[var(--soul-border)]">
        <p className="text-xs text-[var(--soul-text-muted)]">{allInterviews.length} interview{allInterviews.length !== 1 ? 's' : ''} across all requests</p>
      </div>
      <div className="flex-1 overflow-y-auto px-5 py-4 flex flex-col gap-3">
        {allInterviews.length === 0 && (
          <div className="flex flex-col items-center justify-center py-16">
            <p className="text-3xl mb-3">📅</p>
            <p className="text-sm text-[var(--soul-text-muted)]">No interviews scheduled yet.</p>
          </div>
        )}
        {allInterviews.map(({ interview: iv, req }) => {
          const typeIcon = iv.type === 'Phone' ? '📞' : iv.type === 'Online' ? '💻' : '🏢';
          const statusV: BadgeVariant = iv.status === 'Completed' ? 'approved' : iv.status === 'Cancelled' ? 'rejected' : 'pending';
          return (
            <div key={iv.id} className="soul-glass rounded-xl p-3.5 flex items-start gap-3">
              <span className="text-xl mt-0.5">{typeIcon}</span>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-semibold text-sm text-[var(--soul-text)]">{iv.stage}</span>
                  <Badge v={statusV} small>{iv.status}</Badge>
                </div>
                <p className="text-xs text-[var(--soul-text-muted)] mt-0.5">{req.positionTitle} · {iv.interviewer}</p>
              </div>
              <div className="text-right flex-shrink-0">
                <p className="text-xs font-medium text-[var(--soul-text)]">{iv.date}</p>
                <p className="text-[10px] text-[var(--soul-text-muted)]">{iv.time}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── Offers View ──────────────────────────────────────────────────────────────

function OffersView({ requests }: { requests: HiringRequest[] }) {
  const offerRequests = useMemo(() => requests.filter(r => r.stage === 5 || r.candidates.some(c => c.status === 'Offer Sent' || c.status === 'Hired')), [requests]);

  return (
    <div className="flex flex-col h-full min-h-0">
      <div className="flex-shrink-0 px-5 py-2 border-b border-[var(--soul-border)]">
        <p className="text-xs text-[var(--soul-text-muted)]">{offerRequests.length} request{offerRequests.length !== 1 ? 's' : ''} at offer stage</p>
      </div>
      <div className="flex-1 overflow-y-auto px-5 py-4 flex flex-col gap-3">
        {offerRequests.length === 0 && (
          <div className="flex flex-col items-center justify-center py-16">
            <p className="text-3xl mb-3">📋</p>
            <p className="text-sm text-[var(--soul-text-muted)]">No active offers at this time.</p>
          </div>
        )}
        {offerRequests.map(req => {
          const offerCandidates = req.candidates.filter(c => c.status === 'Offer Sent' || c.status === 'Hired');
          return (
            <div key={req.id} className="soul-glass rounded-xl p-4 flex flex-col gap-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-semibold text-sm text-[var(--soul-text)]">{req.positionTitle}</p>
                  <p className="text-xs text-[var(--soul-text-muted)] mt-0.5">{req.department} · {req.id}</p>
                </div>
                <StageBadge stage={req.stage} />
              </div>
              {offerCandidates.map(c => {
                const initials = c.name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
                const statusV: BadgeVariant = c.status === 'Hired' ? 'success' : 'info';
                return (
                  <div key={c.id} className="flex items-center gap-3 p-2.5 rounded-lg bg-[var(--soul-elevated)] border border-[var(--soul-border)]">
                    <Avatar initials={initials} size={30} />
                    <div className="flex-1">
                      <p className="text-sm font-medium text-[var(--soul-text)]">{c.name}</p>
                      <p className="text-[11px] text-[var(--soul-text-muted)]">{c.email}</p>
                    </div>
                    <Badge v={statusV} small>{c.status}</Badge>
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── Main Workspace ────────────────────────────────────────────────────────────

type TopView = 'requests' | 'candidates' | 'interviews' | 'offers';

export default function TalentWorkspace() {
  const { currentUser, language } = useApp();
  const fa = language === 'fa';
  const { hiringRequests } = useData();
  const [topView, setTopView] = useState<TopView>('requests');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showApprovalConfig, setShowApprovalConfig] = useState(false);

  const canAddRequest = currentUser.role === 'CEO' || currentUser.role === 'HR';

  const scopedRequests = useMemo(() => {
    if (currentUser.role === 'DeptManager') {
      const deptName = currentUser.deptId === 'dept-eng' ? 'Engineering' : currentUser.deptId === 'dept-marketing' ? 'Marketing' : currentUser.deptId === 'dept-finance' ? 'Finance' : '';
      return hiringRequests.filter(r => r.department === deptName);
    }
    return hiringRequests;
  }, [hiringRequests, currentUser]);

  const selectedReq = hiringRequests.find(r => r.id === selectedId) ?? null;

  // Stats for header
  const activeCount = scopedRequests.filter(r => r.status === 'Active').length;
  const pendingApprovalCount = scopedRequests.filter(r => r.stage === 1 && r.status === 'Active').length;
  const totalCandidates = scopedRequests.reduce((acc, r) => acc + r.candidates.filter(c => c.status !== 'Rejected').length, 0);

  // When in detail view, show full-page detail
  if (selectedId && selectedReq) {
    return (
      <div className="flex flex-col h-full min-h-0 bg-[var(--soul-bg)]">
        <RequestDetailView req={selectedReq} onBack={() => setSelectedId(null)} />
        {showAddModal && <AddRequestModal onClose={() => setShowAddModal(false)} />}
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full min-h-0 bg-[var(--soul-bg)]">
      {/* Top bar */}
      <div className="flex-shrink-0 soul-topbar px-5 py-3 flex items-center justify-between gap-4 border-b border-[var(--soul-border)]">
        <div className="min-w-0">
          <h1 className="font-bold text-base text-[var(--soul-text)]">{fa ? 'جذب استعداد' : 'Talent Acquisition'}</h1>
          <p className="text-xs text-[var(--soul-text-muted)]">
            {activeCount} {fa ? 'فعال' : 'active'} · {pendingApprovalCount} {fa ? 'در انتظار تأیید' : 'pending approval'} · {totalCandidates} {fa ? 'کاندیدا' : `candidate${totalCandidates !== 1 ? 's' : ''}`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {(currentUser.role === 'CEO' || currentUser.role === 'HR') && (
            <Btn variant="secondary" small onClick={() => setShowApprovalConfig(true)}>⚙ {fa ? 'تنظیمات تأیید' : 'Approval Config'}</Btn>
          )}
          {canAddRequest && (
            <Btn small onClick={() => setShowAddModal(true)}>+ {fa ? 'درخواست جدید' : 'New Request'}</Btn>
          )}
        </div>
      </div>

      {/* Primary navigation */}
      <div className="flex-shrink-0 flex border-b border-[var(--soul-border)] px-5">
        {(['requests', 'candidates', 'interviews', 'offers'] as TopView[]).map(tab => (
          <button
            key={tab}
            onClick={() => setTopView(tab)}
            className={cls(
              'px-4 py-3 text-xs font-semibold uppercase tracking-wide transition-colors border-b-2 -mb-px capitalize',
              topView === tab ? 'border-blue-500 text-blue-400' : 'border-transparent text-[var(--soul-text-muted)] hover:text-[var(--soul-text)]'
            )}
          >
            {fa ? (tab === 'requests' ? 'درخواست‌ها' : tab === 'candidates' ? 'کاندیداها' : tab === 'interviews' ? 'مصاحبه‌ها' : 'پیشنهادها') : tab}
          </button>
        ))}
      </div>

      {/* View content */}
      <div className="flex-1 min-h-0 overflow-hidden">
        {topView === 'requests' && <RequestsView requests={scopedRequests} onSelect={id => setSelectedId(id)} />}
        {topView === 'candidates' && <CandidatesView requests={scopedRequests} />}
        {topView === 'interviews' && <InterviewsView requests={scopedRequests} />}
        {topView === 'offers' && <OffersView requests={scopedRequests} />}
      </div>

      {showAddModal && <AddRequestModal onClose={() => setShowAddModal(false)} />}
      {showApprovalConfig && <ApprovalConfigModal onClose={() => setShowApprovalConfig(false)} />}
    </div>
  );
}
