import { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { useData } from '../context/DataContext';
import { HiringRequest, Candidate, Interview, HiringStage } from '../data/talentData';

// ─── Utility ──────────────────────────────────────────────────────────────────

function today() {
  return new Date().toISOString().split('T')[0];
}

function cls(...args: (string | false | null | undefined)[]) {
  return args.filter(Boolean).join(' ');
}

// ─── Badge ────────────────────────────────────────────────────────────────────

type BadgeVariant = 'filled' | 'hiring' | 'vacant' | 'approved' | 'pending' | 'rejected' | 'draft' | 'active' | 'info' | 'success' | 'warning' | 'danger';
const BADGE_STYLES: Record<BadgeVariant, string> = {
  filled: 'bg-emerald-500/15 text-emerald-400',
  hiring: 'bg-amber-500/15 text-amber-400',
  vacant: 'bg-slate-500/15 text-slate-400',
  approved: 'bg-emerald-500/15 text-emerald-400',
  pending: 'bg-amber-500/15 text-amber-400',
  rejected: 'bg-red-500/15 text-red-400',
  draft: 'bg-slate-500/15 text-slate-400',
  active: 'bg-blue-500/15 text-blue-400',
  info: 'bg-blue-500/15 text-blue-400',
  success: 'bg-emerald-500/15 text-emerald-400',
  warning: 'bg-amber-500/15 text-amber-400',
  danger: 'bg-red-500/15 text-red-400',
};

function Badge({ v, children, small }: { v: BadgeVariant; children: React.ReactNode; small?: boolean }) {
  return (
    <span className={cls('inline-flex items-center font-medium rounded-full', small ? 'text-[10px] px-2 py-0.5' : 'text-[11px] px-2.5 py-0.5', BADGE_STYLES[v])}>
      {children}
    </span>
  );
}

function PriorityBadge({ priority }: { priority: string }) {
  const v: BadgeVariant = priority === 'High' ? 'danger' : priority === 'Medium' ? 'warning' : 'vacant';
  return <Badge v={v} small>{priority}</Badge>;
}

function StageBadge({ stage }: { stage: number }) {
  const stageNames = ['', 'Approval', 'JD & Publish', 'Screening', 'Interviews', 'Offer'];
  return (
    <span className="inline-flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-blue-500/15 text-blue-400">
      <span className="w-3.5 h-3.5 rounded-full bg-blue-500/30 flex items-center justify-center text-[9px] font-bold text-blue-300">{stage}</span>
      {stageNames[stage]}
    </span>
  );
}

// ─── Avatar ───────────────────────────────────────────────────────────────────

function Avatar({ initials, score, size = 32 }: { initials: string; score?: number; size?: number }) {
  const scoreBg = score !== undefined ? (score >= 85 ? 'bg-emerald-500' : score >= 70 ? 'bg-amber-500' : 'bg-red-500') : '';
  return (
    <div className="relative inline-block" style={{ width: size, height: size }}>
      <div className={cls('rounded-full flex items-center justify-center font-semibold text-white', !scoreBg && 'bg-blue-600')} style={{ width: size, height: size, fontSize: size * 0.35, background: scoreBg || undefined }}>
        {initials}
      </div>
    </div>
  );
}

// ─── Stage Progress Stepper ───────────────────────────────────────────────────

const STAGES = [
  { n: 1, label: 'Request & Approval' },
  { n: 2, label: 'JD & Publishing' },
  { n: 3, label: 'Screening' },
  { n: 4, label: 'Interviews' },
  { n: 5, label: 'Offer & Contract' },
];

function StageStepper({ current, status }: { current: HiringStage; status: string }) {
  return (
    <div className="flex items-center gap-0 w-full">
      {STAGES.map((s, i) => {
        const done = s.n < current || status === 'Completed';
        const active = s.n === current && status !== 'Completed' && status !== 'Cancelled';
        const cancelled = status === 'Cancelled';
        return (
          <div key={s.n} className="flex items-center flex-1 min-w-0">
            <div className="flex flex-col items-center flex-shrink-0">
              <div className={cls(
                'w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold transition-all',
                cancelled ? 'bg-red-500/20 text-red-400 border border-red-500/30' :
                done ? 'bg-emerald-500 text-white' :
                active ? 'bg-blue-500 text-white ring-4 ring-blue-500/20' :
                'bg-white/5 text-[var(--soul-text-muted)] border border-white/10'
              )}>
                {done && !cancelled ? '✓' : cancelled && active ? '✕' : s.n}
              </div>
              <span className={cls('text-[9px] mt-1 whitespace-nowrap font-medium hidden sm:block',
                active ? 'text-blue-400' : done ? 'text-emerald-400' : 'text-[var(--soul-text-muted)]'
              )}>{s.label}</span>
            </div>
            {i < STAGES.length - 1 && (
              <div className={cls('flex-1 h-px mx-1 transition-all', done ? 'bg-emerald-500/50' : 'bg-white/8')} />
            )}
          </div>
        );
      })}
    </div>
  );
}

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

function Sel({ label, value, onChange, options, required }: { label: string; value: string; onChange: (v: string) => void; options: { v: string; l: string }[]; required?: boolean }) {
  return (
    <div className="flex flex-col gap-1">
      <label className="text-[11px] font-medium text-[var(--soul-text-secondary)] uppercase tracking-wide">
        {label}{required && <span className="text-red-400 ml-0.5">*</span>}
      </label>
      <select
        value={value}
        onChange={e => onChange(e.target.value)}
        className="bg-[var(--soul-surface)] border border-[var(--soul-border)] rounded-lg px-3 py-2 text-sm text-[var(--soul-text)] focus:outline-none focus:ring-1 focus:ring-[var(--soul-primary)] focus:border-[var(--soul-primary)] transition-colors appearance-none"
      >
        {options.map(o => <option key={o.v} value={o.v}>{o.l}</option>)}
      </select>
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

function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: React.ReactNode; wide?: boolean }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
      <div
        className={cls('relative z-10 bg-[var(--soul-elevated)] border border-[var(--soul-border)] rounded-2xl shadow-2xl w-full flex flex-col max-h-[90vh]', wide ? 'max-w-2xl' : 'max-w-lg')}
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
  return (
    <Modal title={title} onClose={onCancel}>
      <p className="text-sm text-[var(--soul-text-secondary)]">{message}</p>
      <div className="flex gap-2 justify-end">
        <Btn variant="secondary" onClick={onCancel}>Cancel</Btn>
        <Btn variant={danger ? 'danger' : 'primary'} onClick={onConfirm}>{danger ? 'Confirm' : 'OK'}</Btn>
      </div>
    </Modal>
  );
}

// ─── Add Request Modal ─────────────────────────────────────────────────────────

function AddRequestModal({ onClose }: { onClose: () => void }) {
  const { currentUser } = useApp();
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

  function handleSubmit() {
    if (!positionTitle.trim() || !salaryRange.trim()) return;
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
    });
    onClose();
  }

  const DEPTS = [
    { v: 'Engineering', l: 'Engineering', fa: 'مهندسی' },
    { v: 'Marketing', l: 'Marketing', fa: 'بازاریابی' },
    { v: 'Finance', l: 'Finance', fa: 'مالی' },
    { v: 'HR', l: 'HR', fa: 'منابع انسانی' },
  ];

  return (
    <Modal title="New Hiring Request" onClose={onClose}>
      <Inp label="Position Title" value={positionTitle} onChange={setPositionTitle} placeholder="e.g. Senior React Developer" required />
      <Inp label="Position Title (Farsi)" value={positionTitleFa} onChange={setPositionTitleFa} placeholder="e.g. توسعه‌دهنده ارشد React" />
      <Sel label="Department" value={department} onChange={v => { setDepartment(v); setDepartmentFa(DEPTS.find(d => d.v === v)?.fa ?? v); }}
        options={DEPTS.map(d => ({ v: d.v, l: d.l }))} required />
      <Inp label="Team" value={team} onChange={setTeam} placeholder="e.g. Frontend Team" />
      <Sel label="Reason" value={reason} onChange={setReason} options={[{ v: 'New Position', l: 'New Position' }, { v: 'Replacement', l: 'Replacement' }]} />
      <Inp label="Salary Range" value={salaryRange} onChange={setSalaryRange} placeholder="e.g. $3,000 – $5,000" required />
      <Sel label="Priority" value={priority} onChange={setPriority} options={[{ v: 'High', l: 'High' }, { v: 'Medium', l: 'Medium' }, { v: 'Low', l: 'Low' }]} />
      <div className="flex gap-2 justify-end pt-2">
        <Btn variant="secondary" onClick={onClose}>Cancel</Btn>
        <Btn onClick={handleSubmit} disabled={!positionTitle.trim() || !salaryRange.trim()}>Create Request</Btn>
      </div>
    </Modal>
  );
}

