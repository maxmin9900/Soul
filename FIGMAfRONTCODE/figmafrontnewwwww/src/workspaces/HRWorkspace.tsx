import { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { useData } from '../context/DataContext';
import { Employee, OnboardingRecord, OffboardingRequest, PayrollRow } from '../data/hrData';

// ─── Utilities ────────────────────────────────────────────────────────────────

function cls(...args: (string | false | null | undefined)[]) {
  return args.filter(Boolean).join(' ');
}

function today() {
  return new Date().toISOString().split('T')[0];
}

function fmtCurrency(n: number) {
  return `$${n.toLocaleString()}`;
}

const MONTH_NAMES = ['', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// ─── Badge ────────────────────────────────────────────────────────────────────

type BV = 'success' | 'warning' | 'danger' | 'info' | 'muted' | 'active';
const BV_STYLES: Record<BV, string> = {
  success: 'bg-emerald-500/15 text-emerald-400',
  warning: 'bg-amber-500/15 text-amber-400',
  danger: 'bg-red-500/15 text-red-400',
  info: 'bg-blue-500/15 text-blue-400',
  muted: 'bg-slate-500/15 text-slate-400',
  active: 'bg-blue-500/15 text-blue-300',
};

function Badge({ v, children, small }: { v: BV; children: React.ReactNode; small?: boolean }) {
  return (
    <span className={cls('inline-flex items-center font-medium rounded-full', small ? 'text-[10px] px-2 py-0.5' : 'text-[11px] px-2.5 py-0.5', BV_STYLES[v])}>
      {children}
    </span>
  );
}

function EmployeeStatusBadge({ status }: { status: Employee['status'] }) {
  const v: BV = status === 'Active' ? 'success' : status === 'Offboarding' ? 'warning' : 'muted';
  return <Badge v={v} small>{status}</Badge>;
}

// ─── Avatar ───────────────────────────────────────────────────────────────────

function Avatar({ initials, size = 36, color }: { initials: string; size?: number; color?: string }) {
  return (
    <div className="flex-shrink-0 rounded-full flex items-center justify-center font-bold text-white"
      style={{ width: size, height: size, fontSize: size * 0.35, background: color ?? '#2563EB' }}>
      {initials.slice(0, 2)}
    </div>
  );
}

// ─── Simple UI Primitives ─────────────────────────────────────────────────────

function Inp({ label, value, onChange, type = 'text', placeholder, readOnly }: { label: string; value: string; onChange?: (v: string) => void; type?: string; placeholder?: string; readOnly?: boolean }) {
  return (
    <div className="flex flex-col gap-1">
      <label className="text-[10px] font-semibold text-[var(--soul-text-muted)] uppercase tracking-wide flex items-center gap-1">
        {label}
        {readOnly && <span className="text-[9px] bg-slate-500/20 text-slate-400 px-1 py-0.5 rounded">read-only</span>}
      </label>
      <input
        type={type}
        value={value}
        readOnly={readOnly}
        onChange={e => onChange?.(e.target.value)}
        placeholder={placeholder}
        className={cls(
          'bg-[var(--soul-surface)] border border-[var(--soul-border)] rounded-lg px-3 py-2 text-sm text-[var(--soul-text)] placeholder:text-[var(--soul-text-muted)] focus:outline-none transition-colors',
          readOnly ? 'opacity-60 cursor-default' : 'focus:ring-1 focus:ring-[var(--soul-primary)] focus:border-[var(--soul-primary)]'
        )}
      />
    </div>
  );
}

function Sel({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: { v: string; l: string }[] }) {
  return (
    <div className="flex flex-col gap-1">
      <label className="text-[10px] font-semibold text-[var(--soul-text-muted)] uppercase tracking-wide">{label}</label>
      <select value={value} onChange={e => onChange(e.target.value)} className="bg-[var(--soul-surface)] border border-[var(--soul-border)] rounded-lg px-3 py-2 text-sm text-[var(--soul-text)] focus:outline-none focus:ring-1 focus:ring-[var(--soul-primary)] appearance-none">
        {options.map(o => <option key={o.v} value={o.v}>{o.l}</option>)}
      </select>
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

function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: React.ReactNode; wide?: boolean }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
      <div className={cls('relative z-10 bg-[var(--soul-elevated)] border border-[var(--soul-border)] rounded-2xl shadow-2xl w-full flex flex-col max-h-[90vh]', wide ? 'max-w-2xl' : 'max-w-lg')} onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between p-5 border-b border-[var(--soul-border)] flex-shrink-0">
          <h3 className="font-semibold text-[var(--soul-text)]">{title}</h3>
          <button onClick={onClose} className="w-7 h-7 rounded-lg hover:bg-white/10 flex items-center justify-center text-[var(--soul-text-muted)] text-lg leading-none">✕</button>
        </div>
        <div className="overflow-y-auto p-5 flex flex-col gap-4 flex-1">{children}</div>
      </div>
    </div>
  );
}

// ─── TAB 1: ONBOARDING & OFFBOARDING ─────────────────────────────────────────

// Access Provisioning Templates section
function TemplatesSection() {
  const { accessTemplates, updateTemplate } = useData();
  const [editing, setEditing] = useState<string | null>(null);
  const [editCopy, setEditCopy] = useState<any>(null);

  function startEdit(t: any) {
    setEditing(t.id);
    setEditCopy(JSON.parse(JSON.stringify(t)));
  }

  function saveEdit() {
    if (!editCopy) return;
    updateTemplate(editCopy.id, editCopy);
    setEditing(null);
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-semibold text-[var(--soul-text)]">Access Provisioning Templates</h3>
          <p className="text-xs text-[var(--soul-text-muted)] mt-0.5">Define systems and equipment assigned per Department/Position</p>
        </div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {accessTemplates.map(t => (
          <div key={t.id} className="soul-glass rounded-xl p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h4 className="font-semibold text-sm text-[var(--soul-text)]">{t.departmentName}</h4>
              <Btn variant="ghost" small onClick={() => startEdit(t)}>Edit</Btn>
            </div>
            <div>
              <p className="text-[10px] font-semibold text-[var(--soul-text-muted)] uppercase tracking-wide mb-1.5">Systems ({t.systems.length})</p>
              <div className="flex flex-col gap-1">
                {t.systems.map(s => (
                  <div key={s.id} className="flex items-center gap-2 text-xs text-[var(--soul-text-secondary)]">
                    <span className="text-blue-400">●</span> {s.name}
                  </div>
                ))}
              </div>
            </div>
            <div>
              <p className="text-[10px] font-semibold text-[var(--soul-text-muted)] uppercase tracking-wide mb-1.5">Equipment ({t.equipment.length})</p>
              <div className="flex flex-col gap-1">
                {t.equipment.map(eq => (
                  <div key={eq.id} className="flex items-center gap-2 text-xs text-[var(--soul-text-secondary)]">
                    <span className="text-amber-400">●</span> {eq.name}
                  </div>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>

      {editing && editCopy && (
        <Modal title={`Edit Template — ${editCopy.departmentName}`} onClose={() => setEditing(null)} wide>
          <div className="flex flex-col gap-4">
            <div>
              <p className="text-xs font-semibold text-[var(--soul-text-muted)] uppercase tracking-wide mb-2">Systems</p>
              <div className="flex flex-col gap-2">
                {editCopy.systems.map((s: any, i: number) => (
                  <div key={s.id} className="flex gap-2 items-center">
                    <input value={s.name} onChange={e => { const c = { ...editCopy }; c.systems[i].name = e.target.value; setEditCopy(c); }}
                      className="flex-1 bg-[var(--soul-surface)] border border-[var(--soul-border)] rounded-lg px-3 py-2 text-sm text-[var(--soul-text)] focus:outline-none focus:ring-1 focus:ring-[var(--soul-primary)]" />
                    <button onClick={() => { const c = { ...editCopy }; c.systems = c.systems.filter((_: any, j: number) => j !== i); setEditCopy(c); }} className="text-red-400 text-xs px-2">✕</button>
                  </div>
                ))}
                <Btn variant="secondary" small onClick={() => { const c = { ...editCopy }; c.systems.push({ id: `sys-${Date.now()}`, name: 'New System', description: '' }); setEditCopy(c); }}>+ Add System</Btn>
              </div>
            </div>
            <div>
              <p className="text-xs font-semibold text-[var(--soul-text-muted)] uppercase tracking-wide mb-2">Equipment</p>
              <div className="flex flex-col gap-2">
                {editCopy.equipment.map((eq: any, i: number) => (
                  <div key={eq.id} className="flex gap-2 items-center">
                    <input value={eq.name} onChange={e => { const c = { ...editCopy }; c.equipment[i].name = e.target.value; setEditCopy(c); }}
                      className="flex-1 bg-[var(--soul-surface)] border border-[var(--soul-border)] rounded-lg px-3 py-2 text-sm text-[var(--soul-text)] focus:outline-none focus:ring-1 focus:ring-[var(--soul-primary)]" />
                    <button onClick={() => { const c = { ...editCopy }; c.equipment = c.equipment.filter((_: any, j: number) => j !== i); setEditCopy(c); }} className="text-red-400 text-xs px-2">✕</button>
                  </div>
                ))}
                <Btn variant="secondary" small onClick={() => { const c = { ...editCopy }; c.equipment.push({ id: `eq-${Date.now()}`, name: 'New Equipment', description: '' }); setEditCopy(c); }}>+ Add Equipment</Btn>
              </div>
            </div>
          </div>
          <div className="flex gap-2 justify-end">
            <Btn variant="secondary" onClick={() => setEditing(null)}>Cancel</Btn>
            <Btn onClick={saveEdit}>Save Template</Btn>
          </div>
        </Modal>
      )}
    </div>
  );
}

// Onboarding checklist row
function OnboardingRecordCard({ record }: { record: OnboardingRecord }) {
  const { checkOnboardingItem } = useData();
  const [expanded, setExpanded] = useState(false);
  const done = record.checklist.filter(c => c.checked).length;
  const total = record.checklist.length;
  const progress = total > 0 ? Math.round((done / total) * 100) : 0;

  return (
    <div className="soul-glass rounded-xl overflow-hidden animate-fade-in">
      <button className="w-full flex items-center gap-3 p-4 text-left hover:bg-white/3 transition-colors" onClick={() => setExpanded(p => !p)}>
        <Avatar initials={record.employeeName.split(' ').map(w => w[0]).join('').slice(0, 2)} size={36} />
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-sm text-[var(--soul-text)]">{record.employeeName}</p>
          <p className="text-xs text-[var(--soul-text-muted)]">{record.positionTitle} · {record.department}</p>
        </div>
        <div className="text-right flex-shrink-0">
          <p className="text-xs text-[var(--soul-text-muted)]">{done}/{total} done</p>
          <div className="w-20 h-1.5 bg-white/8 rounded-full mt-1">
            <div className="h-full bg-blue-500 rounded-full transition-all" style={{ width: `${progress}%` }} />
          </div>
        </div>
        <Badge v={record.status === 'Completed' ? 'success' : 'warning'} small>{record.status}</Badge>
        <span className="text-[var(--soul-text-muted)] text-xs">{expanded ? '▲' : '▼'}</span>
      </button>

      {expanded && (
        <div className="border-t border-[var(--soul-border)] p-4 flex flex-col gap-2 animate-fade-in">
          {['system', 'equipment', 'document'].map(type => {
            const items = record.checklist.filter(c => c.type === type);
            if (items.length === 0) return null;
            const icon = type === 'system' ? '🖥' : type === 'equipment' ? '📦' : '📄';
            return (
              <div key={type} className="flex flex-col gap-1.5 mb-2">
                <p className="text-[10px] font-semibold text-[var(--soul-text-muted)] uppercase tracking-wide">{icon} {type === 'system' ? 'System Access' : type === 'equipment' ? 'Equipment' : 'Documents'}</p>
                {items.map(item => (
                  <div key={item.id} className={cls('flex items-center gap-3 p-2.5 rounded-lg transition-colors', item.checked ? 'bg-emerald-500/8' : 'bg-[var(--soul-surface)]')}>
                    <button
                      onClick={() => {
                        const sig = item.type === 'equipment' && !item.checked ? record.employeeName : undefined;
                        checkOnboardingItem(record.id, item.id, sig);
                      }}
                      className={cls('w-5 h-5 rounded-md border flex items-center justify-center flex-shrink-0 transition-all', item.checked ? 'bg-emerald-500 border-emerald-500' : 'border-[var(--soul-border-strong)]')}
                    >
                      {item.checked && <span className="text-white text-[10px] font-bold">✓</span>}
                    </button>
                    <div className="flex-1 min-w-0">
                      <p className={cls('text-xs font-medium', item.checked ? 'text-[var(--soul-text-muted)] line-through' : 'text-[var(--soul-text)]')}>{item.label}</p>
                      {item.description && <p className="text-[10px] text-[var(--soul-text-muted)]">{item.description}</p>}
                    </div>
                    {item.digitalSignature && (
                      <div className="text-right flex-shrink-0">
                        <p className="text-[10px] text-emerald-400">✍ {item.digitalSignature}</p>
                        <p className="text-[9px] text-[var(--soul-text-muted)]">{item.signedAt}</p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            );
          })}
          {record.status === 'Completed' && record.completedAt && (
            <p className="text-xs text-emerald-400 mt-1">✓ Onboarding completed on {record.completedAt}</p>
          )}
        </div>
      )}
    </div>
  );
}

// Offboarding Kanban board
function OffboardingKanban() {
  const { currentUser } = useApp();
  const { offboardingRequests, approveOffboarding, checkOffboardingItem, moveToSettlement, employees, addOffboardingRequest } = useData();
  const [showAdd, setShowAdd] = useState(false);
  const [selectedEmpId, setSelectedEmpId] = useState('');
  const [notes, setNotes] = useState('');

  const requested = offboardingRequests.filter(r => r.status === 'Requested');
  const approved = offboardingRequests.filter(r => r.status === 'Approved');
  const settlement = offboardingRequests.filter(r => r.status === 'Settlement');

  const canManage = currentUser.role === 'CEO' || currentUser.role === 'HR';
  const activeEmployees = employees.filter(e => e.status === 'Active');

  function handleAdd() {
    if (!selectedEmpId) return;
    addOffboardingRequest(selectedEmpId, 'HR Direct', notes);
    setShowAdd(false);
    setSelectedEmpId('');
    setNotes('');
  }

  function KanbanCard({ req }: { req: OffboardingRequest }) {
    const [expanded, setExpanded] = useState(false);
    const doneItems = req.checklist.filter(c => c.checked).length;
    const allDone = doneItems === req.checklist.length && req.checklist.length > 0;

    return (
      <div className="soul-glass rounded-xl overflow-hidden animate-fade-in">
        <button className="w-full flex items-center gap-3 p-3 text-left" onClick={() => setExpanded(p => !p)}>
          <Avatar initials={req.employeeName.split(' ').map(w => w[0]).join('').slice(0, 2)} size={32} />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-[var(--soul-text)] truncate">{req.employeeName}</p>
            <p className="text-[11px] text-[var(--soul-text-muted)]">{req.positionTitle}</p>
          </div>
          <span className="text-[var(--soul-text-muted)] text-xs">{expanded ? '▲' : '▼'}</span>
        </button>

        {expanded && (
          <div className="border-t border-[var(--soul-border)] p-3 animate-fade-in flex flex-col gap-3">
            <p className="text-xs text-[var(--soul-text-muted)]">Source: {req.source} · {req.requestDate}</p>
            {req.notes && <p className="text-xs text-[var(--soul-text-secondary)] italic">"{req.notes}"</p>}

            <div className="flex flex-col gap-1.5">
              <p className="text-[10px] font-semibold text-[var(--soul-text-muted)] uppercase tracking-wide">Checklist ({doneItems}/{req.checklist.length})</p>
              {req.checklist.map(item => (
                <div key={item.id} className="flex items-center gap-2 p-2 rounded-lg bg-[var(--soul-surface)]">
                  <button
                    onClick={() => canManage && req.status === 'Approved' && checkOffboardingItem(req.id, item.id)}
                    className={cls('w-4 h-4 rounded flex items-center justify-center border flex-shrink-0', item.checked ? 'bg-emerald-500 border-emerald-500' : 'border-[var(--soul-border-strong)]', req.status !== 'Approved' && 'cursor-default')}
                  >
                    {item.checked && <span className="text-white text-[9px] font-bold">✓</span>}
                  </button>
                  <span className={cls('text-xs', item.checked ? 'line-through text-[var(--soul-text-muted)]' : 'text-[var(--soul-text-secondary)]')}>{item.label}</span>
                </div>
              ))}
            </div>

            {canManage && (
              <div className="flex gap-2 flex-wrap">
                {req.status === 'Requested' && (
                  <Btn small onClick={() => approveOffboarding(req.id)}>✓ Approve Exit</Btn>
                )}
                {req.status === 'Approved' && allDone && (
                  <Btn small onClick={() => moveToSettlement(req.id)}>→ Move to Settlement</Btn>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  const cols = [
    { key: 'Requested', label: 'Exit Requests', items: requested, color: 'border-amber-500/30' },
    { key: 'Approved', label: 'Approved + Checklist', items: approved, color: 'border-blue-500/30' },
    { key: 'Settlement', label: 'Settlement', items: settlement, color: 'border-emerald-500/30' },
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-semibold text-[var(--soul-text)]">Offboarding</h3>
          <p className="text-xs text-[var(--soul-text-muted)]">Three-stage exit process</p>
        </div>
        {canManage && (
          <Btn small onClick={() => setShowAdd(true)}>+ Initiate Exit</Btn>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {cols.map(col => (
          <div key={col.key} className={cls('rounded-xl border p-3 flex flex-col gap-2 min-h-40', col.color)}>
            <div className="flex items-center justify-between mb-1">
              <p className="text-xs font-semibold text-[var(--soul-text-secondary)] uppercase tracking-wide">{col.label}</p>
              <span className="text-[11px] text-[var(--soul-text-muted)]">{col.items.length}</span>
            </div>
            {col.items.length === 0 && (
              <div className="flex-1 flex items-center justify-center py-6">
                <p className="text-xs text-[var(--soul-text-muted)] text-center">No requests</p>
              </div>
            )}
            {col.items.map(req => <KanbanCard key={req.id} req={req} />)}
          </div>
        ))}
      </div>

      {showAdd && (
        <Modal title="Initiate Employee Exit" onClose={() => setShowAdd(false)}>
          <Sel label="Employee" value={selectedEmpId} onChange={setSelectedEmpId}
            options={[{ v: '', l: '— Select employee —' }, ...activeEmployees.map(e => ({ v: e.id, l: e.name + ' — ' + e.positionTitle }))]} />
          <div className="flex flex-col gap-1">
            <label className="text-[10px] font-semibold text-[var(--soul-text-muted)] uppercase tracking-wide">Notes</label>
            <textarea value={notes} onChange={e => setNotes(e.target.value)} rows={3} placeholder="Reason for exit, additional notes…"
              className="bg-[var(--soul-surface)] border border-[var(--soul-border)] rounded-lg px-3 py-2 text-sm text-[var(--soul-text)] focus:outline-none focus:ring-1 focus:ring-[var(--soul-primary)] resize-none" />
          </div>
          <div className="flex gap-2 justify-end">
            <Btn variant="secondary" onClick={() => setShowAdd(false)}>Cancel</Btn>
            <Btn onClick={handleAdd} disabled={!selectedEmpId}>Initiate Exit</Btn>
          </div>
        </Modal>
      )}
    </div>
  );
}

function Tab1OnboardingOffboarding() {
  const { onboardingRecords, employees, createOnboardingRecord } = useData();
  const { currentUser } = useApp();
  const [subTab, setSubTab] = useState<'onboarding' | 'offboarding' | 'templates'>('onboarding');

  const activeRecords = onboardingRecords.filter(r => r.status === 'In Progress');
  const completedRecords = onboardingRecords.filter(r => r.status === 'Completed');

  const employeesWithoutRecord = employees.filter(e =>
    e.status === 'Active' && !onboardingRecords.some(r => r.employeeId === e.id)
  );

  return (
    <div className="flex flex-col gap-4 h-full overflow-y-auto p-4">
      {/* Sub-tabs */}
      <div className="flex gap-1 p-1 bg-[var(--soul-surface)] rounded-xl w-fit">
        {(['onboarding', 'offboarding', 'templates'] as const).map(t => (
          <button key={t} onClick={() => setSubTab(t)}
            className={cls('px-4 py-1.5 rounded-lg text-xs font-semibold capitalize transition-all',
              subTab === t ? 'bg-blue-600 text-white' : 'text-[var(--soul-text-muted)] hover:text-[var(--soul-text)]'
            )}>
            {t === 'templates' ? 'Access Templates' : t.charAt(0).toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>

      {subTab === 'templates' && <TemplatesSection />}

      {subTab === 'onboarding' && (
        <div className="flex flex-col gap-4">
          {activeRecords.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-[var(--soul-text-muted)] uppercase tracking-wide mb-3">In Progress ({activeRecords.length})</p>
              <div className="flex flex-col gap-3">
                {activeRecords.map(r => <OnboardingRecordCard key={r.id} record={r} />)}
              </div>
            </div>
          )}

          {employeesWithoutRecord.length > 0 && (currentUser.role === 'CEO' || currentUser.role === 'HR') && (
            <div>
              <p className="text-xs font-semibold text-amber-400 uppercase tracking-wide mb-3">⚠ Employees Without Onboarding Record</p>
              <div className="flex flex-col gap-2">
                {employeesWithoutRecord.slice(0, 3).map(emp => (
                  <div key={emp.id} className="flex items-center gap-3 p-3 soul-glass rounded-xl">
                    <Avatar initials={emp.avatar} size={32} />
                    <div className="flex-1">
                      <p className="text-sm font-medium text-[var(--soul-text)]">{emp.name}</p>
                      <p className="text-xs text-[var(--soul-text-muted)]">{emp.positionTitle}</p>
                    </div>
                    <Btn small onClick={() => createOnboardingRecord(emp.id)}>Create Checklist</Btn>
                  </div>
                ))}
              </div>
            </div>
          )}

          {completedRecords.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-[var(--soul-text-muted)] uppercase tracking-wide mb-3">Completed ({completedRecords.length})</p>
              <div className="flex flex-col gap-2">
                {completedRecords.map(r => <OnboardingRecordCard key={r.id} record={r} />)}
              </div>
            </div>
          )}

          {activeRecords.length === 0 && completedRecords.length === 0 && employeesWithoutRecord.length === 0 && (
            <div className="text-center py-16">
              <p className="text-3xl mb-2">✅</p>
              <p className="text-sm text-[var(--soul-text-muted)]">All employees are onboarded.</p>
            </div>
          )}
        </div>
      )}

      {subTab === 'offboarding' && <OffboardingKanban />}
    </div>
  );
}

// ─── TAB 2: PAYROLL ───────────────────────────────────────────────────────────

function Tab2Payroll() {
  const { payrollPeriods, updatePayrollRow } = useData();
  const [selectedPeriod, setSelectedPeriod] = useState(payrollPeriods[0]?.id ?? '');
  const [editingRow, setEditingRow] = useState<string | null>(null);
  const [editBonus, setEditBonus] = useState('0');
  const [editDeductions, setEditDeductions] = useState('0');
  const [editNotes, setEditNotes] = useState('');

  const period = payrollPeriods.find(p => p.id === selectedPeriod);
  const rows = period?.rows ?? [];

  const totalBase = rows.reduce((a, r) => a + r.baseSalary, 0);
  const totalBonus = rows.reduce((a, r) => a + r.bonus, 0);
  const totalDeductions = rows.reduce((a, r) => a + r.deductions, 0);
  const totalFinal = rows.reduce((a, r) => a + r.finalAmount, 0);
  const pendingCount = rows.filter(r => r.paymentStatus === 'Pending' || r.paymentStatus === 'Deferred').length;

  function startEdit(row: PayrollRow) {
    setEditingRow(row.employeeId);
    setEditBonus(String(row.bonus));
    setEditDeductions(String(row.deductions));
    setEditNotes(row.notes);
  }

  function saveEdit(row: PayrollRow) {
    const bonus = parseInt(editBonus, 10) || 0;
    const deductions = parseInt(editDeductions, 10) || 0;
    updatePayrollRow(selectedPeriod, row.employeeId, { bonus, deductions, notes: editNotes });
    setEditingRow(null);
  }

  function exportCSV() {
    if (!period) return;
    const headers = ['Name', 'Department', 'Position', 'Base Salary', 'Bonus', 'Deductions', 'Final', 'Status'];
    const csvRows = [headers.join(','), ...rows.map(r => [
      r.employeeName, r.department, r.positionTitle, r.baseSalary, r.bonus, r.deductions, r.finalAmount, r.paymentStatus
    ].join(','))];
    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `payroll-${period.year}-${String(period.month).padStart(2, '0')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const statusV = (s: string): BV => s === 'Paid' ? 'success' : s === 'Deferred' ? 'danger' : 'warning';

  return (
    <div className="flex flex-col gap-4 h-full overflow-y-auto p-4">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h3 className="font-semibold text-[var(--soul-text)]">Payroll Management</h3>
          {pendingCount > 0 && <p className="text-xs text-amber-400 mt-0.5">⚠ {pendingCount} pending payment{pendingCount !== 1 ? 's' : ''}</p>}
        </div>
        <div className="flex items-center gap-2">
          <select value={selectedPeriod} onChange={e => setSelectedPeriod(e.target.value)}
            className="bg-[var(--soul-surface)] border border-[var(--soul-border)] rounded-lg px-3 py-2 text-sm text-[var(--soul-text)] focus:outline-none appearance-none">
            {payrollPeriods.map(p => (
              <option key={p.id} value={p.id}>{MONTH_NAMES[p.month]} {p.year}</option>
            ))}
          </select>
          <Btn variant="secondary" small onClick={exportCSV}>⬇ Export Excel</Btn>
        </div>
      </div>

      {/* Summary stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: 'Total Base', value: fmtCurrency(totalBase), color: 'text-[var(--soul-text)]' },
          { label: 'Total Bonus', value: fmtCurrency(totalBonus), color: 'text-emerald-400' },
          { label: 'Total Deductions', value: fmtCurrency(totalDeductions), color: 'text-red-400' },
          { label: 'Net Payroll', value: fmtCurrency(totalFinal), color: 'text-blue-400' },
        ].map(s => (
          <div key={s.label} className="soul-glass rounded-xl p-3 text-center">
            <p className={cls('text-lg font-bold', s.color)}>{s.value}</p>
            <p className="text-[10px] text-[var(--soul-text-muted)] mt-0.5">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Pending list */}
      {pendingCount > 0 && (
        <div className="soul-glass rounded-xl p-4">
          <p className="text-xs font-semibold text-amber-400 uppercase tracking-wide mb-2">Pending / Deferred Payments</p>
          <div className="flex flex-col gap-2">
            {rows.filter(r => r.paymentStatus !== 'Paid').map(r => (
              <div key={r.employeeId} className="flex items-center justify-between p-2.5 rounded-lg bg-amber-500/8 border border-amber-500/20">
                <div>
                  <p className="text-sm font-medium text-[var(--soul-text)]">{r.employeeName}</p>
                  <p className="text-xs text-[var(--soul-text-muted)]">{r.department}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-bold text-[var(--soul-text)]">{fmtCurrency(r.finalAmount)}</span>
                  <Badge v={statusV(r.paymentStatus)} small>{r.paymentStatus}</Badge>
                  <Btn small onClick={() => updatePayrollRow(selectedPeriod, r.employeeId, { paymentStatus: 'Paid' })}>Mark Paid</Btn>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Main table */}
      <div className="soul-glass rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[var(--soul-border)] bg-[var(--soul-surface)]">
                {['Employee', 'Department', 'Base Salary', 'Bonus', 'Deductions', 'Final', 'Status', ''].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-[10px] font-semibold text-[var(--soul-text-muted)] uppercase tracking-wide whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, i) => (
                <tr key={row.employeeId} className={cls('border-b border-[var(--soul-border)] transition-colors hover:bg-white/2', i === rows.length - 1 && 'border-0')}>
                  <td className="px-4 py-3">
                    <p className="font-medium text-[var(--soul-text)] whitespace-nowrap">{row.employeeName}</p>
                    <p className="text-[11px] text-[var(--soul-text-muted)]">{row.positionTitle}</p>
                  </td>
                  <td className="px-4 py-3 text-xs text-[var(--soul-text-secondary)] whitespace-nowrap">{row.department}</td>
                  <td className="px-4 py-3 text-sm font-medium text-[var(--soul-text)] whitespace-nowrap">{fmtCurrency(row.baseSalary)}</td>

                  {editingRow === row.employeeId ? (
                    <>
                      <td className="px-4 py-3"><input type="number" value={editBonus} onChange={e => setEditBonus(e.target.value)} className="w-24 bg-[var(--soul-surface)] border border-[var(--soul-primary)] rounded px-2 py-1 text-sm text-[var(--soul-text)] focus:outline-none" /></td>
                      <td className="px-4 py-3"><input type="number" value={editDeductions} onChange={e => setEditDeductions(e.target.value)} className="w-24 bg-[var(--soul-surface)] border border-[var(--soul-primary)] rounded px-2 py-1 text-sm text-[var(--soul-text)] focus:outline-none" /></td>
                    </>
                  ) : (
                    <>
                      <td className="px-4 py-3 text-sm text-emerald-400 whitespace-nowrap">{row.bonus > 0 ? `+${fmtCurrency(row.bonus)}` : '—'}</td>
                      <td className="px-4 py-3 text-sm text-red-400 whitespace-nowrap">{fmtCurrency(row.deductions)}</td>
                    </>
                  )}

                  <td className="px-4 py-3 text-sm font-bold text-blue-400 whitespace-nowrap">{fmtCurrency(row.finalAmount)}</td>
                  <td className="px-4 py-3">
                    <select value={row.paymentStatus} onChange={e => updatePayrollRow(selectedPeriod, row.employeeId, { paymentStatus: e.target.value as any })}
                      className="bg-transparent text-xs focus:outline-none cursor-pointer">
                      {['Paid', 'Pending', 'Deferred'].map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    {editingRow === row.employeeId ? (
                      <div className="flex gap-1">
                        <Btn small onClick={() => saveEdit(row)}>Save</Btn>
                        <Btn variant="ghost" small onClick={() => setEditingRow(null)}>✕</Btn>
                      </div>
                    ) : (
                      <Btn variant="ghost" small onClick={() => startEdit(row)}>Edit</Btn>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="bg-[var(--soul-surface)] font-bold">
                <td className="px-4 py-3 text-xs text-[var(--soul-text-muted)] uppercase tracking-wide" colSpan={2}>Total ({rows.length} employees)</td>
                <td className="px-4 py-3 text-sm text-[var(--soul-text)]">{fmtCurrency(totalBase)}</td>
                <td className="px-4 py-3 text-sm text-emerald-400">{fmtCurrency(totalBonus)}</td>
                <td className="px-4 py-3 text-sm text-red-400">{fmtCurrency(totalDeductions)}</td>
                <td className="px-4 py-3 text-sm text-blue-400">{fmtCurrency(totalFinal)}</td>
                <td colSpan={2} />
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  );
}

// ─── TAB 3: EMPLOYEE MANAGEMENT ───────────────────────────────────────────────

function EmployeeProfile({ emp, onClose }: { emp: Employee; onClose: () => void }) {
  const { updateEmployee, addOffboardingRequest } = useData();
  const { currentUser } = useApp();
  const [tab, setTab] = useState<'info' | 'contract' | 'payroll' | 'documents' | 'access'>('info');
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ ...emp });
  const [showOffboard, setShowOffboard] = useState(false);
  const [offboardNotes, setOffboardNotes] = useState('');

  const canEdit = currentUser.role === 'CEO' || currentUser.role === 'HR';

  function saveEdits() {
    updateEmployee(emp.id, form);
    setEditing(false);
  }

  function F(key: keyof typeof form, label: string, readOnly = false) {
    return (
      <Inp
        label={label}
        value={String(form[key] ?? '')}
        onChange={editing && !readOnly ? (v) => setForm(p => ({ ...p, [key]: v })) : undefined}
        readOnly={readOnly || !editing}
      />
    );
  }

  const PROFILE_TABS = [
    { id: 'info', label: 'Personal Info' },
    { id: 'contract', label: 'Contract' },
    { id: 'payroll', label: 'Payroll' },
    { id: 'documents', label: 'Documents' },
    { id: 'access', label: 'Access' },
  ] as const;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
      <div className="relative z-10 bg-[var(--soul-elevated)] border border-[var(--soul-border)] rounded-2xl shadow-2xl w-full max-w-3xl flex flex-col max-h-[90vh]" onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div className="flex items-center gap-4 p-5 border-b border-[var(--soul-border)] flex-shrink-0">
          <Avatar initials={emp.avatar} size={48} />
          <div className="flex-1 min-w-0">
            <h2 className="font-bold text-lg text-[var(--soul-text)]">{emp.name}</h2>
            <p className="text-sm text-[var(--soul-text-muted)]">{emp.positionTitle} · {emp.department}</p>
            <div className="flex items-center gap-2 mt-1">
              <EmployeeStatusBadge status={emp.status} />
              <span className="text-[11px] text-[var(--soul-text-muted)]">Since {emp.startDate}</span>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            {canEdit && emp.status === 'Active' && !editing && (
              <>
                <Btn variant="danger" small onClick={() => setShowOffboard(true)}>Exit / Offboard</Btn>
                <Btn variant="secondary" small onClick={() => setEditing(true)}>Edit Profile</Btn>
              </>
            )}
            {editing && (
              <>
                <Btn small onClick={saveEdits}>Save</Btn>
                <Btn variant="secondary" small onClick={() => { setEditing(false); setForm({ ...emp }); }}>Cancel</Btn>
              </>
            )}
            <button onClick={onClose} className="w-7 h-7 rounded-lg hover:bg-white/10 flex items-center justify-center text-[var(--soul-text-muted)] text-lg">✕</button>
          </div>
        </div>

        {/* Sub-tabs */}
        <div className="flex border-b border-[var(--soul-border)] px-5 flex-shrink-0 overflow-x-auto">
          {PROFILE_TABS.map(t => (
            <button key={t.id} onClick={() => setTab(t.id)}
              className={cls('px-3 py-3 text-xs font-semibold uppercase tracking-wide transition-colors border-b-2 -mb-px whitespace-nowrap',
                tab === t.id ? 'border-blue-500 text-blue-400' : 'border-transparent text-[var(--soul-text-muted)] hover:text-[var(--soul-text)]'
              )}>
              {t.label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5">
          {tab === 'info' && (
            <div className="grid grid-cols-2 gap-4">
              {F('name', 'Full Name')}
              {F('nationalId', 'National ID', true)}
              {F('email', 'Email')}
              {F('phone', 'Phone')}
              {F('positionTitle', 'Position Title', true)}
              {F('department', 'Department', true)}
              {F('team', 'Team', true)}
              {F('startDate', 'Start Date', true)}
            </div>
          )}

          {tab === 'contract' && (
            <div className="grid grid-cols-2 gap-4">
              {F('contractType', 'Contract Type')}
              {F('contractDuration', 'Duration')}
              {F('salary', 'Monthly Salary ($)')}
              {F('probationSalary', 'Probation Salary ($)', true)}
              {F('probationDuration', 'Probation Period', true)}
              {F('benefits', 'Benefits')}
            </div>
          )}

          {tab === 'payroll' && (
            <div className="flex flex-col gap-4">
              <div className="grid grid-cols-3 gap-4">
                <div className="soul-glass rounded-xl p-4 text-center">
                  <p className="text-xl font-bold text-[var(--soul-text)]">{fmtCurrency(emp.salary)}</p>
                  <p className="text-[11px] text-[var(--soul-text-muted)] mt-0.5">Base Salary / month</p>
                </div>
                <div className="soul-glass rounded-xl p-4 text-center">
                  <p className="text-xl font-bold text-red-400">{fmtCurrency(Math.round(emp.salary * 0.09))}</p>
                  <p className="text-[11px] text-[var(--soul-text-muted)] mt-0.5">Deductions (9%)</p>
                </div>
                <div className="soul-glass rounded-xl p-4 text-center">
                  <p className="text-xl font-bold text-blue-400">{fmtCurrency(Math.round(emp.salary * 0.91))}</p>
                  <p className="text-[11px] text-[var(--soul-text-muted)] mt-0.5">Net Monthly</p>
                </div>
              </div>
              <div className="soul-glass rounded-xl p-4">
                <p className="text-xs font-semibold text-[var(--soul-text-muted)] uppercase tracking-wide mb-2">Note</p>
                <p className="text-sm text-[var(--soul-text-secondary)]">Identity and financial/banking information cannot be edited from this Workspace. Changes to salary must be recorded via Payroll Management (Tab 2) for the relevant period.</p>
              </div>
            </div>
          )}

          {tab === 'documents' && (
            <div className="flex flex-col gap-3">
              {[
                { name: 'Employment Contract', date: emp.startDate, type: 'PDF', signed: true },
                { name: 'Non-Disclosure Agreement', date: emp.startDate, type: 'PDF', signed: true },
                { name: 'HR Culture Handbook', date: emp.startDate, type: 'PDF', signed: true },
                { name: 'Profile Completion Form', date: emp.startDate, type: 'Link', signed: emp.onboardingComplete },
              ].map(doc => (
                <div key={doc.name} className="flex items-center gap-3 p-3 soul-glass rounded-xl">
                  <div className="w-8 h-8 rounded-lg bg-blue-500/15 flex items-center justify-center text-blue-400 text-sm flex-shrink-0">📄</div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-[var(--soul-text)]">{doc.name}</p>
                    <p className="text-xs text-[var(--soul-text-muted)]">{doc.type} · {doc.date}</p>
                  </div>
                  {doc.signed
                    ? <Badge v="success" small>✍ Signed</Badge>
                    : <Badge v="warning" small>Pending</Badge>
                  }
                </div>
              ))}
              <Btn variant="secondary" small className="w-fit">+ Upload Document</Btn>
            </div>
          )}

          {tab === 'access' && (
            <div className="flex flex-col gap-3">
              <p className="text-xs text-[var(--soul-text-muted)]">Systems and equipment provisioned to this employee based on their department template.</p>
              {[
                { label: 'GitHub', status: 'Active', type: 'System' },
                { label: 'Jira', status: 'Active', type: 'System' },
                { label: 'Slack', status: 'Active', type: 'System' },
                { label: 'MacBook Pro', status: 'Assigned', type: 'Equipment' },
              ].map(item => (
                <div key={item.label} className="flex items-center justify-between p-3 soul-glass rounded-xl">
                  <div className="flex items-center gap-2">
                    <span className="text-lg">{item.type === 'System' ? '🖥' : '📦'}</span>
                    <div>
                      <p className="text-sm font-medium text-[var(--soul-text)]">{item.label}</p>
                      <p className="text-xs text-[var(--soul-text-muted)]">{item.type}</p>
                    </div>
                  </div>
                  <Badge v="success" small>{item.status}</Badge>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {showOffboard && (
        <Modal title={`Initiate Exit — ${emp.name}`} onClose={() => setShowOffboard(false)}>
          <p className="text-sm text-[var(--soul-text-secondary)]">This will start the offboarding process for {emp.name}. An exit checklist based on their onboarding record will be generated automatically.</p>
          <div className="flex flex-col gap-1">
            <label className="text-[10px] font-semibold text-[var(--soul-text-muted)] uppercase tracking-wide">Notes</label>
            <textarea value={offboardNotes} onChange={e => setOffboardNotes(e.target.value)} rows={3} placeholder="Reason for exit, additional context…"
              className="bg-[var(--soul-surface)] border border-[var(--soul-border)] rounded-lg px-3 py-2 text-sm text-[var(--soul-text)] focus:outline-none focus:ring-1 focus:ring-[var(--soul-primary)] resize-none" />
          </div>
          <div className="flex gap-2 justify-end">
            <Btn variant="secondary" onClick={() => setShowOffboard(false)}>Cancel</Btn>
            <Btn variant="danger" onClick={() => { addOffboardingRequest(emp.id, 'HR Direct', offboardNotes); setShowOffboard(false); onClose(); }}>Confirm Exit</Btn>
          </div>
        </Modal>
      )}
    </div>
  );
}

function AddEmployeeModal({ onClose }: { onClose: () => void }) {
  const { addEmployee, departments } = useData();
  const [name, setName] = useState('');
  const [nameFa, setNameFa] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [positionTitle, setPositionTitle] = useState('');
  const [deptId, setDeptId] = useState('dept-eng');
  const [team, setTeam] = useState('');
  const [salary, setSalary] = useState('');
  const [startDate, setStartDate] = useState(today());
  const [contractType, setContractType] = useState('Full-time');

  const dept = departments.find(d => d.id === deptId);

  // Find vacant positions for this dept
  const vacantPositions = useMemo(() => {
    const positions: { id: string; title: string; team: string }[] = [];
    if (!dept) return positions;
    dept.teams.forEach(t => {
      if (t.managerPosition.status !== 'Filled') positions.push({ id: t.managerPosition.id, title: t.managerPosition.title, team: t.name });
      t.positions.filter(p => p.status !== 'Filled').forEach(p => positions.push({ id: p.id, title: p.title, team: t.name }));
    });
    return positions;
  }, [dept]);

  const [positionId, setPositionId] = useState('');

  function handleSubmit() {
    if (!name || !email || !salary) return;
    const initials = name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
    const pos = vacantPositions.find(p => p.id === positionId);
    addEmployee({
      name, nameFa: nameFa || name,
      nationalId: '',
      email, phone,
      avatar: initials,
      positionTitle: pos?.title ?? positionTitle,
      positionTitleFa: pos?.title ?? positionTitle,
      positionId: positionId || '',
      department: dept?.name ?? '',
      departmentFa: dept?.nameFa ?? '',
      team: pos?.team ?? team,
      teamFa: pos?.team ?? team,
      startDate, contractType: contractType as any,
      contractDuration: '12 months',
      salary: parseInt(salary, 10) || 0,
      probationSalary: Math.round((parseInt(salary, 10) || 0) * 0.85),
      probationDuration: '3 months',
      benefits: 'Health insurance',
    });
    onClose();
  }

  return (
    <Modal title="Add Employee" onClose={onClose} wide>
      <div className="grid grid-cols-2 gap-3">
        <Inp label="Full Name" value={name} onChange={setName} placeholder="e.g. Mehdi Zamani" />
        <Inp label="Full Name (Farsi)" value={nameFa} onChange={setNameFa} placeholder="e.g. مهدی زمانی" />
        <Inp label="Email" value={email} onChange={setEmail} type="email" placeholder="employee@soul.ir" />
        <Inp label="Phone" value={phone} onChange={setPhone} placeholder="+98 912 …" />
      </div>
      <Sel label="Department" value={deptId} onChange={v => { setDeptId(v); setPositionId(''); }}
        options={departments.map(d => ({ v: d.id, l: d.name }))} />
      {vacantPositions.length > 0 ? (
        <Sel label="Position (vacant)" value={positionId} onChange={setPositionId}
          options={[{ v: '', l: '— Select a vacant position —' }, ...vacantPositions.map(p => ({ v: p.id, l: `${p.title} (${p.team})` }))]} />
      ) : (
        <Inp label="Position Title" value={positionTitle} onChange={setPositionTitle} placeholder="e.g. DevOps Engineer" />
      )}
      <div className="grid grid-cols-2 gap-3">
        <Inp label="Monthly Salary ($)" value={salary} onChange={setSalary} type="number" placeholder="e.g. 4500" />
        <Inp label="Start Date" value={startDate} onChange={setStartDate} type="date" />
        <Sel label="Contract Type" value={contractType} onChange={setContractType}
          options={[{ v: 'Full-time', l: 'Full-time' }, { v: 'Part-time', l: 'Part-time' }, { v: 'Contract', l: 'Contract' }]} />
      </div>
      <div className="flex gap-2 justify-end pt-1">
        <Btn variant="secondary" onClick={onClose}>Cancel</Btn>
        <Btn onClick={handleSubmit} disabled={!name || !email || !salary}>Add Employee</Btn>
      </div>
    </Modal>
  );
}

function Tab3EmployeeManagement() {
  const { employees } = useData();
  const { currentUser } = useApp();
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('Active');
  const [filterDept, setFilterDept] = useState('All');
  const [selectedEmp, setSelectedEmp] = useState<Employee | null>(null);
  const [showAdd, setShowAdd] = useState(false);

  const canManage = currentUser.role === 'CEO' || currentUser.role === 'HR';

  const depts = useMemo(() => ['All', ...Array.from(new Set(employees.map(e => e.department)))], [employees]);

  const visible = useMemo(() => employees
    .filter(e => currentUser.role === 'DeptManager' ? e.department === (currentUser.deptId === 'dept-eng' ? 'Engineering' : currentUser.deptId === 'dept-marketing' ? 'Marketing' : 'Finance') : true)
    .filter(e => filterStatus === 'All' || e.status === filterStatus)
    .filter(e => filterDept === 'All' || e.department === filterDept)
    .filter(e => !search || e.name.toLowerCase().includes(search.toLowerCase()) || e.positionTitle.toLowerCase().includes(search.toLowerCase()) || e.email.toLowerCase().includes(search.toLowerCase()))
  , [employees, currentUser, filterStatus, filterDept, search]);

  const activeCount = employees.filter(e => e.status === 'Active').length;
  const offboardingCount = employees.filter(e => e.status === 'Offboarding').length;

  return (
    <div className="flex flex-col gap-4 h-full overflow-y-auto p-4">
      {/* Stats */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: 'Active Employees', value: activeCount, color: 'text-emerald-400' },
          { label: 'Offboarding', value: offboardingCount, color: 'text-amber-400' },
          { label: 'Total Headcount', value: employees.length, color: 'text-[var(--soul-text)]' },
        ].map(s => (
          <div key={s.label} className="soul-glass rounded-xl p-3 text-center">
            <p className={cls('text-xl font-bold', s.color)}>{s.value}</p>
            <p className="text-[10px] text-[var(--soul-text-muted)] mt-0.5">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Controls */}
      <div className="flex gap-2 flex-wrap items-center">
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search employees…"
          className="flex-1 min-w-40 bg-[var(--soul-surface)] border border-[var(--soul-border)] rounded-lg px-3 py-2 text-sm text-[var(--soul-text)] placeholder:text-[var(--soul-text-muted)] focus:outline-none focus:ring-1 focus:ring-[var(--soul-primary)]" />
        <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} className="bg-[var(--soul-surface)] border border-[var(--soul-border)] rounded-lg px-3 py-2 text-sm text-[var(--soul-text)] focus:outline-none appearance-none">
          {['All', 'Active', 'Offboarding', 'Settled'].map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select value={filterDept} onChange={e => setFilterDept(e.target.value)} className="bg-[var(--soul-surface)] border border-[var(--soul-border)] rounded-lg px-3 py-2 text-sm text-[var(--soul-text)] focus:outline-none appearance-none">
          {depts.map(d => <option key={d} value={d}>{d}</option>)}
        </select>
        {canManage && <Btn small onClick={() => setShowAdd(true)}>+ Add Employee</Btn>}
      </div>

      {/* Employee list */}
      <div className="flex flex-col gap-2">
        {visible.length === 0 && (
          <div className="text-center py-16">
            <p className="text-3xl mb-2">👥</p>
            <p className="text-sm text-[var(--soul-text-muted)]">No employees match your filters.</p>
          </div>
        )}
        {visible.map(emp => (
          <button key={emp.id} onClick={() => setSelectedEmp(emp)}
            className="w-full flex items-center gap-4 p-4 soul-glass soul-glass-hover rounded-xl text-left transition-all animate-fade-in">
            <Avatar initials={emp.avatar} size={40} />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <p className="font-semibold text-sm text-[var(--soul-text)]">{emp.name}</p>
                <EmployeeStatusBadge status={emp.status} />
              </div>
              <p className="text-xs text-[var(--soul-text-muted)] mt-0.5">{emp.positionTitle} · {emp.department}</p>
            </div>
            <div className="hidden sm:block text-right flex-shrink-0">
              <p className="text-xs text-[var(--soul-text-muted)]">Since {emp.startDate}</p>
              <p className="text-xs text-[var(--soul-text-secondary)] mt-0.5">{emp.contractType}</p>
            </div>
            <span className="text-[var(--soul-text-muted)] text-xs flex-shrink-0">→</span>
          </button>
        ))}
      </div>

      {selectedEmp && <EmployeeProfile emp={selectedEmp} onClose={() => setSelectedEmp(null)} />}
      {showAdd && <AddEmployeeModal onClose={() => setShowAdd(false)} />}
    </div>
  );
}

// ─── Main Workspace ────────────────────────────────────────────────────────────

export default function HRWorkspace() {
  const { employees, onboardingRecords, offboardingRequests } = useData();
  const [activeTab, setActiveTab] = useState<'onboarding' | 'payroll' | 'employees'>('onboarding');

  const inProgressOnboarding = onboardingRecords.filter(r => r.status === 'In Progress').length;
  const pendingOffboarding = offboardingRequests.filter(r => r.status === 'Requested' || r.status === 'Approved').length;
  const activeEmployees = employees.filter(e => e.status === 'Active').length;

  const TABS = [
    { id: 'onboarding' as const, label: 'Onboarding & Offboarding', badge: (inProgressOnboarding + pendingOffboarding) || undefined },
    { id: 'payroll' as const, label: 'Payroll & Salary', badge: undefined },
    { id: 'employees' as const, label: 'Employee Management', badge: undefined },
  ];

  return (
    <div className="flex flex-col h-full min-h-0 bg-[var(--soul-bg)]">
      {/* Top bar */}
      <div className="flex-shrink-0 soul-topbar px-5 py-3 flex items-center justify-between gap-4">
        <div>
          <h1 className="font-bold text-base text-[var(--soul-text)]">HR Operations</h1>
          <p className="text-xs text-[var(--soul-text-muted)]">{activeEmployees} active employees · {inProgressOnboarding} onboarding · {pendingOffboarding} offboarding</p>
        </div>
      </div>

      {/* Tab bar */}
      <div className="flex-shrink-0 flex border-b border-[var(--soul-border)] px-5">
        {TABS.map(tab => (
          <button key={tab.id} onClick={() => setActiveTab(tab.id)}
            className={cls(
              'flex items-center gap-2 px-4 py-3.5 text-xs font-semibold uppercase tracking-wide transition-colors border-b-2 -mb-px whitespace-nowrap',
              activeTab === tab.id ? 'border-blue-500 text-blue-400' : 'border-transparent text-[var(--soul-text-muted)] hover:text-[var(--soul-text)]'
            )}>
            {tab.label}
            {tab.badge !== undefined && (
              <span className="bg-amber-500/20 text-amber-400 text-[10px] font-bold px-1.5 py-0.5 rounded-full">{tab.badge}</span>
            )}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div className="flex-1 min-h-0 overflow-hidden">
        {activeTab === 'onboarding' && <Tab1OnboardingOffboarding />}
        {activeTab === 'payroll' && <Tab2Payroll />}
        {activeTab === 'employees' && <Tab3EmployeeManagement />}
      </div>
    </div>
  );
}