// ─── Hiring Request Card (list item) ─────────────────────────────────────────

function RequestCard({ req, selected, onClick }: { req: HiringRequest; selected: boolean; onClick: () => void }) {
  const isClosed = req.status === 'Completed' || req.status === 'Cancelled';
  const statusV: BadgeVariant = req.status === 'Completed' ? 'success' : req.status === 'Cancelled' ? 'rejected' : req.status === 'Active' ? 'active' : 'pending';

  return (
    <button
      onClick={onClick}
      className={cls(
        'w-full text-left p-4 rounded-xl border transition-all animate-fade-in',
        selected
          ? 'bg-blue-600/10 border-blue-500/40'
          : 'soul-glass soul-glass-hover border-[var(--soul-border)] hover:border-[var(--soul-border-strong)]'
      )}
    >
      {/* Fixed Identity Header */}
      <div className="flex items-start justify-between gap-2 mb-3">
        <div className="min-w-0">
          <p className="font-semibold text-sm text-[var(--soul-text)] truncate">{req.positionTitle}</p>
          <p className="text-xs text-[var(--soul-text-muted)] mt-0.5">{req.department} · {req.id}</p>
        </div>
        <PriorityBadge priority={req.priority} />
      </div>

      {/* Stage dots */}
      <div className="flex items-center gap-1 mb-3">
        {[1, 2, 3, 4, 5].map(s => (
          <div key={s} className={cls(
            'h-1 flex-1 rounded-full transition-all',
            isClosed && req.status === 'Completed' ? 'bg-emerald-500' :
            isClosed ? 'bg-red-500/40' :
            s < req.stage ? 'bg-emerald-500' :
            s === req.stage ? 'bg-blue-500' :
            'bg-white/8'
          )} />
        ))}
      </div>

      <div className="flex items-center justify-between">
        <StageBadge stage={req.stage} />
        <Badge v={statusV} small>{req.status}</Badge>
      </div>

      <div className="mt-2 text-[11px] text-[var(--soul-text-muted)]">
        {req.reason} · {req.requestDate}
      </div>
    </button>
  );
}

// ─── Stage 01: Approval ────────────────────────────────────────────────────────

function Stage01Panel({ req }: { req: HiringRequest }) {
  const { currentUser } = useApp();
  const { approveRequest, rejectRequest, cancelRequest, configureApprovalChain } = useData();
  const [configOpen, setConfigOpen] = useState(false);
  const [approvers, setApprovers] = useState(req.approvers.map(a => ({ ...a })));
  const [cancelOpen, setCancelOpen] = useState(false);

  const canApprove = req.approvers.some(a => a.name === currentUser.name && a.status === 'Pending');
  const canCancel = currentUser.role === 'CEO' || currentUser.role === 'HR';
  const canConfigure = currentUser.role === 'CEO' || currentUser.role === 'HR';

  return (
    <div className="flex flex-col gap-5">
      {/* Request details */}
      <div className="soul-glass rounded-xl p-4">
        <h4 className="text-xs font-semibold text-[var(--soul-text-muted)] uppercase tracking-wider mb-3">Request Details</h4>
        <div className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
          <div><span className="text-[var(--soul-text-muted)]">Position: </span><span className="text-[var(--soul-text)] font-medium">{req.positionTitle}</span></div>
          <div><span className="text-[var(--soul-text-muted)]">Department: </span><span className="text-[var(--soul-text)]">{req.department}</span></div>
          <div><span className="text-[var(--soul-text-muted)]">Salary: </span><span className="text-[var(--soul-text)]">{req.salaryRange}</span></div>
          <div><span className="text-[var(--soul-text-muted)]">Reason: </span><span className="text-[var(--soul-text)]">{req.reason}</span></div>
          <div><span className="text-[var(--soul-text-muted)]">Priority: </span><PriorityBadge priority={req.priority} /></div>
          <div><span className="text-[var(--soul-text-muted)]">Requested by: </span><span className="text-[var(--soul-text)]">{req.requestedBy}</span></div>
        </div>
      </div>

      {/* Approvers */}
      <div className="soul-glass rounded-xl p-4">
        <div className="flex items-center justify-between mb-3">
          <h4 className="text-xs font-semibold text-[var(--soul-text-muted)] uppercase tracking-wider">Approval Chain</h4>
          {canConfigure && req.status === 'Active' && req.stage === 1 && (
            <Btn variant="ghost" small onClick={() => setConfigOpen(true)}>⚙ Configure</Btn>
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
              <Badge v={a.status === 'Approved' ? 'approved' : a.status === 'Rejected' ? 'rejected' : 'pending'}>
                {a.status}
              </Badge>
            </div>
          ))}
        </div>
      </div>

      {/* Actions */}
      {req.status === 'Active' && req.stage === 1 && (
        <div className="flex gap-2 flex-wrap">
          {canApprove && (
            <>
              <Btn onClick={() => approveRequest(req.id, currentUser.name)}>✓ Approve</Btn>
              <Btn variant="danger" onClick={() => rejectRequest(req.id, currentUser.name)}>✕ Reject</Btn>
            </>
          )}
          {canCancel && (
            <Btn variant="secondary" onClick={() => setCancelOpen(true)}>Cancel Request</Btn>
          )}
        </div>
      )}

      {configOpen && (
        <Modal title="Configure Approval Chain" onClose={() => setConfigOpen(false)}>
          <p className="text-xs text-[var(--soul-text-muted)]">Current approvers (add/remove as needed):</p>
          {approvers.map((a, i) => (
            <div key={i} className="flex items-center gap-2 p-2 rounded-lg bg-[var(--soul-surface)]">
              <span className="flex-1 text-sm">{a.name} — {a.role}</span>
              <button onClick={() => setApprovers(prev => prev.filter((_, j) => j !== i))} className="text-red-400 hover:text-red-300 text-xs">Remove</button>
            </div>
          ))}
          <div className="flex gap-2 justify-end">
            <Btn variant="secondary" onClick={() => setConfigOpen(false)}>Cancel</Btn>
            <Btn onClick={() => { configureApprovalChain(req.id, approvers); setConfigOpen(false); }}>Save</Btn>
          </div>
        </Modal>
      )}

      {cancelOpen && (
        <ConfirmModal title="Cancel Request" message="Are you sure you want to cancel this hiring request? The position will revert to Vacant." danger onConfirm={() => { cancelRequest(req.id, currentUser.name); setCancelOpen(false); }} onCancel={() => setCancelOpen(false)} />
      )}
    </div>
  );
}

// ─── Stage 02: JD & Publishing ────────────────────────────────────────────────

const PUBLISH_CHANNELS = ['Internal', 'Jobinja', 'JobVision', 'IranTalent'];

function Stage02Panel({ req }: { req: HiringRequest }) {
  const { currentUser } = useApp();
  const { updateJD, publishToChannels, pausePublishing } = useData();
  const [jd, setJd] = useState(req.jobDescription ?? '');
  const [selectedChannels, setSelectedChannels] = useState<string[]>(req.publishedChannels ?? []);
  const [editing, setEditing] = useState(!req.jobDescription);

  const isHR = currentUser.role === 'CEO' || currentUser.role === 'HR';
  const isRequester = currentUser.name === req.requestedBy || currentUser.role === 'DeptManager';

  function toggleChannel(ch: string) {
    setSelectedChannels(prev => prev.includes(ch) ? prev.filter(c => c !== ch) : [...prev, ch]);
  }

  function handleSaveJD() {
    updateJD(req.id, jd);
    setEditing(false);
  }

  function handlePublish() {
    if (selectedChannels.length === 0) return;
    publishToChannels(req.id, selectedChannels);
  }

  return (
    <div className="flex flex-col gap-5">
      {/* JD Editor */}
      <div className="soul-glass rounded-xl p-4">
        <div className="flex items-center justify-between mb-3">
          <h4 className="text-xs font-semibold text-[var(--soul-text-muted)] uppercase tracking-wider">Job Description</h4>
          {!editing && (isHR || isRequester) && req.status === 'Active' && (
            <Btn variant="ghost" small onClick={() => setEditing(true)}>Edit</Btn>
          )}
        </div>
        {editing ? (
          <>
            <Textarea label="" value={jd} onChange={setJd} rows={10} placeholder="Write a complete job description including role overview, requirements, responsibilities, salary, location, etc." />
            <div className="flex gap-2 mt-3">
              <Btn onClick={handleSaveJD} disabled={!jd.trim()}>Save JD</Btn>
              <Btn variant="secondary" onClick={() => setEditing(false)}>Cancel</Btn>
            </div>
          </>
        ) : (
          <div className="text-sm text-[var(--soul-text-secondary)] whitespace-pre-wrap leading-relaxed">
            {req.jobDescription || <span className="text-[var(--soul-text-muted)] italic">No job description yet.</span>}
          </div>
        )}
      </div>

      {/* Publishing Channels (HR only) */}
      {isHR && (
        <div className="soul-glass rounded-xl p-4">
          <h4 className="text-xs font-semibold text-[var(--soul-text-muted)] uppercase tracking-wider mb-3">Publishing Channels</h4>
          <div className="grid grid-cols-2 gap-2 mb-4">
            {PUBLISH_CHANNELS.map(ch => {
              const isSelected = selectedChannels.includes(ch);
              const isPublished = req.publishedChannels?.includes(ch);
              return (
                <button
                  key={ch}
                  onClick={() => toggleChannel(ch)}
                  className={cls(
                    'flex items-center gap-2 p-2.5 rounded-lg border text-sm font-medium transition-all',
                    isSelected ? 'bg-blue-600/15 border-blue-500/40 text-blue-400' : 'bg-[var(--soul-surface)] border-[var(--soul-border)] text-[var(--soul-text-secondary)] hover:border-[var(--soul-border-strong)]'
                  )}
                >
                  <div className={cls('w-3.5 h-3.5 rounded flex items-center justify-center flex-shrink-0', isSelected ? 'bg-blue-500' : 'bg-white/10')}>
                    {isSelected && <span className="text-[8px] text-white">✓</span>}
                  </div>
                  {ch}
                  {isPublished && <span className="ms-auto text-emerald-400 text-[10px]">●</span>}
                </button>
              );
            })}
          </div>
          <div className="flex gap-2 flex-wrap">
            {req.status === 'Active' && (
              <>
                <Btn onClick={handlePublish} disabled={selectedChannels.length === 0 || !req.jobDescription}>
                  Publish to Selected
                </Btn>
                {req.publishedChannels && req.publishedChannels.length > 0 && (
                  <Btn variant="secondary" onClick={() => pausePublishing(req.id)}>Pause Publishing</Btn>
                )}
              </>
            )}
          </div>
          {!req.jobDescription && (
            <p className="text-xs text-amber-400 mt-2">⚠ Complete the Job Description before publishing.</p>
          )}
          {req.publishedChannels && req.publishedChannels.length > 0 && (
            <p className="text-xs text-emerald-400 mt-2">Published on: {req.publishedChannels.join(', ')}</p>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Stage 03: Resume Screening ────────────────────────────────────────────────

function Stage03Panel({ req }: { req: HiringRequest }) {
  const { currentUser } = useApp();
  const { selectCandidate, rejectCandidate, addCandidates } = useData();
  const [showAdd, setShowAdd] = useState(false);

  const visible = req.candidates.filter(c => c.status !== 'Rejected');
  const rejected = req.candidates.filter(c => c.status === 'Rejected');
  const [showRejected, setShowRejected] = useState(false);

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
    };
    addCandidates(req.id, [demo]);
    setShowAdd(false);
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-[var(--soul-text)]">{visible.length} candidate{visible.length !== 1 ? 's' : ''} in review</p>
          <p className="text-xs text-[var(--soul-text-muted)]">Sorted by AI Match Score · {rejected.length} hidden</p>
        </div>
        {canAct && req.status === 'Active' && (
          <Btn small onClick={() => setShowAdd(true)}>+ Add Candidate</Btn>
        )}
      </div>

      {visible.length === 0 && (
        <div className="soul-glass rounded-xl p-8 text-center">
          <p className="text-2xl mb-2">📄</p>
          <p className="text-sm text-[var(--soul-text-muted)]">No candidates yet. Resumes will appear here after publishing the JD.</p>
        </div>
      )}

      <div className="flex flex-col gap-3">
        {[...visible].sort((a, b) => b.aiScore - a.aiScore).map(c => (
          <CandidateCard key={c.id} candidate={c} reqId={req.id} canAct={canAct && req.status === 'Active'} onSelect={() => selectCandidate(req.id, c.id)} onReject={() => rejectCandidate(req.id, c.id)} />
        ))}
      </div>

      {rejected.length > 0 && (
        <button onClick={() => setShowRejected(p => !p)} className="text-xs text-[var(--soul-text-muted)] hover:text-[var(--soul-text)] text-left transition-colors">
          {showRejected ? '▲' : '▼'} {rejected.length} rejected candidate{rejected.length !== 1 ? 's' : ''} (hidden)
        </button>
      )}

      {showRejected && (
        <div className="flex flex-col gap-2 opacity-50">
          {rejected.map(c => (
            <CandidateCard key={c.id} candidate={c} reqId={req.id} canAct={false} onSelect={() => {}} onReject={() => {}} />
          ))}
        </div>
      )}

      {showAdd && (
        <Modal title="Add Candidate" onClose={() => setShowAdd(false)}>
          <p className="text-sm text-[var(--soul-text-secondary)]">In production, resumes auto-arrive from published job portals and are scored by AI. For demo purposes, click below to simulate a new candidate arriving.</p>
          <div className="flex gap-2 justify-end">
            <Btn variant="secondary" onClick={() => setShowAdd(false)}>Cancel</Btn>
            <Btn onClick={handleAddDemo}>Simulate Resume Received</Btn>
          </div>
        </Modal>
      )}
    </div>
  );
}

function CandidateCard({ candidate: c, reqId, canAct, onSelect, onReject }: { candidate: Candidate; reqId: string; canAct: boolean; onSelect: () => void; onReject: () => void }) {
  const initials = c.name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
  const scoreBg = c.aiScore >= 85 ? 'bg-emerald-500' : c.aiScore >= 70 ? 'bg-amber-500' : 'bg-red-500';
  const statusV: BadgeVariant = c.status === 'Selected' ? 'approved' : c.status === 'Rejected' ? 'rejected' : c.status === 'Hired' ? 'success' : c.status === 'Offer Sent' ? 'info' : 'pending';

  return (
    <div className="soul-glass rounded-xl p-4 flex flex-col gap-3 animate-fade-in">
      <div className="flex items-start gap-3">
        <div className="relative flex-shrink-0">
          <div className="w-10 h-10 rounded-full bg-blue-600 flex items-center justify-center text-white font-bold text-sm">{initials}</div>
          <div className={cls('absolute -bottom-1 -right-1 text-[10px] font-bold text-white rounded-full w-5 h-5 flex items-center justify-center', scoreBg)}>{c.aiScore}</div>
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <p className="font-semibold text-sm text-[var(--soul-text)]">{c.name}</p>
            <Badge v={statusV} small>{c.status}</Badge>
          </div>
          <p className="text-xs text-[var(--soul-text-muted)] mt-0.5">{c.email} · {c.phone}</p>
        </div>
        <div className="text-right flex-shrink-0">
          <p className="text-xs text-[var(--soul-text-muted)]">AI Score</p>
          <p className={cls('text-lg font-bold', c.aiScore >= 85 ? 'text-emerald-400' : c.aiScore >= 70 ? 'text-amber-400' : 'text-red-400')}>{c.aiScore}</p>
        </div>
      </div>

      {c.resumeSummary && (
        <p className="text-xs text-[var(--soul-text-secondary)] leading-relaxed border-t border-[var(--soul-border)] pt-2">{c.resumeSummary}</p>
      )}

      {c.skills.length > 0 && (
        <div className="flex gap-1.5 flex-wrap">
          {c.skills.map(s => (
            <span key={s} className="text-[10px] px-2 py-0.5 rounded-full bg-[var(--soul-surface)] text-[var(--soul-text-muted)] border border-[var(--soul-border)]">{s}</span>
          ))}
        </div>
      )}

      {canAct && c.status === 'In Review' && (
        <div className="flex gap-2 border-t border-[var(--soul-border)] pt-3">
          <Btn small onClick={onSelect}>✓ Select</Btn>
          <Btn variant="danger" small onClick={onReject}>✕ Reject</Btn>
        </div>
      )}
    </div>
  );
}

// ─── Stage 04: Interviews ─────────────────────────────────────────────────────

function Stage04Panel({ req }: { req: HiringRequest }) {
  const { currentUser } = useApp();
  const { addInterview, recordInterviewResult, cancelInterview } = useData();
  const [showAddIv, setShowAddIv] = useState(false);
  const [resultModal, setResultModal] = useState<string | null>(null);

  const selected = req.candidates.filter(c => c.status === 'Selected' || c.status === 'Offer Sent' || c.status === 'Hired');
  const canAct = currentUser.role === 'CEO' || currentUser.role === 'HR' || currentUser.role === 'DeptManager';

  return (
    <div className="flex flex-col gap-5">
      {/* Candidates summary */}
      {selected.length > 0 && (
        <div className="soul-glass rounded-xl p-4">
          <h4 className="text-xs font-semibold text-[var(--soul-text-muted)] uppercase tracking-wider mb-3">Selected Candidates</h4>
          {selected.map(c => {
            const initials = c.name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
            return (
              <div key={c.id} className="flex items-center gap-3 p-2 rounded-lg bg-[var(--soul-surface)]">
                <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center text-white font-bold text-xs">{initials}</div>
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

      {/* Interviews */}
      <div className="soul-glass rounded-xl p-4">
        <div className="flex items-center justify-between mb-3">
          <h4 className="text-xs font-semibold text-[var(--soul-text-muted)] uppercase tracking-wider">Interviews</h4>
          {canAct && req.status === 'Active' && (
            <Btn small onClick={() => setShowAddIv(true)}>+ Schedule Interview</Btn>
          )}
        </div>

        {req.interviews.length === 0 && (
          <p className="text-sm text-[var(--soul-text-muted)] text-center py-4">No interviews scheduled yet.</p>
        )}

        <div className="flex flex-col gap-3">
          {req.interviews.map((iv, i) => (
            <InterviewItem key={iv.id} iv={iv} index={i} canAct={canAct && req.status === 'Active'} reqId={req.id}
              onRecord={() => setResultModal(iv.id)} onCancel={() => cancelInterview(req.id, iv.id)} />
          ))}
        </div>
      </div>

      {/* Timeline */}
      <CandidateTimeline req={req} />

      {showAddIv && (
        <AddInterviewModal req={req} onClose={() => setShowAddIv(false)} />
      )}

      {resultModal && (
        <RecordResultModal req={req} ivId={resultModal} onClose={() => setResultModal(null)} />
      )}
    </div>
  );
}

function InterviewItem({ iv, index, canAct, reqId, onRecord, onCancel }: { iv: Interview; index: number; canAct: boolean; reqId: string; onRecord: () => void; onCancel: () => void }) {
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
    <Modal title="Schedule Interview" onClose={onClose}>
      <Inp label="Interview Stage" value={stage} onChange={setStage} placeholder="e.g. Technical Screen, Final Interview" required />
      <Sel label="Interview Type" value={type} onChange={v => setType(v as any)} options={[{ v: 'Phone', l: 'Phone' }, { v: 'Online', l: 'Online' }, { v: 'In-person', l: 'In-person' }]} />
      <Inp label="Interviewer" value={interviewer} onChange={setInterviewer} placeholder="Full name of interviewer" required />
      <div className="grid grid-cols-2 gap-3">
        <Inp label="Date" value={date} onChange={setDate} type="date" required />
        <Inp label="Time" value={time} onChange={setTime} type="time" required />
      </div>
      <div className="flex gap-2 justify-end pt-1">
        <Btn variant="secondary" onClick={onClose}>Cancel</Btn>
        <Btn onClick={handleSubmit} disabled={!stage || !interviewer}>Schedule</Btn>
      </div>
    </Modal>
  );
}

function RecordResultModal({ req, ivId, onClose }: { req: HiringRequest; ivId: string; onClose: () => void }) {
  const { recordInterviewResult } = useData();
  const [result, setResult] = useState<'Pass' | 'Fail'>('Pass');
  const [score, setScore] = useState('8');
  const [notes, setNotes] = useState('');

  function handleSubmit() {
    recordInterviewResult(req.id, ivId, result, parseInt(score, 10), notes);
    onClose();
  }

  return (
    <Modal title="Record Interview Result" onClose={onClose}>
      <Sel label="Result" value={result} onChange={v => setResult(v as any)} options={[{ v: 'Pass', l: 'Pass' }, { v: 'Fail', l: 'Fail' }]} />
      <Sel label="Score (out of 10)" value={score} onChange={setScore} options={Array.from({ length: 10 }, (_, i) => ({ v: String(i + 1), l: String(i + 1) }))} />
      <Textarea label="Notes" value={notes} onChange={setNotes} rows={3} placeholder="Strengths, weaknesses, overall impression…" />
      <div className="flex gap-2 justify-end">
        <Btn variant="secondary" onClick={onClose}>Cancel</Btn>
        <Btn onClick={handleSubmit}>Save Result</Btn>
      </div>
    </Modal>
  );
}

function CandidateTimeline({ req }: { req: HiringRequest }) {
  return (
    <div className="soul-glass rounded-xl p-4">
      <h4 className="text-xs font-semibold text-[var(--soul-text-muted)] uppercase tracking-wider mb-3">Candidate Timeline</h4>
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

// ─── Stage 05: Offer & Contract ───────────────────────────────────────────────

function Stage05Panel({ req }: { req: HiringRequest }) {
  const { currentUser } = useApp();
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
  const offerSentCandidates = req.candidates.filter(c => c.status === 'Offer Sent');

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
      {/* Offer status */}
      <div className="soul-glass rounded-xl p-4">
        <h4 className="text-xs font-semibold text-[var(--soul-text-muted)] uppercase tracking-wider mb-3">Final Candidates</h4>
        {interviewedCandidates.length === 0 && (
          <p className="text-sm text-[var(--soul-text-muted)] text-center py-4">No candidates selected from interviews yet.</p>
        )}
        <div className="flex flex-col gap-2">
          {interviewedCandidates.map(c => {
            const initials = c.name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
            const statusV: BadgeVariant = c.status === 'Hired' ? 'success' : c.status === 'Offer Sent' ? 'info' : 'approved';
            return (
              <div key={c.id} className="flex items-center gap-3 p-3 rounded-xl bg-[var(--soul-surface)] border border-[var(--soul-border)]">
                <div className="w-9 h-9 rounded-full bg-blue-600 flex items-center justify-center text-white font-bold text-xs flex-shrink-0">{initials}</div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-[var(--soul-text)]">{c.name}</p>
                  <p className="text-xs text-[var(--soul-text-muted)]">{c.email}</p>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <Badge v={statusV} small>{c.status}</Badge>
                  {canAct && req.status === 'Active' && c.status === 'Selected' && (
                    <Btn small onClick={() => setShowOffer(true)}>Send Offer</Btn>
                  )}
                  {canAct && req.status === 'Active' && c.status === 'Offer Sent' && (
                    <Btn small onClick={() => { setEmployeeName(c.name); setEmployeeNameFa(c.nameFa); setShowHire(c.id); }}>Confirm Hire</Btn>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Offer & Contract details */}
      {req.status === 'Active' && canAct && (
        <div className="soul-glass rounded-xl p-4">
          <h4 className="text-xs font-semibold text-[var(--soul-text-muted)] uppercase tracking-wider mb-4">Offer & Contract Terms</h4>
          <div className="grid grid-cols-2 gap-3">
            <Inp label="Salary" value={salary} onChange={setSalary} placeholder="e.g. $5,000/month" />
            <Inp label="Probation Salary" value={probationSalary} onChange={setProbationSalary} placeholder="e.g. $4,500/month" />
            <Inp label="Probation Duration" value={probationDuration} onChange={setProbationDuration} placeholder="e.g. 3 months" />
            <Inp label="Start Date" value={startDate} onChange={setStartDate} type="date" />
            <Sel label="Contract Type" value={contractType} onChange={setContractType} options={[{ v: 'Full-time', l: 'Full-time' }, { v: 'Part-time', l: 'Part-time' }, { v: 'Contract', l: 'Contract' }, { v: 'Freelance', l: 'Freelance' }]} />
            <Inp label="Contract Duration" value={duration} onChange={setDuration} placeholder="e.g. 12 months" />
          </div>
          <div className="mt-3">
            <Inp label="Benefits" value={benefits} onChange={setBenefits} placeholder="e.g. Health insurance, Annual bonus" />
          </div>
        </div>
      )}

      {/* Activity Timeline */}
      <CandidateTimeline req={req} />

      {/* Send Offer modal */}
      {showOffer && (
        <Modal title="Send Offer" onClose={() => setShowOffer(false)}>
          <p className="text-sm text-[var(--soul-text-secondary)]">Select the candidate to send the offer letter to. Other Stage 04 candidates will be notified of the outcome.</p>
          <div className="flex flex-col gap-2">
            {interviewedCandidates.filter(c => c.status === 'Selected').map(c => (
              <button key={c.id} onClick={() => handleSendOffer(c.id)} className="flex items-center gap-3 p-3 rounded-xl bg-[var(--soul-surface)] border border-[var(--soul-border)] hover:border-blue-500/40 transition-colors text-left">
                <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center text-white font-bold text-xs">{c.name.split(' ').map(w => w[0]).join('').slice(0, 2)}</div>
                <div>
                  <p className="text-sm font-medium text-[var(--soul-text)]">{c.name}</p>
                  <p className="text-xs text-[var(--soul-text-muted)]">AI Score: {c.aiScore}</p>
                </div>
              </button>
            ))}
          </div>
          <div className="flex justify-end">
            <Btn variant="secondary" onClick={() => setShowOffer(false)}>Cancel</Btn>
          </div>
        </Modal>
      )}

      {/* Confirm Hire modal */}
      {showHire && (
        <Modal title="Confirm Hire & Close Request" onClose={() => setShowHire(null)}>
          <p className="text-sm text-[var(--soul-text-secondary)]">Confirm the final hire. This will mark the position as Filled and close the hiring request.</p>
          <Inp label="Employee Name (English)" value={employeeName} onChange={setEmployeeName} placeholder="Full name as it appears in HR" required />
          <Inp label="Employee Name (Farsi)" value={employeeNameFa} onChange={setEmployeeNameFa} placeholder="نام و نام خانوادگی" />
          <div className="flex gap-2 justify-end">
            <Btn variant="secondary" onClick={() => setShowHire(null)}>Cancel</Btn>
            <Btn onClick={handleConfirmHire} disabled={!employeeName.trim()}>✓ Confirm Hire</Btn>
          </div>
        </Modal>
      )}
    </div>
  );
}

// ─── Request Detail Panel ──────────────────────────────────────────────────────

const STAGE_LABELS = ['', 'Request & Approval', 'JD & Publishing', 'Resume Screening', 'Interviews & Evaluation', 'Offer & Contract'];

function RequestDetailPanel({ req, onClose }: { req: HiringRequest; onClose: () => void }) {
  const { currentUser } = useApp();
  const { advanceToStage } = useData();
  const [activeTab, setActiveTab] = useState<'stage' | 'activity'>('stage');

  const canAdvance = (currentUser.role === 'CEO' || currentUser.role === 'HR') && req.status === 'Active';

  const isClosed = req.status === 'Completed' || req.status === 'Cancelled';
  const overallStatusV: BadgeVariant = req.status === 'Completed' ? 'success' : req.status === 'Cancelled' ? 'rejected' : 'active';

  return (
    <div className="flex flex-col h-full min-h-0">
      {/* Fixed Identity Header */}
      <div className="flex-shrink-0 p-5 border-b border-[var(--soul-border)]">
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="min-w-0">
            <h2 className="text-lg font-bold text-[var(--soul-text)] leading-tight">{req.positionTitle}</h2>
            <p className="text-sm text-[var(--soul-text-muted)] mt-0.5">
              {req.department} · {req.id}
            </p>
            <div className="flex items-center gap-2 mt-2 flex-wrap">
              <PriorityBadge priority={req.priority} />
              <Badge v={overallStatusV} small>{req.status}</Badge>
              <span className="text-[11px] text-[var(--soul-text-muted)]">{req.reason}</span>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            {canAdvance && req.stage < 5 && !isClosed && (
              <Btn small variant="secondary" onClick={() => advanceToStage(req.id, (req.stage + 1) as HiringStage)}>
                Next Stage →
              </Btn>
            )}
            <button onClick={onClose} className="w-7 h-7 rounded-lg hover:bg-white/10 flex items-center justify-center text-[var(--soul-text-muted)] hover:text-[var(--soul-text)] transition-colors text-sm lg:hidden">✕</button>
          </div>
        </div>

        {/* Stage Stepper */}
        <StageStepper current={req.stage} status={req.status} />
      </div>

      {/* Tabs */}
      <div className="flex-shrink-0 flex border-b border-[var(--soul-border)] px-5">
        {(['stage', 'activity'] as const).map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={cls(
              'px-3 py-3 text-xs font-semibold uppercase tracking-wide transition-colors border-b-2 -mb-px',
              activeTab === tab ? 'border-blue-500 text-blue-400' : 'border-transparent text-[var(--soul-text-muted)] hover:text-[var(--soul-text)]'
            )}
          >
            {tab === 'stage' ? `Stage ${req.stage}: ${STAGE_LABELS[req.stage]}` : 'Activity Log'}
          </button>
        ))}
      </div>

      {/* Stage content */}
      <div className="flex-1 overflow-y-auto p-5">
        {activeTab === 'stage' && (
          <>
            {req.stage === 1 && <Stage01Panel req={req} />}
            {req.stage === 2 && <Stage02Panel req={req} />}
            {req.stage === 3 && <Stage03Panel req={req} />}
            {req.stage === 4 && <Stage04Panel req={req} />}
            {req.stage === 5 && <Stage05Panel req={req} />}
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

// ─── Approval Configuration Modal ─────────────────────────────────────────────

function ApprovalConfigModal({ onClose }: { onClose: () => void }) {
  return (
    <Modal title="Global Approval Configuration" onClose={onClose}>
      <p className="text-sm text-[var(--soul-text-secondary)]">Define the default approval chain for all new hiring requests. This configuration applies globally. Per-request overrides are available on each request card.</p>
      <div className="flex flex-col gap-2 p-3 bg-[var(--soul-surface)] rounded-xl">
        <label className="flex items-center gap-2 text-sm cursor-pointer"><input type="radio" name="chain" defaultChecked className="accent-blue-500" /> HR Director only</label>
        <label className="flex items-center gap-2 text-sm cursor-pointer"><input type="radio" name="chain" className="accent-blue-500" /> CEO + CFO + HR Director</label>
        <label className="flex items-center gap-2 text-sm cursor-pointer"><input type="radio" name="chain" className="accent-blue-500" /> CFO only</label>
      </div>
      <div className="flex gap-2 justify-end">
        <Btn variant="secondary" onClick={onClose}>Cancel</Btn>
        <Btn onClick={onClose}>Save Configuration</Btn>
      </div>
    </Modal>
  );
}

// ─── Main Workspace ────────────────────────────────────────────────────────────

export default function TalentWorkspace() {
  const { currentUser, language } = useApp();
  const { hiringRequests } = useData();
  const [selectedId, setSelectedId] = useState<string | null>(hiringRequests[0]?.id ?? null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showApprovalConfig, setShowApprovalConfig] = useState(false);
  const [filterStatus, setFilterStatus] = useState<string>('All');
  const [filterStage, setFilterStage] = useState<string>('All');
  const [search, setSearch] = useState('');
  const [showDetail, setShowDetail] = useState(false);

  const canAddRequest = currentUser.role === 'CEO' || currentUser.role === 'HR';

  // Role-scoped filtering
  const scopedRequests = useMemo(() => {
    if (currentUser.role === 'DeptManager') {
      // DeptManager sees only their dept's requests
      const deptName = currentUser.deptId === 'dept-eng' ? 'Engineering' : currentUser.deptId === 'dept-marketing' ? 'Marketing' : currentUser.deptId === 'dept-finance' ? 'Finance' : '';
      return hiringRequests.filter(r => r.department === deptName);
    }
    return hiringRequests;
  }, [hiringRequests, currentUser]);

  const filtered = useMemo(() => scopedRequests.filter(r => {
    if (filterStatus !== 'All' && r.status !== filterStatus) return false;
    if (filterStage !== 'All' && String(r.stage) !== filterStage) return false;
    if (search && !r.positionTitle.toLowerCase().includes(search.toLowerCase()) && !r.id.toLowerCase().includes(search.toLowerCase()) && !r.department.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  }), [scopedRequests, filterStatus, filterStage, search]);

  const selected = hiringRequests.find(r => r.id === selectedId) ?? null;

  // Stats
  const activeCount = scopedRequests.filter(r => r.status === 'Active').length;
  const pendingApprovalCount = scopedRequests.filter(r => r.stage === 1 && r.status === 'Active').length;
  const completedCount = scopedRequests.filter(r => r.status === 'Completed').length;
  const totalCandidates = scopedRequests.reduce((acc, r) => acc + r.candidates.filter(c => c.status !== 'Rejected').length, 0);

  return (
    <div className="flex flex-col h-full min-h-0 bg-[var(--soul-bg)]">
      {/* Top bar */}
      <div className="flex-shrink-0 soul-topbar px-5 py-3 flex items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="font-bold text-base text-[var(--soul-text)]">Talent Acquisition</h1>
          <p className="text-xs text-[var(--soul-text-muted)]">{activeCount} active · {pendingApprovalCount} pending approval · {completedCount} completed</p>
        </div>
        <div className="flex items-center gap-2">
          {(currentUser.role === 'CEO' || currentUser.role === 'HR') && (
            <Btn variant="secondary" small onClick={() => setShowApprovalConfig(true)}>⚙ Approval Config</Btn>
          )}
          {canAddRequest && (
            <Btn small onClick={() => setShowAddModal(true)}>+ New Request</Btn>
          )}
        </div>
      </div>

      {/* Stats row */}
      <div className="flex-shrink-0 border-b border-[var(--soul-border)] px-5 py-3 grid grid-cols-4 gap-4">
        {[
          { label: 'Active Requests', value: activeCount, color: 'text-blue-400' },
          { label: 'Pending Approval', value: pendingApprovalCount, color: 'text-amber-400' },
          { label: 'Total Candidates', value: totalCandidates, color: 'text-[var(--soul-text)]' },
          { label: 'Completed', value: completedCount, color: 'text-emerald-400' },
        ].map(s => (
          <div key={s.label} className="soul-glass rounded-xl p-3 text-center">
            <p className={`text-xl font-bold ${s.color}`}>{s.value}</p>
            <p className="text-[10px] text-[var(--soul-text-muted)] mt-0.5">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Main content: list + detail */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {/* Left: Request List */}
        <div className={cls(
          'flex flex-col border-e border-[var(--soul-border)] overflow-hidden transition-all',
          showDetail ? 'w-0 lg:w-80 xl:w-96' : 'w-full lg:w-80 xl:w-96'
        )}>
          {/* Search & filters */}
          <div className="flex-shrink-0 p-3 border-b border-[var(--soul-border)] flex flex-col gap-2">
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search requests…"
              className="w-full bg-[var(--soul-surface)] border border-[var(--soul-border)] rounded-lg px-3 py-2 text-sm text-[var(--soul-text)] placeholder:text-[var(--soul-text-muted)] focus:outline-none focus:ring-1 focus:ring-[var(--soul-primary)] transition-colors"
            />
            <div className="flex gap-2">
              <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} className="flex-1 bg-[var(--soul-surface)] border border-[var(--soul-border)] rounded-lg px-2 py-1.5 text-xs text-[var(--soul-text)] focus:outline-none appearance-none">
                {['All', 'Active', 'Completed', 'Cancelled'].map(s => <option key={s} value={s}>{s}</option>)}
              </select>
              <select value={filterStage} onChange={e => setFilterStage(e.target.value)} className="flex-1 bg-[var(--soul-surface)] border border-[var(--soul-border)] rounded-lg px-2 py-1.5 text-xs text-[var(--soul-text)] focus:outline-none appearance-none">
                <option value="All">All Stages</option>
                {[1, 2, 3, 4, 5].map(s => <option key={s} value={String(s)}>Stage {s}</option>)}
              </select>
            </div>
          </div>

          {/* Cards */}
          <div className="flex-1 overflow-y-auto p-3 flex flex-col gap-2">
            {filtered.length === 0 && (
              <div className="text-center py-10">
                <p className="text-3xl mb-2">🔍</p>
                <p className="text-sm text-[var(--soul-text-muted)]">No requests match your filters.</p>
              </div>
            )}
            {filtered.map(req => (
              <RequestCard
                key={req.id}
                req={req}
                selected={selectedId === req.id}
                onClick={() => { setSelectedId(req.id); setShowDetail(true); }}
              />
            ))}
          </div>
        </div>

        {/* Right: Detail Panel */}
        <div className={cls(
          'flex-1 flex flex-col min-h-0 overflow-hidden transition-all',
          !showDetail && !selected ? 'hidden lg:flex' : 'flex'
        )}>
          {selected ? (
            <RequestDetailPanel key={selected.id} req={selected} onClose={() => setShowDetail(false)} />
          ) : (
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center">
                <p className="text-4xl mb-3">📋</p>
                <p className="font-medium text-[var(--soul-text-muted)]">Select a hiring request to view details</p>
                <p className="text-xs text-[var(--soul-text-muted)] mt-1">Each request tracks all 5 stages in one place</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {showAddModal && <AddRequestModal onClose={() => setShowAddModal(false)} />}
      {showApprovalConfig && <ApprovalConfigModal onClose={() => setShowApprovalConfig(false)} />}
    </div>
  );
}
