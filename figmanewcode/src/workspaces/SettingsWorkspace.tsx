import { useState, ReactNode } from 'react';
import { useApp } from '../context/AppContext';
import { useData } from '../context/DataContext';
import { SoulSelect } from '../components/ui/SoulSelect';

// ─── Types ─────────────────────────────────────────────────────────────────

interface CompanyProfile {
  name: string;
  nameFa: string;
  industry: string;
  size: string;
  timezone: string;
  country: string;
  website: string;
  address: string;
  registrationId: string;
  fiscalYearStart: string;
}

interface SystemUser {
  id: string;
  name: string;
  nameFa: string;
  email: string;
  role: 'CEO' | 'HR' | 'DeptManager' | 'Employee';
  department?: string;
  status: 'Active' | 'Invited' | 'Disabled';
  lastLogin: string;
  initials: string;
}

interface NotifRule {
  id: string;
  event: string;
  eventFa: string;
  category: string;
  email: boolean;
  inApp: boolean;
  roles: string[];
}

interface Integration {
  id: string;
  name: string;
  description: string;
  descriptionFa: string;
  icon: string;
  connected: boolean;
  connectedAt?: string;
}

// ─── Connector types (Epic 02) ─────────────────────────────────────────────

type ConnectorType = 'Job Board' | 'Onboarding';
type ConnectorStatus = 'Not Connected' | 'Waiting for Approval' | 'Connected' | 'Disconnected';
type ConnectionMethod = 'Number ID' | 'QR Code';
type ScopeType = 'Entire Organization' | 'Department' | 'Team' | 'Position';

interface ConnectorScope {
  type: ScopeType;
  entityId?: string;
  entityName?: string;
  entityNameFa?: string;
}

interface Connector {
  id: string;
  systemId: string;
  systemName: string;
  systemNameFa: string;
  systemIcon: string;
  connectorType: ConnectorType;
  scope?: ConnectorScope;
  status: ConnectorStatus;
  connectionMethod?: ConnectionMethod;
  lastActivity?: string;
  connectedAt?: string;
  createdBy: string;
}

interface AvailableSystem {
  id: string;
  name: string;
  nameFa: string;
  icon: string;
  category: string;
  categoryFa: string;
  types: ConnectorType[];
}

interface AuditEntry {
  id: string;
  date: string;
  actor: string;
  action: string;
  actionFa: string;
  target: string;
  ip: string;
}

// ─── Initial Data ──────────────────────────────────────────────────────────

const initialCompany: CompanyProfile = {
  name: 'Soul Technologies',
  nameFa: 'فناوری soul',
  industry: 'Technology / Software',
  size: '51–200',
  timezone: 'Asia/Tehran (GMT+3:30)',
  country: 'Iran',
  website: 'https://soul.io',
  address: 'No. 12, Vali-e-Asr Ave, Tehran',
  registrationId: '14002831905',
  fiscalYearStart: 'April 1',
};

const initialUsers: SystemUser[] = [
  { id: 'u-ceo', name: 'Arash Karimi', nameFa: 'آرش کریمی', email: 'arash@soul.io', role: 'CEO', status: 'Active', lastLogin: '2026-09-10', initials: 'AK' },
  { id: 'u-hr', name: 'Sara Nazari', nameFa: 'سارا نظری', email: 'sara@soul.io', role: 'HR', status: 'Active', lastLogin: '2026-09-10', initials: 'SN' },
  { id: 'u-dm', name: 'Sina Ahmadi', nameFa: 'سینا احمدی', email: 'sina@soul.io', role: 'DeptManager', department: 'Engineering', status: 'Active', lastLogin: '2026-09-09', initials: 'SA' },
  { id: 'u-emp', name: 'Reza Moradi', nameFa: 'رضا مرادی', email: 'reza@soul.io', role: 'Employee', department: 'Engineering', status: 'Active', lastLogin: '2026-09-08', initials: 'RM' },
  { id: 'u-inv1', name: 'Negar Hosseini', nameFa: 'نگار حسینی', email: 'negar@soul.io', role: 'HR', status: 'Invited', lastLogin: '—', initials: 'NH' },
  { id: 'u-dis1', name: 'Dariush Morad', nameFa: 'داریوش مراد', email: 'dariush@soul.io', role: 'Employee', department: 'Marketing', status: 'Disabled', lastLogin: '2026-07-15', initials: 'DM' },
];

const initialNotifs: NotifRule[] = [
  { id: 'n1', event: 'New Hiring Request', eventFa: 'درخواست جذب جدید', category: 'Talent', email: true, inApp: true, roles: ['CEO', 'HR'] },
  { id: 'n2', event: 'Approval Required', eventFa: 'نیاز به تأیید', category: 'Talent', email: true, inApp: true, roles: ['CEO', 'HR'] },
  { id: 'n3', event: 'Candidate Rejected', eventFa: 'رد کاندیدا', category: 'Talent', email: false, inApp: true, roles: ['HR'] },
  { id: 'n4', event: 'Offer Accepted', eventFa: 'پذیرش پیشنهاد', category: 'Talent', email: true, inApp: true, roles: ['CEO', 'HR'] },
  { id: 'n5', event: 'Onboarding Started', eventFa: 'شروع آموزش', category: 'HR Ops', email: true, inApp: true, roles: ['HR'] },
  { id: 'n6', event: 'Onboarding Completed', eventFa: 'پایان آموزش', category: 'HR Ops', email: false, inApp: true, roles: ['HR'] },
  { id: 'n7', event: 'Offboarding Request', eventFa: 'درخواست خروج', category: 'HR Ops', email: true, inApp: true, roles: ['CEO', 'HR'] },
  { id: 'n8', event: 'Payroll Period Opened', eventFa: 'دوره حقوق باز شد', category: 'Payroll', email: true, inApp: true, roles: ['HR'] },
  { id: 'n9', event: 'Salary Payment Deferred', eventFa: 'تأخیر پرداخت حقوق', category: 'Payroll', email: true, inApp: true, roles: ['CEO', 'HR'] },
  { id: 'n10', event: 'New Announcement Published', eventFa: 'اطلاعیه جدید منتشر شد', category: 'ESS', email: false, inApp: true, roles: ['Employee'] },
];

const AVAILABLE_SYSTEMS: AvailableSystem[] = [
  { id: 'sys-slack', name: 'Slack', nameFa: 'اسلک', icon: 'S', category: 'Communication', categoryFa: 'ارتباطات', types: ['Onboarding'] },
  { id: 'sys-jira', name: 'Jira', nameFa: 'جیرا', icon: 'J', category: 'Project Management', categoryFa: 'مدیریت پروژه', types: ['Onboarding'] },
  { id: 'sys-crm', name: 'CRM', nameFa: 'CRM', icon: 'C', category: 'CRM', categoryFa: 'CRM', types: ['Onboarding'] },
  { id: 'sys-notion', name: 'Notion', nameFa: 'نوشن', icon: 'N', category: 'Project Management', categoryFa: 'مدیریت پروژه', types: ['Onboarding'] },
  { id: 'sys-gsuite', name: 'Google Workspace', nameFa: 'گوگل ورک‌اسپیس', icon: 'G', category: 'Communication', categoryFa: 'ارتباطات', types: ['Onboarding'] },
  { id: 'sys-accounting', name: 'Accounting', nameFa: 'حسابداری', icon: 'A', category: 'Accounting', categoryFa: 'حسابداری', types: ['Onboarding'] },
  { id: 'sys-linkedin', name: 'LinkedIn Jobs', nameFa: 'لینکدین جابز', icon: 'Li', category: 'Job Board', categoryFa: 'تابلو آگهی', types: ['Job Board'] },
  { id: 'sys-jobinja', name: 'Jobinja', nameFa: 'جابینجا', icon: 'Jb', category: 'Job Board', categoryFa: 'تابلو آگهی', types: ['Job Board'] },
  { id: 'sys-indeed', name: 'Indeed', nameFa: 'ایندید', icon: 'In', category: 'Job Board', categoryFa: 'تابلو آگهی', types: ['Job Board'] },
];

const initialConnectors: Connector[] = [
  {
    id: 'con-1', systemId: 'sys-slack', systemName: 'Slack', systemNameFa: 'اسلک', systemIcon: 'S',
    connectorType: 'Onboarding', scope: { type: 'Entire Organization' },
    status: 'Connected', connectionMethod: 'QR Code', connectedAt: '2026-06-01', lastActivity: '2026-09-10', createdBy: 'Arash Karimi',
  },
  {
    id: 'con-2', systemId: 'sys-jira', systemName: 'Jira', systemNameFa: 'جیرا', systemIcon: 'J',
    connectorType: 'Onboarding', scope: { type: 'Department', entityId: 'dept-eng', entityName: 'Engineering', entityNameFa: 'مهندسی' },
    status: 'Connected', connectionMethod: 'Number ID', connectedAt: '2026-07-15', lastActivity: '2026-09-08', createdBy: 'Arash Karimi',
  },
  {
    id: 'con-3', systemId: 'sys-linkedin', systemName: 'LinkedIn Jobs', systemNameFa: 'لینکدین جابز', systemIcon: 'Li',
    connectorType: 'Job Board', status: 'Waiting for Approval', connectionMethod: 'Number ID', lastActivity: '2026-09-10', createdBy: 'Sara Nazari',
  },
  {
    id: 'con-4', systemId: 'sys-crm', systemName: 'CRM', systemNameFa: 'CRM', systemIcon: 'C',
    connectorType: 'Onboarding', scope: { type: 'Department', entityId: 'dept-mkt', entityName: 'Marketing', entityNameFa: 'بازاریابی' },
    status: 'Disconnected', connectionMethod: 'QR Code', connectedAt: '2026-05-10', lastActivity: '2026-08-30', createdBy: 'Arash Karimi',
  },
];

const initialIntegrations: Integration[] = [
  { id: 'int-slack', name: 'Slack', description: 'Send notifications and hiring updates to Slack channels', descriptionFa: 'ارسال اعلان‌ها و به‌روزرسانی‌های جذب به کانال‌های Slack', icon: 'S', connected: true, connectedAt: '2026-06-01' },
  { id: 'int-email', name: 'SMTP / Email', description: 'Configure outbound email delivery for system notifications', descriptionFa: 'پیکربندی ارسال ایمیل برای اعلان‌های سیستم', icon: '@', connected: true, connectedAt: '2026-05-15' },
  { id: 'int-cal', name: 'Google Calendar', description: 'Sync interview schedules and HR events to Google Calendar', descriptionFa: 'همگام‌سازی مصاحبه‌ها و رویدادهای منابع انسانی با Google Calendar', icon: 'G', connected: false },
  { id: 'int-jira', name: 'Jira', description: 'Create onboarding tasks automatically in Jira when a hire is confirmed', descriptionFa: 'ایجاد خودکار تسک‌های آموزش در Jira هنگام تأیید استخدام', icon: 'J', connected: false },
  { id: 'int-hr360', name: 'HR360 Payroll', description: 'Export payroll data to HR360 for automated processing', descriptionFa: 'خروجی اطلاعات حقوق برای پردازش خودکار در HR360', icon: 'P', connected: false },
  { id: 'int-doc', name: 'DocuSign', description: 'Enable digital contract signing and employment document workflows', descriptionFa: 'امکان امضای دیجیتال قراردادها و اسناد استخدامی', icon: 'D', connected: true, connectedAt: '2026-07-20' },
];

const initialAudit: AuditEntry[] = [
  { id: 'a1', date: '2026-09-10 09:42', actor: 'Sara Nazari', action: 'Approved offboarding for Dariush Morad', actionFa: 'تأیید خروج داریوش مراد', target: 'Offboarding / emp-15', ip: '185.12.x.x' },
  { id: 'a2', date: '2026-09-10 08:15', actor: 'Arash Karimi', action: 'Approved hiring request HR-024', actionFa: 'تأیید درخواست جذب HR-024', target: 'Talent / HR-024', ip: '185.12.x.x' },
  { id: 'a3', date: '2026-09-09 16:33', actor: 'Sara Nazari', action: 'Published JD for Marketing Director position', actionFa: 'انتشار شرح شغل مدیر بازاریابی', target: 'Talent / HR-021', ip: '185.12.x.x' },
  { id: 'a4', date: '2026-09-09 14:00', actor: 'Sara Nazari', action: 'Added employee Reza Moradi', actionFa: 'افزودن کارمند رضا مرادی', target: 'HR Ops / emp-14', ip: '185.12.x.x' },
  { id: 'a5', date: '2026-09-08 11:20', actor: 'Arash Karimi', action: 'Updated company profile — website changed', actionFa: 'به‌روزرسانی پروفایل شرکت — وبسایت تغییر کرد', target: 'Settings / Company', ip: '185.12.x.x' },
  { id: 'a6', date: '2026-09-07 10:05', actor: 'Sara Nazari', action: 'Invited Negar Hosseini as HR user', actionFa: 'دعوت نگار حسینی به‌عنوان کاربر منابع انسانی', target: 'Settings / Users', ip: '185.12.x.x' },
  { id: 'a7', date: '2026-09-06 15:48', actor: 'Arash Karimi', action: 'Connected Slack integration', actionFa: 'اتصال یکپارچه‌سازی Slack', target: 'Settings / Integrations', ip: '185.12.x.x' },
  { id: 'a8', date: '2026-09-05 09:30', actor: 'Sara Nazari', action: 'Updated payroll period — September 2026', actionFa: 'به‌روزرسانی دوره حقوق — شهریور ۱۴۰۵', target: 'HR Ops / Payroll', ip: '185.12.x.x' },
];

// ─── Section type ─────────────────────────────────────────────────────────

type Section = 'company' | 'users' | 'notifications' | 'connectors' | 'security' | 'system';

// ─── Shared UI atoms ──────────────────────────────────────────────────────

function SectionCard({ title, subtitle, children, action }: { title: string; subtitle?: string; children: ReactNode; action?: ReactNode }) {
  return (
    <div className="soul-glass rounded-xl overflow-hidden">
      <div className="px-5 py-4 flex items-center justify-between" style={{ borderBottom: '1px solid var(--soul-border)' }}>
        <div>
          <h3 className="text-sm font-semibold" style={{ color: 'var(--soul-text)' }}>{title}</h3>
          {subtitle && <p className="text-xs mt-0.5" style={{ color: 'var(--soul-text-muted)' }}>{subtitle}</p>}
        </div>
        {action}
      </div>
      <div className="p-5">{children}</div>
    </div>
  );
}

function FieldRow({ label, value, editable, onChange, type = 'text' }: { label: string; value: string; editable: boolean; onChange?: (v: string) => void; type?: string }) {
  return (
    <div className="flex items-center justify-between py-2.5" style={{ borderBottom: '1px solid var(--soul-border)' }}>
      <label className="text-xs w-40 flex-shrink-0" style={{ color: 'var(--soul-text-muted)' }}>{label}</label>
      {editable && onChange ? (
        <input
          value={value}
          onChange={e => onChange(e.target.value)}
          type={type}
          className="flex-1 px-3 py-1.5 rounded-lg text-sm border-0 outline-none text-end"
          style={{ background: 'var(--soul-bg)', color: 'var(--soul-text)' }}
        />
      ) : (
        <span className="text-sm text-end" style={{ color: 'var(--soul-text)' }}>{value || '—'}</span>
      )}
    </div>
  );
}

function Toggle({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      onClick={() => onChange(!on)}
      className="relative w-9 h-5 rounded-full transition-all flex-shrink-0"
      style={{ background: on ? 'var(--soul-primary)' : 'var(--soul-elevated)' }}
    >
      <span
        className="absolute top-0.5 w-4 h-4 rounded-full transition-all"
        style={{ background: '#fff', left: on ? '17px' : '2px' }}
      />
    </button>
  );
}

function Badge({ text, color }: { text: string; color: 'green' | 'amber' | 'red' | 'blue' | 'muted' }) {
  const styles: Record<string, { background: string; color: string }> = {
    green: { background: '#16a34a22', color: '#16a34a' },
    amber: { background: '#d9770622', color: '#d97706' },
    red: { background: '#dc262622', color: '#dc2626' },
    blue: { background: 'var(--soul-primary-subtle)', color: 'var(--soul-primary)' },
    muted: { background: 'var(--soul-elevated)', color: 'var(--soul-text-muted)' },
  };
  return (
    <span className="text-xs px-2 py-0.5 rounded-full font-medium" style={styles[color]}>
      {text}
    </span>
  );
}

// ─── Section: Company Profile ─────────────────────────────────────────────

function CompanySection({ fa }: { fa: boolean }) {
  const [company, setCompany] = useState<CompanyProfile>(initialCompany);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<CompanyProfile>(initialCompany);

  function update(key: keyof CompanyProfile) {
    return (v: string) => setDraft(d => ({ ...d, [key]: v }));
  }

  function save() { setCompany(draft); setEditing(false); }
  function cancel() { setDraft(company); setEditing(false); }

  const src = editing ? draft : company;

  return (
    <div className="space-y-4 animate-fade-in">
      <SectionCard
        title={fa ? 'پروفایل شرکت' : 'Company Profile'}
        subtitle={fa ? 'اطلاعات پایه سازمان' : 'Basic organization information'}
        action={
          editing ? (
            <div className="flex gap-2">
              <button onClick={save} className="px-3 py-1.5 rounded-lg text-xs font-medium" style={{ background: 'var(--soul-primary)', color: '#fff' }}>
                {fa ? 'ذخیره' : 'Save'}
              </button>
              <button onClick={cancel} className="px-3 py-1.5 rounded-lg text-xs font-medium" style={{ background: 'var(--soul-elevated)', color: 'var(--soul-text)' }}>
                {fa ? 'لغو' : 'Cancel'}
              </button>
            </div>
          ) : (
            <button onClick={() => setEditing(true)} className="px-3 py-1.5 rounded-lg text-xs font-medium" style={{ background: 'var(--soul-elevated)', color: 'var(--soul-text)' }}>
              {fa ? 'ویرایش' : 'Edit'}
            </button>
          )
        }
      >
        <div className="flex items-center gap-4 mb-4 pb-4" style={{ borderBottom: '1px solid var(--soul-border)' }}>
          <div className="w-14 h-14 rounded-xl flex items-center justify-center font-bold text-lg text-white flex-shrink-0"
            style={{ background: 'linear-gradient(135deg, var(--soul-primary), #7c3aed)' }}>
            N
          </div>
          <div>
            <p className="font-bold text-base" style={{ color: 'var(--soul-text)' }}>{company.name}</p>
            <p className="text-sm" style={{ color: 'var(--soul-text-muted)' }}>{company.nameFa}</p>
            <p className="text-xs mt-1" style={{ color: 'var(--soul-text-muted)' }}>{company.industry} · {company.size} {fa ? 'نفر' : 'employees'}</p>
          </div>
        </div>
        <FieldRow label={fa ? 'نام (انگلیسی)' : 'Name (English)'} value={src.name} editable={editing} onChange={update('name')} />
        <FieldRow label={fa ? 'نام (فارسی)' : 'Name (Persian)'} value={src.nameFa} editable={editing} onChange={update('nameFa')} />
        <FieldRow label={fa ? 'صنعت' : 'Industry'} value={src.industry} editable={editing} onChange={update('industry')} />
        <FieldRow label={fa ? 'اندازه شرکت' : 'Company Size'} value={src.size} editable={editing} onChange={update('size')} />
        <FieldRow label={fa ? 'منطقه زمانی' : 'Timezone'} value={src.timezone} editable={editing} onChange={update('timezone')} />
        <FieldRow label={fa ? 'کشور' : 'Country'} value={src.country} editable={editing} onChange={update('country')} />
        <FieldRow label={fa ? 'وبسایت' : 'Website'} value={src.website} editable={editing} onChange={update('website')} />
        <FieldRow label={fa ? 'آدرس' : 'Address'} value={src.address} editable={editing} onChange={update('address')} />
        <FieldRow label={fa ? 'شناسه ثبت' : 'Registration ID'} value={src.registrationId} editable={editing} onChange={update('registrationId')} />
        <FieldRow label={fa ? 'شروع سال مالی' : 'Fiscal Year Start'} value={src.fiscalYearStart} editable={editing} onChange={update('fiscalYearStart')} />
      </SectionCard>

      {/* Workspace Visibility */}
      <SectionCard title={fa ? 'دسترسی به فضاهای کاری' : 'Workspace Visibility'} subtitle={fa ? 'تعیین کنید کدام نقش به هر فضای کاری دسترسی دارد' : 'Define which roles can access each workspace'}>
        {[
          { ws: fa ? 'چارت سازمانی' : 'Organization Chart', roles: ['CEO', 'HR', 'DeptManager'] },
          { ws: fa ? 'جذب نیرو' : 'Talent Acquisition', roles: ['CEO', 'HR'] },
          { ws: fa ? 'عملیات منابع انسانی' : 'HR Operations', roles: ['HR'] },
          { ws: fa ? 'سلف‌سرویس' : 'Employee Self-Service', roles: ['Employee'] },
          { ws: fa ? 'تنظیمات' : 'Settings', roles: ['CEO', 'HR'] },
        ].map((item, i) => (
          <div key={i} className="flex items-center justify-between py-2.5" style={{ borderBottom: i < 4 ? '1px solid var(--soul-border)' : 'none' }}>
            <span className="text-sm" style={{ color: 'var(--soul-text)' }}>{item.ws}</span>
            <div className="flex gap-1.5">
              {item.roles.map(r => <Badge key={r} text={r} color="blue" />)}
            </div>
          </div>
        ))}
      </SectionCard>
    </div>
  );
}

// ─── Section: Users & Roles ───────────────────────────────────────────────

const ROLE_COLORS: Record<string, 'green' | 'blue' | 'amber' | 'muted'> = {
  CEO: 'green', HR: 'blue', DeptManager: 'amber', Employee: 'muted',
};

function UsersSection({ fa }: { fa: boolean }) {
  const [users, setUsers] = useState<SystemUser[]>(initialUsers);
  const [showInvite, setShowInvite] = useState(false);
  const [inviteName, setInviteName] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<SystemUser['role']>('Employee');
  const [filter, setFilter] = useState<'All' | SystemUser['status']>('All');

  function handleInvite() {
    if (!inviteName.trim() || !inviteEmail.trim()) return;
    const initials = inviteName.trim().split(' ').map((w: string) => w[0]).join('').toUpperCase().slice(0, 2);
    const newUser: SystemUser = {
      id: `u-${Date.now()}`,
      name: inviteName.trim(),
      nameFa: inviteName.trim(),
      email: inviteEmail.trim(),
      role: inviteRole,
      status: 'Invited',
      lastLogin: '—',
      initials,
    };
    setUsers(prev => [...prev, newUser]);
    setInviteName(''); setInviteEmail(''); setShowInvite(false);
  }

  function toggleStatus(userId: string) {
    setUsers(prev => prev.map(u => u.id === userId ? {
      ...u,
      status: u.status === 'Active' ? 'Disabled' : u.status === 'Disabled' ? 'Active' : u.status,
    } : u));
  }

  const filtered = filter === 'All' ? users : users.filter(u => u.status === filter);
  const counts = { All: users.length, Active: users.filter(u => u.status === 'Active').length, Invited: users.filter(u => u.status === 'Invited').length, Disabled: users.filter(u => u.status === 'Disabled').length };

  return (
    <div className="space-y-4 animate-fade-in">
      {/* Stats row */}
      <div className="grid grid-cols-4 gap-3">
        {(['All', 'Active', 'Invited', 'Disabled'] as const).map(s => (
          <button
            key={s}
            onClick={() => setFilter(s)}
            className="soul-glass rounded-xl p-4 text-left transition-all"
            style={{ outline: filter === s ? '2px solid var(--soul-primary)' : '2px solid transparent' }}
          >
            <p className="text-2xl font-bold" style={{ color: 'var(--soul-text)' }}>{counts[s]}</p>
            <p className="text-xs mt-1" style={{ color: 'var(--soul-text-muted)' }}>
              {s === 'All' ? (fa ? 'کل کاربران' : 'Total') : s === 'Active' ? (fa ? 'فعال' : 'Active') : s === 'Invited' ? (fa ? 'دعوت‌شده' : 'Invited') : (fa ? 'غیرفعال' : 'Disabled')}
            </p>
          </button>
        ))}
      </div>

      <SectionCard
        title={fa ? 'کاربران سیستم' : 'System Users'}
        subtitle={fa ? 'مدیریت دسترسی‌ها و نقش‌ها' : 'Manage access and roles'}
        action={
          <button
            onClick={() => setShowInvite(v => !v)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all"
            style={{ background: 'var(--soul-primary)', color: '#fff' }}
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>
            {fa ? 'دعوت کاربر' : 'Invite User'}
          </button>
        }
      >
        {showInvite && (
          <div className="rounded-xl p-4 mb-4 space-y-3 animate-fade-in" style={{ background: 'var(--soul-bg)', border: '1px solid var(--soul-border)' }}>
            <p className="text-xs font-semibold" style={{ color: 'var(--soul-text)' }}>{fa ? 'دعوت کاربر جدید' : 'Invite New User'}</p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs block mb-1" style={{ color: 'var(--soul-text-muted)' }}>{fa ? 'نام' : 'Full Name'}</label>
                <input value={inviteName} onChange={e => setInviteName(e.target.value)} className="w-full px-3 py-2 rounded-lg text-sm border-0 outline-none" style={{ background: 'var(--soul-elevated)', color: 'var(--soul-text)' }} placeholder={fa ? 'نام کامل' : 'Full name'} />
              </div>
              <div>
                <label className="text-xs block mb-1" style={{ color: 'var(--soul-text-muted)' }}>{fa ? 'ایمیل' : 'Email'}</label>
                <input value={inviteEmail} onChange={e => setInviteEmail(e.target.value)} type="email" className="w-full px-3 py-2 rounded-lg text-sm border-0 outline-none" style={{ background: 'var(--soul-elevated)', color: 'var(--soul-text)' }} placeholder="user@company.com" />
              </div>
            </div>
            <div>
              <label className="text-xs block mb-1" style={{ color: 'var(--soul-text-muted)' }}>{fa ? 'نقش' : 'Role'}</label>
              <SoulSelect value={inviteRole} onChange={v => setInviteRole(v as SystemUser['role'])}
                options={[
                  { value: 'CEO', label: 'CEO' },
                  { value: 'HR', label: 'HR' },
                  { value: 'DeptManager', label: fa ? 'مدیر دپارتمان' : 'Department Manager', labelFa: 'مدیر دپارتمان' },
                  { value: 'Employee', label: fa ? 'کارمند' : 'Employee', labelFa: 'کارمند' },
                ]} />
            </div>
            <div className="flex gap-2">
              <button onClick={handleInvite} className="px-4 py-2 rounded-lg text-xs font-medium" style={{ background: 'var(--soul-primary)', color: '#fff' }}>
                {fa ? 'ارسال دعوتنامه' : 'Send Invite'}
              </button>
              <button onClick={() => setShowInvite(false)} className="px-4 py-2 rounded-lg text-xs font-medium" style={{ background: 'var(--soul-elevated)', color: 'var(--soul-text)' }}>
                {fa ? 'لغو' : 'Cancel'}
              </button>
            </div>
          </div>
        )}

        <div className="space-y-1">
          {filtered.map(u => (
            <div key={u.id} className="flex items-center gap-3 py-2.5 px-1 rounded-lg transition-all" style={{ borderBottom: '1px solid var(--soul-border)' }}>
              <div className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0"
                style={{ background: u.status === 'Disabled' ? 'var(--soul-text-muted)' : 'linear-gradient(135deg, var(--soul-primary), #7c3aed)' }}>
                {u.initials}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium truncate" style={{ color: u.status === 'Disabled' ? 'var(--soul-text-muted)' : 'var(--soul-text)' }}>{u.name}</span>
                  <Badge text={u.role} color={ROLE_COLORS[u.role] ?? 'muted'} />
                  {u.status !== 'Active' && <Badge text={u.status} color={u.status === 'Invited' ? 'amber' : 'red'} />}
                </div>
                <p className="text-xs truncate" style={{ color: 'var(--soul-text-muted)' }}>{u.email}{u.department ? ` · ${u.department}` : ''}</p>
              </div>
              <div className="text-end flex-shrink-0">
                <p className="text-xs" style={{ color: 'var(--soul-text-muted)' }}>{fa ? 'آخرین ورود' : 'Last login'}</p>
                <p className="text-xs" style={{ color: 'var(--soul-text)' }}>{u.lastLogin}</p>
              </div>
              {u.status !== 'Invited' && (
                <button
                  onClick={() => toggleStatus(u.id)}
                  className="text-xs px-2 py-1 rounded-lg ml-2 flex-shrink-0 transition-all"
                  style={{ background: 'var(--soul-elevated)', color: 'var(--soul-text-muted)' }}
                >
                  {u.status === 'Active' ? (fa ? 'غیرفعال' : 'Disable') : (fa ? 'فعال' : 'Enable')}
                </button>
              )}
            </div>
          ))}
        </div>
      </SectionCard>
    </div>
  );
}

// ─── Section: Notifications ───────────────────────────────────────────────

function NotificationsSection({ fa }: { fa: boolean }) {
  const [rules, setRules] = useState<NotifRule[]>(initialNotifs);

  function toggle(id: string, field: 'email' | 'inApp') {
    setRules(prev => prev.map(r => r.id === id ? { ...r, [field]: !r[field] } : r));
  }

  const categories = [...new Set(rules.map(r => r.category))];

  return (
    <div className="space-y-4 animate-fade-in">
      {categories.map(cat => (
        <SectionCard
          key={cat}
          title={`${cat} ${fa ? 'اعلان‌ها' : 'Notifications'}`}
          subtitle={fa ? 'تنظیم نحوه دریافت اعلان برای هر رویداد' : 'Configure how notifications are sent for each event'}
        >
          <div className="grid grid-cols-[1fr_80px_80px] gap-2 mb-2 px-1">
            <span className="text-xs font-medium" style={{ color: 'var(--soul-text-muted)' }}>{fa ? 'رویداد' : 'Event'}</span>
            <span className="text-xs font-medium text-center" style={{ color: 'var(--soul-text-muted)' }}>{fa ? 'ایمیل' : 'Email'}</span>
            <span className="text-xs font-medium text-center" style={{ color: 'var(--soul-text-muted)' }}>{fa ? 'داخل‌برنامه' : 'In-App'}</span>
          </div>
          {rules.filter(r => r.category === cat).map((rule, i, arr) => (
            <div key={rule.id} className="grid grid-cols-[1fr_80px_80px] gap-2 items-center py-3" style={{ borderTop: i > 0 ? '1px solid var(--soul-border)' : 'none' }}>
              <div>
                <p className="text-sm" style={{ color: 'var(--soul-text)' }}>{fa ? rule.eventFa : rule.event}</p>
                <div className="flex gap-1 mt-1">
                  {rule.roles.map(r => <Badge key={r} text={r} color="muted" />)}
                </div>
              </div>
              <div className="flex justify-center">
                <Toggle on={rule.email} onChange={() => toggle(rule.id, 'email')} />
              </div>
              <div className="flex justify-center">
                <Toggle on={rule.inApp} onChange={() => toggle(rule.id, 'inApp')} />
              </div>
            </div>
          ))}
        </SectionCard>
      ))}
    </div>
  );
}

// ─── Section: Connectors (Epic 02) ───────────────────────────────────────────

// ── Helpers ──────────────────────────────────────────────────────────────────

function SystemIcon({ letter, status }: { letter: string; status: ConnectorStatus }) {
  const color: Record<ConnectorStatus, { bg: string; text: string }> = {
    'Connected': { bg: 'var(--soul-primary-subtle)', text: 'var(--soul-primary)' },
    'Waiting for Approval': { bg: 'rgba(245,158,11,0.12)', text: '#d97706' },
    'Not Connected': { bg: 'var(--soul-elevated)', text: 'var(--soul-text-muted)' },
    'Disconnected': { bg: 'rgba(220,38,38,0.08)', text: '#dc2626' },
  };
  return (
    <div className="w-10 h-10 rounded-xl flex items-center justify-center font-bold text-xs flex-shrink-0"
      style={{ background: color[status].bg, color: color[status].text }}>
      {letter}
    </div>
  );
}

function StatusBadge({ status, fa }: { status: ConnectorStatus; fa: boolean }) {
  const cfg: Record<ConnectorStatus, { en: string; fa: string; color: 'green' | 'amber' | 'muted' | 'red' }> = {
    'Connected':            { en: 'Connected',            fa: 'متصل',               color: 'green' },
    'Waiting for Approval': { en: 'Waiting',              fa: 'در انتظار تأیید',     color: 'amber' },
    'Not Connected':        { en: 'Not Connected',        fa: 'متصل نشده',           color: 'muted' },
    'Disconnected':         { en: 'Disconnected',         fa: 'قطع شده',            color: 'red' },
  };
  const { en, fa: faLabel, color } = cfg[status];
  return <Badge text={fa ? faLabel : en} color={color} />;
}

function scopeLabel(scope: ConnectorScope | undefined, fa: boolean): string {
  if (!scope) return '—';
  if (scope.type === 'Entire Organization') return fa ? 'کل سازمان' : 'Entire Organization';
  const entity = fa ? scope.entityNameFa : scope.entityName;
  const typeLabel: Record<ScopeType, string> = {
    'Department': fa ? 'دپارتمان' : 'Department',
    'Team': fa ? 'تیم' : 'Team',
    'Position': fa ? 'جایگاه' : 'Position',
    'Entire Organization': '',
  };
  return `${typeLabel[scope.type]} → ${entity ?? '—'}`;
}

// ── Mock QR SVG ───────────────────────────────────────────────────────────────

function MockQR() {
  const pat = [
    [1,1,1,1,1,1,1,0,1,0,0,1,0,0,1,1,1,1,1,1,1],
    [1,0,0,0,0,0,1,0,0,1,0,1,0,0,1,0,0,0,0,0,1],
    [1,0,1,1,1,0,1,0,1,0,1,0,1,0,1,0,1,1,1,0,1],
    [1,0,1,1,1,0,1,0,0,0,1,1,0,0,1,0,1,1,1,0,1],
    [1,0,1,1,1,0,1,0,1,1,0,0,1,0,1,0,1,1,1,0,1],
    [1,0,0,0,0,0,1,0,0,1,1,0,0,0,1,0,0,0,0,0,1],
    [1,1,1,1,1,1,1,0,1,0,1,0,1,0,1,1,1,1,1,1,1],
    [0,0,0,0,0,0,0,0,1,1,0,1,1,0,0,0,0,0,0,0,0],
    [1,0,1,0,1,0,1,1,0,0,1,0,0,1,1,0,1,0,1,1,0],
    [0,1,0,1,0,1,0,0,1,0,1,1,0,0,0,1,0,1,0,0,1],
    [1,0,1,0,1,0,1,0,0,1,0,0,1,0,1,0,1,1,0,1,0],
    [0,1,0,1,0,0,0,1,0,0,1,0,0,1,0,0,0,1,0,1,0],
    [1,1,0,0,1,0,1,0,1,0,0,1,0,0,1,0,1,0,1,0,1],
    [0,0,0,0,0,0,0,0,1,1,0,0,1,0,0,1,0,1,0,0,1],
    [1,1,1,1,1,1,1,0,0,0,1,1,0,0,1,0,1,0,1,1,0],
    [1,0,0,0,0,0,1,0,1,0,0,0,1,0,0,1,0,0,0,1,0],
    [1,0,1,1,1,0,1,0,0,1,1,0,0,1,1,0,1,0,1,0,1],
    [1,0,1,1,1,0,1,0,1,0,1,1,0,0,0,1,0,1,0,0,1],
    [1,0,1,1,1,0,1,0,0,1,0,0,1,0,1,0,1,1,0,1,0],
    [1,0,0,0,0,0,1,0,1,0,0,1,0,0,0,0,0,1,0,0,1],
    [1,1,1,1,1,1,1,0,0,1,1,0,1,0,1,1,0,0,1,1,0],
  ];
  const cell = 9;
  const size = pat.length * cell;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <rect width={size} height={size} fill="white" rx="4" />
      {pat.map((row, r) => row.map((v, c) => v
        ? <rect key={`${r}-${c}`} x={c * cell} y={r * cell} width={cell} height={cell} fill="#111318" />
        : null
      ))}
    </svg>
  );
}

// ── Add Connector Modal ───────────────────────────────────────────────────────

type AddStep = 'system' | 'scope' | 'method' | 'connection' | 'success';

interface AddState {
  step: AddStep;
  system: AvailableSystem | null;
  connectorType: ConnectorType | null;
  scope: ConnectorScope;
  method: ConnectionMethod | null;
  numberId: string;
  numberIdSent: boolean;
  qrScanned: boolean;
}

const initAdd = (): AddState => ({
  step: 'system', system: null, connectorType: null,
  scope: { type: 'Entire Organization' },
  method: null, numberId: '', numberIdSent: false, qrScanned: false,
});

function StepIndicator({ steps, current, fa }: {
  steps: { id: string; label: string; labelFa: string }[];
  current: string;
  fa: boolean;
}) {
  const idx = steps.findIndex(s => s.id === current);
  return (
    <div className="flex items-center gap-0">
      {steps.map((s, i) => {
        const done = i < idx;
        const active = i === idx;
        return (
          <div key={s.id} className="flex items-center">
            <div className="flex flex-col items-center gap-1">
              <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-all"
                style={{
                  background: done ? '#16a34a' : active ? 'var(--soul-primary)' : 'var(--soul-elevated)',
                  color: done || active ? '#fff' : 'var(--soul-text-muted)',
                  border: active ? '2px solid color-mix(in srgb, var(--soul-primary) 30%, transparent)' : 'none',
                }}>
                {done ? '✓' : i + 1}
              </div>
              <span className="text-xs whitespace-nowrap" style={{ color: active ? 'var(--soul-primary)' : done ? '#16a34a' : 'var(--soul-text-muted)', fontSize: '10px' }}>
                {fa ? s.labelFa : s.label}
              </span>
            </div>
            {i < steps.length - 1 && (
              <div className="h-px w-8 mx-1 mb-5 flex-shrink-0" style={{ background: done ? '#16a34a' : 'var(--soul-border)' }} />
            )}
          </div>
        );
      })}
    </div>
  );
}

function AddConnectorModal({ fa, onClose, onCreated }: {
  fa: boolean;
  onClose: () => void;
  onCreated: (c: Connector) => void;
}) {
  const { departments } = useData();
  const [state, setState] = useState<AddState>(initAdd);

  function set<K extends keyof AddState>(k: K, v: AddState[K]) {
    setState(prev => ({ ...prev, [k]: v }));
  }

  const isOnboarding = state.connectorType === 'Onboarding';
  const steps = [
    { id: 'system', label: 'Select System', labelFa: 'انتخاب سیستم' },
    ...(isOnboarding ? [{ id: 'scope', label: 'Define Scope', labelFa: 'تعیین Scope' }] : []),
    { id: 'method', label: 'Connection Method', labelFa: 'روش اتصال' },
    { id: 'connection', label: 'Connect', labelFa: 'اتصال' },
  ];

  // Org entities for scope selector
  const allDepts = departments.map(d => ({ id: d.id, name: d.name, nameFa: d.nameFa, level: 'Department' as ScopeType }));
  const allTeams = departments.flatMap(d => d.teams.map(t => ({ id: t.id, name: t.name, nameFa: t.nameFa, level: 'Team' as ScopeType })));
  const allPositions = departments.flatMap(d => d.teams.flatMap(t => t.positions.map(p => ({ id: p.id, name: p.title, nameFa: p.titleFa, level: 'Position' as ScopeType }))));

  function entitiesForScope(type: ScopeType) {
    if (type === 'Department') return allDepts;
    if (type === 'Team') return allTeams;
    if (type === 'Position') return allPositions;
    return [];
  }

  function handleCreate() {
    if (!state.system || !state.connectorType || !state.method) return;
    const newC: Connector = {
      id: `con-${Date.now()}`,
      systemId: state.system.id,
      systemName: state.system.name,
      systemNameFa: state.system.nameFa,
      systemIcon: state.system.icon,
      connectorType: state.connectorType,
      scope: isOnboarding ? state.scope : undefined,
      status: 'Connected',
      connectionMethod: state.method,
      connectedAt: new Date().toISOString().split('T')[0],
      lastActivity: new Date().toISOString().split('T')[0],
      createdBy: 'Arash Karimi',
    };
    onCreated(newC);
    set('step', 'success');
  }

  // Simulate QR scan after 2.5s
  function startQRSession() {
    setTimeout(() => set('qrScanned', true), 2500);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(12px)' }}
      onClick={onClose}>
      <div className="w-full max-w-2xl rounded-2xl overflow-hidden animate-fade-in"
        style={{ background: 'var(--soul-card)', border: '1px solid var(--soul-border)', boxShadow: '0 32px 64px rgba(0,0,0,0.5)', maxHeight: '90vh', display: 'flex', flexDirection: 'column' }}
        onClick={e => e.stopPropagation()}>

        {/* Modal header */}
        <div className="px-6 py-4 flex items-center justify-between" style={{ borderBottom: '1px solid var(--soul-border)' }}>
          <div>
            <h2 className="text-base font-bold" style={{ color: 'var(--soul-text)' }}>{fa ? 'افزودن Connector' : 'Add Connector'}</h2>
            <p className="text-xs mt-0.5" style={{ color: 'var(--soul-text-muted)' }}>{fa ? 'اتصال سیستم خارجی به Soul' : 'Connect an external system to Soul'}</p>
          </div>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-lg" style={{ color: 'var(--soul-text-muted)', background: 'var(--soul-elevated)' }}>✕</button>
        </div>

        {/* Step indicator */}
        {state.step !== 'success' && (
          <div className="px-6 pt-5 pb-4 flex justify-center" style={{ borderBottom: '1px solid var(--soul-border)' }}>
            <StepIndicator steps={steps} current={state.step} fa={fa} />
          </div>
        )}

        {/* Step content */}
        <div className="flex-1 overflow-y-auto p-6">

          {/* ── Step 1: Select System ── */}
          {state.step === 'system' && (
            <div className="animate-fade-in">
              <p className="text-sm font-medium mb-4" style={{ color: 'var(--soul-text)' }}>
                {fa ? 'سیستم مقصد را انتخاب کنید' : 'Select the target system'}
              </p>
              {/* Category groups */}
              {(['Job Board', 'Communication', 'Project Management', 'CRM', 'Accounting'] as const).map(cat => {
                const systems = AVAILABLE_SYSTEMS.filter(s => s.category === cat);
                if (!systems.length) return null;
                return (
                  <div key={cat} className="mb-5">
                    <p className="text-xs font-semibold mb-2 uppercase tracking-wider" style={{ color: 'var(--soul-text-muted)', fontSize: '10px' }}>
                      {fa ? systems[0].categoryFa : cat}
                    </p>
                    <div className="grid grid-cols-3 gap-2">
                      {systems.map(sys => {
                        const isSelected = state.system?.id === sys.id;
                        return (
                          <button key={sys.id}
                            onClick={() => {
                              set('system', sys);
                              set('connectorType', sys.types.length === 1 ? sys.types[0] : null);
                            }}
                            className="flex items-center gap-3 p-3 rounded-xl text-start transition-all"
                            style={{
                              background: isSelected ? 'var(--soul-primary-subtle)' : 'var(--soul-elevated)',
                              border: `1px solid ${isSelected ? 'var(--soul-primary)' : 'var(--soul-border)'}`,
                            }}>
                            <div className="w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold flex-shrink-0"
                              style={{ background: isSelected ? 'var(--soul-primary)' : 'var(--soul-card)', color: isSelected ? '#fff' : 'var(--soul-text-muted)' }}>
                              {sys.icon}
                            </div>
                            <div className="min-w-0">
                              <p className="text-xs font-medium truncate" style={{ color: 'var(--soul-text)' }}>{fa ? sys.nameFa : sys.name}</p>
                              <p className="text-xs" style={{ color: 'var(--soul-text-muted)', fontSize: '9px' }}>
                                {sys.types.map(t => t).join(' / ')}
                              </p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}

              {/* Type selector (if system supports both types) */}
              {state.system && state.system.types.length > 1 && (
                <div className="mt-2 p-4 rounded-xl" style={{ background: 'var(--soul-elevated)', border: '1px solid var(--soul-border)' }}>
                  <p className="text-xs font-medium mb-3" style={{ color: 'var(--soul-text)' }}>{fa ? 'نوع Connector' : 'Connector Type'}</p>
                  <div className="flex gap-3">
                    {state.system.types.map(tp => (
                      <button key={tp} onClick={() => set('connectorType', tp)}
                        className="flex-1 py-2.5 px-4 rounded-lg text-sm font-medium transition-all"
                        style={{
                          background: state.connectorType === tp ? 'var(--soul-primary)' : 'var(--soul-card)',
                          color: state.connectorType === tp ? '#fff' : 'var(--soul-text-muted)',
                          border: `1px solid ${state.connectorType === tp ? 'var(--soul-primary)' : 'var(--soul-border)'}`,
                        }}>
                        {tp === 'Job Board' ? (fa ? 'تابلو آگهی' : 'Job Board') : (fa ? 'Onboarding' : 'Onboarding')}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ── Step 2: Define Scope (Onboarding only) ── */}
          {state.step === 'scope' && (
            <div className="animate-fade-in space-y-5">
              <p className="text-sm" style={{ color: 'var(--soul-text-muted)' }}>
                {fa
                  ? 'مشخص کنید این Connector برای چه محدوده‌ای از سازمان فعال باشد.'
                  : 'Define the organizational scope for this Onboarding Connector.'}
              </p>

              {/* Scope type selection */}
              <div>
                <p className="text-xs font-semibold mb-2" style={{ color: 'var(--soul-text)' }}>{fa ? 'نوع Scope' : 'Scope Type'}</p>
                <div className="grid grid-cols-2 gap-2">
                  {(['Entire Organization', 'Department', 'Team', 'Position'] as ScopeType[]).map(st => {
                    const labels: Record<ScopeType, [string, string]> = {
                      'Entire Organization': ['Entire Organization', 'کل سازمان'],
                      'Department': ['Department', 'دپارتمان'],
                      'Team': ['Team', 'تیم'],
                      'Position': ['Position', 'جایگاه'],
                    };
                    const isActive = state.scope.type === st;
                    return (
                      <button key={st}
                        onClick={() => setState(prev => ({ ...prev, scope: { type: st } }))}
                        className="py-2.5 px-4 rounded-xl text-sm font-medium transition-all text-start"
                        style={{
                          background: isActive ? 'var(--soul-primary-subtle)' : 'var(--soul-elevated)',
                          border: `1px solid ${isActive ? 'var(--soul-primary)' : 'var(--soul-border)'}`,
                          color: isActive ? 'var(--soul-primary)' : 'var(--soul-text-muted)',
                        }}>
                        {fa ? labels[st][1] : labels[st][0]}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Entity selector */}
              {state.scope.type !== 'Entire Organization' && (
                <div>
                  <p className="text-xs font-semibold mb-2" style={{ color: 'var(--soul-text)' }}>
                    {fa
                      ? { Department: 'انتخاب دپارتمان', Team: 'انتخاب تیم', Position: 'انتخاب جایگاه' }[state.scope.type]
                      : `Select ${state.scope.type}`}
                  </p>
                  <div className="space-y-1 max-h-40 overflow-y-auto pr-1">
                    {entitiesForScope(state.scope.type).length === 0 ? (
                      <p className="text-xs py-4 text-center" style={{ color: 'var(--soul-text-muted)' }}>
                        {fa ? 'موردی یافت نشد' : 'None found in organization'}
                      </p>
                    ) : entitiesForScope(state.scope.type).map(e => {
                      const isActive = state.scope.entityId === e.id;
                      return (
                        <button key={e.id}
                          onClick={() => setState(prev => ({ ...prev, scope: { ...prev.scope, entityId: e.id, entityName: e.name, entityNameFa: e.nameFa } }))}
                          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-start transition-all"
                          style={{
                            background: isActive ? 'var(--soul-primary-subtle)' : 'var(--soul-elevated)',
                            border: `1px solid ${isActive ? 'var(--soul-primary)' : 'transparent'}`,
                            color: isActive ? 'var(--soul-primary)' : 'var(--soul-text)',
                          }}>
                          {isActive && <span>✓</span>}
                          {fa ? e.nameFa : e.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Preview */}
              <div className="p-3 rounded-xl" style={{ background: 'var(--soul-elevated)', border: '1px solid var(--soul-border)' }}>
                <p className="text-xs" style={{ color: 'var(--soul-text-muted)' }}>{fa ? 'Scope انتخاب‌شده' : 'Selected scope'}</p>
                <p className="text-sm font-medium mt-1" style={{ color: 'var(--soul-text)' }}>{scopeLabel(state.scope, fa)}</p>
              </div>
            </div>
          )}

          {/* ── Step 3: Select Connection Method ── */}
          {state.step === 'method' && (
            <div className="animate-fade-in">
              <p className="text-sm mb-5" style={{ color: 'var(--soul-text-muted)' }}>
                {fa ? 'روش اتصال به سیستم مقصد را انتخاب کنید.' : 'Choose how to connect to the target system.'}
              </p>
              <div className="grid grid-cols-2 gap-4">
                {(['Number ID', 'QR Code'] as ConnectionMethod[]).map(m => {
                  const isActive = state.method === m;
                  const icon = m === 'Number ID'
                    ? <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="4" y="4" width="7" height="7" rx="1"/><rect x="13" y="4" width="7" height="7" rx="1"/><rect x="4" y="13" width="7" height="7" rx="1"/><path d="M14 14h2v2h-2zm3 0h2v2h-2zm-3 3h2v2h-2zm3 0h2v2h-2zm0 3h2"/></svg>
                    : <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h2v2h-2zm4 0h2v2h-2zm-4 4h2v2h-2zm4-4v2h2v-2"/></svg>;
                  return (
                    <button key={m} onClick={() => set('method', m)}
                      className="flex flex-col items-center gap-3 p-6 rounded-2xl transition-all"
                      style={{
                        background: isActive ? 'var(--soul-primary-subtle)' : 'var(--soul-elevated)',
                        border: `2px solid ${isActive ? 'var(--soul-primary)' : 'var(--soul-border)'}`,
                        color: isActive ? 'var(--soul-primary)' : 'var(--soul-text-muted)',
                      }}>
                      {icon}
                      <div className="text-center">
                        <p className="text-sm font-semibold" style={{ color: isActive ? 'var(--soul-primary)' : 'var(--soul-text)' }}>
                          {m === 'Number ID' ? (fa ? 'شناسه عددی' : 'Number ID') : (fa ? 'کد QR' : 'QR Code')}
                        </p>
                        <p className="text-xs mt-1" style={{ color: 'var(--soul-text-muted)', fontSize: '10px' }}>
                          {m === 'Number ID'
                            ? (fa ? 'وارد کردن شناسه و ارسال درخواست' : 'Enter ID and send request')
                            : (fa ? 'نمایش QR برای اسکن توسط سیستم مقصد' : 'Display QR for scanning by target')}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* ── Step 4: Connection ── */}
          {state.step === 'connection' && (
            <div className="animate-fade-in">
              {state.method === 'Number ID' && (
                <div className="space-y-4">
                  {!state.numberIdSent ? (
                    <>
                      <p className="text-sm" style={{ color: 'var(--soul-text-muted)' }}>
                        {fa
                          ? `شناسه عددی ${state.system?.nameFa ?? ''} را وارد کنید.`
                          : `Enter the Number ID for ${state.system?.name ?? ''}.`}
                      </p>
                      <div>
                        <label className="text-xs font-medium block mb-2" style={{ color: 'var(--soul-text-muted)' }}>{fa ? 'شناسه عددی' : 'Number ID'}</label>
                        <input
                          value={state.numberId}
                          onChange={e => set('numberId', e.target.value)}
                          placeholder={fa ? 'مثال: 48291037' : 'e.g. 48291037'}
                          className="w-full px-4 py-3 rounded-xl text-sm outline-none font-mono"
                          style={{ background: 'var(--soul-elevated)', border: '1px solid var(--soul-border)', color: 'var(--soul-text)' }}
                        />
                      </div>
                      <button
                        disabled={!state.numberId.trim()}
                        onClick={() => { set('numberIdSent', true); }}
                        className="w-full py-3 rounded-xl text-sm font-semibold transition-all"
                        style={{ background: state.numberId.trim() ? 'var(--soul-primary)' : 'var(--soul-elevated)', color: state.numberId.trim() ? '#fff' : 'var(--soul-text-muted)' }}>
                        {fa ? 'ارسال درخواست اتصال' : 'Send Connection Request'}
                      </button>
                    </>
                  ) : (
                    <div className="flex flex-col items-center py-6 gap-4">
                      <div className="w-16 h-16 rounded-full flex items-center justify-center animate-pulse"
                        style={{ background: 'rgba(245,158,11,0.12)', color: '#d97706' }}>
                        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>
                      </div>
                      <div className="text-center">
                        <p className="text-sm font-semibold" style={{ color: 'var(--soul-text)' }}>{fa ? 'در انتظار تأیید' : 'Waiting for Approval'}</p>
                        <p className="text-xs mt-1 max-w-xs" style={{ color: 'var(--soul-text-muted)' }}>
                          {fa
                            ? `درخواست به ${state.system?.nameFa ?? ''} ارسال شد. تأیید باید از داخل سیستم مقصد انجام شود.`
                            : `Request sent to ${state.system?.name ?? ''}. Approval must be done from within the target system.`}
                        </p>
                      </div>
                      <div className="p-3 rounded-xl w-full" style={{ background: 'var(--soul-elevated)', border: '1px solid var(--soul-border)' }}>
                        <p className="text-xs" style={{ color: 'var(--soul-text-muted)' }}>{fa ? 'شناسه ارسال‌شده' : 'Submitted ID'}</p>
                        <p className="text-sm font-mono font-medium mt-0.5" style={{ color: 'var(--soul-text)' }}>{state.numberId}</p>
                      </div>
                      <button onClick={handleCreate}
                        className="w-full py-3 rounded-xl text-sm font-semibold"
                        style={{ background: 'var(--soul-elevated)', border: '1px solid var(--soul-border)', color: 'var(--soul-text)' }}>
                        {fa ? 'ذخیره در وضعیت انتظار' : 'Save as Waiting for Approval'}
                      </button>
                    </div>
                  )}
                </div>
              )}

              {state.method === 'QR Code' && (
                <div className="flex flex-col items-center gap-5">
                  {!state.qrScanned ? (
                    <>
                      <p className="text-sm text-center" style={{ color: 'var(--soul-text-muted)' }}>
                        {fa
                          ? `QR زیر را توسط ${state.system?.nameFa ?? ''} اسکن کنید.`
                          : `Scan the QR below from ${state.system?.name ?? ''}.`}
                      </p>
                      <div className="p-4 rounded-2xl" style={{ background: 'white', border: '1px solid var(--soul-border)' }}>
                        <MockQR />
                      </div>
                      <div className="flex items-center gap-2 animate-pulse">
                        <span className="w-2 h-2 rounded-full" style={{ background: '#d97706' }} />
                        <span className="text-xs" style={{ color: '#d97706' }}>{fa ? 'منتظر اسکن…' : 'Waiting for scan…'}</span>
                      </div>
                      <button onClick={() => { startQRSession(); }}
                        className="text-xs px-4 py-2 rounded-lg"
                        style={{ background: 'var(--soul-elevated)', color: 'var(--soul-text-muted)', border: '1px solid var(--soul-border)' }}>
                        {fa ? 'شبیه‌سازی اسکن موفق' : 'Simulate successful scan'}
                      </button>
                    </>
                  ) : (
                    <div className="flex flex-col items-center py-4 gap-4 w-full">
                      <div className="w-16 h-16 rounded-full flex items-center justify-center" style={{ background: 'rgba(22,163,74,0.12)', color: '#16a34a' }}>
                        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20 6L9 17l-5-5"/></svg>
                      </div>
                      <p className="text-sm font-semibold" style={{ color: '#16a34a' }}>{fa ? 'اتصال تأیید شد' : 'Connection Confirmed'}</p>
                      <button onClick={handleCreate}
                        className="w-full py-3 rounded-xl text-sm font-semibold"
                        style={{ background: 'var(--soul-primary)', color: '#fff' }}>
                        {fa ? 'ذخیره Connector' : 'Save Connector'}
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* ── Success ── */}
          {state.step === 'success' && (
            <div className="flex flex-col items-center py-6 gap-5 animate-fade-in">
              <div className="w-20 h-20 rounded-full flex items-center justify-center" style={{ background: 'rgba(22,163,74,0.15)', color: '#16a34a' }}>
                <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20 6L9 17l-5-5"/></svg>
              </div>
              <div className="text-center">
                <p className="text-lg font-bold" style={{ color: 'var(--soul-text)' }}>{fa ? 'متصل شد!' : 'Connected Successfully!'}</p>
                <p className="text-sm mt-1" style={{ color: 'var(--soul-text-muted)' }}>
                  {fa ? `${state.system?.nameFa ?? ''} به Soul متصل شد.` : `${state.system?.name ?? ''} is now connected to Soul.`}
                </p>
              </div>
              {/* Summary */}
              <div className="w-full p-4 rounded-xl space-y-2" style={{ background: 'var(--soul-elevated)', border: '1px solid var(--soul-border)' }}>
                {[
                  [fa ? 'سیستم' : 'System', fa ? state.system?.nameFa : state.system?.name],
                  [fa ? 'نوع' : 'Type', state.connectorType === 'Onboarding' ? (fa ? 'Onboarding' : 'Onboarding') : (fa ? 'تابلو آگهی' : 'Job Board')],
                  ...(isOnboarding ? [[fa ? 'Scope' : 'Scope', scopeLabel(state.scope, fa)]] : []),
                  [fa ? 'روش اتصال' : 'Method', state.method === 'Number ID' ? (fa ? 'شناسه عددی' : 'Number ID') : (fa ? 'کد QR' : 'QR Code')],
                  [fa ? 'وضعیت' : 'Status', fa ? 'متصل' : 'Connected'],
                ].map(([k, v], i) => (
                  <div key={i} className="flex items-center justify-between">
                    <span className="text-xs" style={{ color: 'var(--soul-text-muted)' }}>{k}</span>
                    <span className="text-xs font-medium" style={{ color: 'var(--soul-text)' }}>{v}</span>
                  </div>
                ))}
              </div>
              <button onClick={onClose} className="w-full py-3 rounded-xl text-sm font-semibold" style={{ background: 'var(--soul-primary)', color: '#fff' }}>
                {fa ? 'بستن' : 'Done'}
              </button>
            </div>
          )}
        </div>

        {/* Footer navigation */}
        {state.step !== 'success' && (
          <div className="px-6 py-4 flex items-center justify-between" style={{ borderTop: '1px solid var(--soul-border)' }}>
            <button onClick={() => {
              const idx = steps.findIndex(s => s.id === state.step);
              if (idx === 0) { onClose(); return; }
              set('step', steps[idx - 1].id as AddStep);
            }} className="text-sm px-4 py-2 rounded-lg"
              style={{ background: 'var(--soul-elevated)', color: 'var(--soul-text)', border: '1px solid var(--soul-border)' }}>
              {fa ? 'قبلی' : 'Back'}
            </button>

            {state.step !== 'connection' && (
              <button
                disabled={
                  (state.step === 'system' && (!state.system || !state.connectorType)) ||
                  (state.step === 'scope' && state.scope.type !== 'Entire Organization' && !state.scope.entityId) ||
                  (state.step === 'method' && !state.method)
                }
                onClick={() => {
                  const idx = steps.findIndex(s => s.id === state.step);
                  set('step', steps[idx + 1].id as AddStep);
                }}
                className="text-sm px-5 py-2 rounded-lg font-medium transition-all"
                style={{ background: 'var(--soul-primary)', color: '#fff', opacity: (
                  (state.step === 'system' && (!state.system || !state.connectorType)) ||
                  (state.step === 'scope' && state.scope.type !== 'Entire Organization' && !state.scope.entityId) ||
                  (state.step === 'method' && !state.method)
                ) ? 0.4 : 1 }}>
                {fa ? 'بعدی' : 'Next'}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// ── Connector Detail Overlay ───────────────────────────────────────────────────

function ConnectorDetail({ connector, fa, onClose, onDisconnect, onReconnect }: {
  connector: Connector;
  fa: boolean;
  onClose: () => void;
  onDisconnect: (id: string) => void;
  onReconnect: (id: string) => void;
}) {
  const [tab, setTab] = useState<'overview' | 'connection'>('overview');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(12px)' }}
      onClick={onClose}>
      <div className="w-full max-w-xl rounded-2xl overflow-hidden animate-fade-in"
        style={{ background: 'var(--soul-card)', border: '1px solid var(--soul-border)', boxShadow: '0 32px 64px rgba(0,0,0,0.5)', maxHeight: '85vh', display: 'flex', flexDirection: 'column' }}
        onClick={e => e.stopPropagation()}>

        {/* Header */}
        <div className="px-6 py-5" style={{ borderBottom: '1px solid var(--soul-border)' }}>
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-4">
              <SystemIcon letter={connector.systemIcon} status={connector.status} />
              <div>
                <h2 className="text-base font-bold" style={{ color: 'var(--soul-text)' }}>
                  {fa ? connector.systemNameFa : connector.systemName}
                </h2>
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-xs px-2 py-0.5 rounded-full font-medium"
                    style={{ background: 'var(--soul-elevated)', color: 'var(--soul-text-muted)' }}>
                    {connector.connectorType === 'Job Board' ? (fa ? 'تابلو آگهی' : 'Job Board') : 'Onboarding'}
                  </span>
                  <StatusBadge status={connector.status} fa={fa} />
                </div>
              </div>
            </div>
            <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-lg flex-shrink-0"
              style={{ color: 'var(--soul-text-muted)', background: 'var(--soul-elevated)' }}>✕</button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex" style={{ borderBottom: '1px solid var(--soul-border)' }}>
          {([['overview', 'Overview', 'اطلاعات'], ['connection', 'Connection', 'اتصال']] as const).map(([id, en, faL]) => (
            <button key={id} onClick={() => setTab(id)}
              className="flex-1 py-2.5 text-xs font-medium transition-colors"
              style={{
                color: tab === id ? 'var(--soul-primary)' : 'var(--soul-text-muted)',
                borderBottom: `2px solid ${tab === id ? 'var(--soul-primary)' : 'transparent'}`,
              }}>
              {fa ? faL : en}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {tab === 'overview' && (
            <div className="space-y-3">
              {[
                [fa ? 'سیستم' : 'System', fa ? connector.systemNameFa : connector.systemName],
                [fa ? 'نوع Connector' : 'Type', connector.connectorType === 'Job Board' ? (fa ? 'تابلو آگهی' : 'Job Board') : 'Onboarding'],
                [fa ? 'وضعیت' : 'Status', <StatusBadge key="s" status={connector.status} fa={fa} />],
                ...(connector.connectorType === 'Onboarding' ? [[fa ? 'Scope' : 'Scope', scopeLabel(connector.scope, fa)]] : []),
                [fa ? 'ساخته شده توسط' : 'Created By', connector.createdBy],
                [fa ? 'تاریخ اتصال' : 'Connected At', connector.connectedAt ?? '—'],
              ].map(([k, v], i) => (
                <div key={i} className="flex items-center justify-between py-2.5" style={{ borderBottom: '1px solid var(--soul-border)' }}>
                  <span className="text-xs" style={{ color: 'var(--soul-text-muted)' }}>{k}</span>
                  <span className="text-xs font-medium" style={{ color: 'var(--soul-text)' }}>{v}</span>
                </div>
              ))}
            </div>
          )}

          {tab === 'connection' && (
            <div className="space-y-3">
              {[
                [fa ? 'وضعیت اتصال' : 'Status', <StatusBadge key="s" status={connector.status} fa={fa} />],
                [fa ? 'روش اتصال' : 'Method', connector.connectionMethod === 'Number ID' ? (fa ? 'شناسه عددی' : 'Number ID') : (connector.connectionMethod === 'QR Code' ? (fa ? 'کد QR' : 'QR Code') : '—')],
                [fa ? 'آخرین فعالیت' : 'Last Activity', connector.lastActivity ?? '—'],
                [fa ? 'تاریخ اتصال' : 'Connected At', connector.connectedAt ?? '—'],
              ].map(([k, v], i) => (
                <div key={i} className="flex items-center justify-between py-2.5" style={{ borderBottom: '1px solid var(--soul-border)' }}>
                  <span className="text-xs" style={{ color: 'var(--soul-text-muted)' }}>{k}</span>
                  <span className="text-xs font-medium" style={{ color: 'var(--soul-text)' }}>{v}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="px-6 py-4 flex flex-wrap gap-2" style={{ borderTop: '1px solid var(--soul-border)' }}>
          {connector.status === 'Connected' && (
            <button onClick={() => { onDisconnect(connector.id); onClose(); }}
              className="text-xs px-3 py-1.5 rounded-lg font-medium"
              style={{ background: '#dc262612', color: '#dc2626', border: '1px solid #dc262630' }}>
              {fa ? 'قطع اتصال' : 'Disconnect'}
            </button>
          )}
          {(connector.status === 'Disconnected' || connector.status === 'Not Connected') && (
            <button onClick={() => { onReconnect(connector.id); onClose(); }}
              className="text-xs px-3 py-1.5 rounded-lg font-medium"
              style={{ background: 'var(--soul-primary)', color: '#fff' }}>
              {fa ? 'اتصال مجدد' : 'Reconnect'}
            </button>
          )}
          <button className="text-xs px-3 py-1.5 rounded-lg font-medium"
            style={{ background: 'var(--soul-elevated)', color: 'var(--soul-text)', border: '1px solid var(--soul-border)' }}>
            {fa ? 'مشاهده فعالیت' : 'View Activity'}
          </button>
          {connector.connectorType === 'Onboarding' && (
            <button className="text-xs px-3 py-1.5 rounded-lg font-medium"
              style={{ background: 'var(--soul-elevated)', color: 'var(--soul-text)', border: '1px solid var(--soul-border)' }}>
              {fa ? 'ویرایش Scope' : 'Edit Scope'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Connector Card ────────────────────────────────────────────────────────────

function ConnectorCard({ connector, fa, onClick }: { connector: Connector; fa: boolean; onClick: () => void }) {
  return (
    <button onClick={onClick}
      className="w-full text-start p-4 rounded-xl transition-all soul-glass-hover group"
      style={{ background: 'var(--soul-card)', border: '1px solid var(--soul-border)' }}>
      <div className="flex items-start gap-3">
        <SystemIcon letter={connector.systemIcon} status={connector.status} />
        <div className="flex-1 min-w-0">
          {/* Title row */}
          <div className="flex items-center gap-2 flex-wrap mb-1">
            <span className="text-sm font-semibold" style={{ color: 'var(--soul-text)' }}>
              {fa ? connector.systemNameFa : connector.systemName}
            </span>
            <span className="text-xs px-1.5 py-0.5 rounded font-medium"
              style={{ background: 'var(--soul-elevated)', color: 'var(--soul-text-muted)', fontSize: '10px' }}>
              {connector.connectorType === 'Job Board' ? (fa ? 'تابلو آگهی' : 'Job Board') : 'Onboarding'}
            </span>
            <StatusBadge status={connector.status} fa={fa} />
          </div>

          {/* Scope (Onboarding only) */}
          {connector.connectorType === 'Onboarding' && connector.scope && (
            <p className="text-xs mb-1" style={{ color: 'var(--soul-text-muted)' }}>
              <span className="font-medium">{fa ? 'Scope: ' : 'Scope: '}</span>
              {scopeLabel(connector.scope, fa)}
            </p>
          )}

          {/* Meta row */}
          <div className="flex items-center gap-3 mt-1">
            {connector.connectionMethod && (
              <span className="text-xs" style={{ color: 'var(--soul-text-muted)', fontSize: '10px' }}>
                {connector.connectionMethod === 'Number ID' ? (fa ? 'شناسه عددی' : 'Number ID') : (fa ? 'کد QR' : 'QR Code')}
              </span>
            )}
            {connector.lastActivity && (
              <span className="text-xs" style={{ color: 'var(--soul-text-muted)', fontSize: '10px' }}>
                {fa ? 'آخرین فعالیت: ' : 'Last activity: '}{connector.lastActivity}
              </span>
            )}
          </div>
        </div>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
          className="flex-shrink-0 mt-1 opacity-30 group-hover:opacity-60 transition-opacity"
          style={{ color: 'var(--soul-text-muted)' }}>
          <path d="M9 18l6-6-6-6"/>
        </svg>
      </div>
    </button>
  );
}

// ── Main ConnectorsSection ────────────────────────────────────────────────────

function ConnectorsSection({ fa }: { fa: boolean }) {
  const [connectors, setConnectors] = useState<Connector[]>(initialConnectors);
  const [showAdd, setShowAdd] = useState(false);
  const [detailId, setDetailId] = useState<string | null>(null);

  const connectedCount = connectors.filter(c => c.status === 'Connected').length;
  const waitingCount = connectors.filter(c => c.status === 'Waiting for Approval').length;
  const detailConnector = connectors.find(c => c.id === detailId) ?? null;

  function handleCreated(c: Connector) {
    setConnectors(prev => [...prev, c]);
  }

  function handleDisconnect(id: string) {
    setConnectors(prev => prev.map(c => c.id === id ? { ...c, status: 'Disconnected' } : c));
  }

  function handleReconnect(id: string) {
    setConnectors(prev => prev.map(c => c.id === id ? { ...c, status: 'Waiting for Approval', lastActivity: new Date().toISOString().split('T')[0] } : c));
  }

  const grouped: Record<ConnectorStatus, Connector[]> = {
    'Connected': connectors.filter(c => c.status === 'Connected'),
    'Waiting for Approval': connectors.filter(c => c.status === 'Waiting for Approval'),
    'Not Connected': connectors.filter(c => c.status === 'Not Connected'),
    'Disconnected': connectors.filter(c => c.status === 'Disconnected'),
  };

  return (
    <div className="space-y-4 animate-fade-in">
      {/* Stats + Add button */}
      <div className="flex items-center gap-3">
        <div className="flex gap-3 flex-1">
          {[
            { label: fa ? 'متصل' : 'Connected', val: connectedCount, color: '#16a34a' },
            { label: fa ? 'در انتظار' : 'Waiting', val: waitingCount, color: '#d97706' },
            { label: fa ? 'کل' : 'Total', val: connectors.length, color: 'var(--soul-text-muted)' },
          ].map(s => (
            <div key={s.label} className="soul-glass rounded-xl p-4 flex-1">
              <p className="text-2xl font-bold" style={{ color: s.color }}>{s.val}</p>
              <p className="text-xs mt-1" style={{ color: 'var(--soul-text-muted)' }}>{s.label}</p>
            </div>
          ))}
        </div>
        <button onClick={() => setShowAdd(true)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all"
          style={{ background: 'var(--soul-primary)', color: '#fff' }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          {fa ? 'افزودن Connector' : 'Add Connector'}
        </button>
      </div>

      {/* Grouped connector lists */}
      {(['Connected', 'Waiting for Approval', 'Not Connected', 'Disconnected'] as ConnectorStatus[]).map(status => {
        const group = grouped[status];
        if (!group.length) return null;
        const groupLabels: Record<ConnectorStatus, [string, string]> = {
          'Connected':            ['Connected', 'متصل'],
          'Waiting for Approval': ['Waiting for Approval', 'در انتظار تأیید'],
          'Not Connected':        ['Not Connected', 'متصل نشده'],
          'Disconnected':         ['Disconnected', 'قطع شده'],
        };
        return (
          <SectionCard key={status} title={fa ? groupLabels[status][1] : groupLabels[status][0]}>
            <div className="space-y-2">
              {group.map(c => (
                <ConnectorCard key={c.id} connector={c} fa={fa} onClick={() => setDetailId(c.id)} />
              ))}
            </div>
          </SectionCard>
        );
      })}

      {connectors.length === 0 && (
        <div className="soul-glass rounded-xl p-10 flex flex-col items-center gap-3">
          <div className="w-12 h-12 rounded-xl flex items-center justify-center" style={{ background: 'var(--soul-elevated)' }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" style={{ color: 'var(--soul-text-muted)' }}>
              <path d="M10 13a5 5 0 007.54.54l3-3a5 5 0 00-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 00-7.54-.54l-3 3a5 5 0 007.07 7.07l1.71-1.71"/>
            </svg>
          </div>
          <p className="text-sm font-medium" style={{ color: 'var(--soul-text)' }}>{fa ? 'هنوز Connector‌ای تعریف نشده' : 'No connectors yet'}</p>
          <p className="text-xs" style={{ color: 'var(--soul-text-muted)' }}>{fa ? 'اولین اتصال را ایجاد کنید' : 'Create your first connection'}</p>
          <button onClick={() => setShowAdd(true)} className="text-sm px-4 py-2 rounded-lg font-medium mt-1" style={{ background: 'var(--soul-primary)', color: '#fff' }}>
            {fa ? 'افزودن Connector' : 'Add Connector'}
          </button>
        </div>
      )}

      {/* Add Connector Modal */}
      {showAdd && (
        <AddConnectorModal
          fa={fa}
          onClose={() => setShowAdd(false)}
          onCreated={c => { handleCreated(c); setShowAdd(false); }}
        />
      )}

      {/* Detail overlay */}
      {detailConnector && (
        <ConnectorDetail
          connector={detailConnector}
          fa={fa}
          onClose={() => setDetailId(null)}
          onDisconnect={handleDisconnect}
          onReconnect={handleReconnect}
        />
      )}
    </div>
  );
}

// ─── Section: Security ────────────────────────────────────────────────────

function SecuritySection({ fa }: { fa: boolean }) {
  const [sessionTimeout, setSessionTimeout] = useState('60');
  const [require2FA, setRequire2FA] = useState(false);
  const [forcePasswordReset, setForcePasswordReset] = useState(false);
  const [minPasswordLength, setMinPasswordLength] = useState('10');
  const [ipWhitelist, setIpWhitelist] = useState('');

  return (
    <div className="space-y-4 animate-fade-in">
      <SectionCard title={fa ? 'خط‌مشی رمز عبور' : 'Password Policy'} subtitle={fa ? 'الزامات امنیتی برای رمز عبور کاربران' : 'Security requirements for user passwords'}>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm" style={{ color: 'var(--soul-text)' }}>{fa ? 'حداقل طول رمز عبور' : 'Minimum password length'}</p>
              <p className="text-xs" style={{ color: 'var(--soul-text-muted)' }}>{fa ? 'حداقل تعداد کاراکتر' : 'Minimum number of characters'}</p>
            </div>
            <input
              value={minPasswordLength}
              onChange={e => setMinPasswordLength(e.target.value)}
              type="number"
              min={6}
              max={32}
              className="w-16 px-2 py-1.5 rounded-lg text-sm text-center border-0 outline-none"
              style={{ background: 'var(--soul-bg)', color: 'var(--soul-text)' }}
            />
          </div>
          <div className="flex items-center justify-between" style={{ borderTop: '1px solid var(--soul-border)', paddingTop: '1rem' }}>
            <div>
              <p className="text-sm" style={{ color: 'var(--soul-text)' }}>{fa ? 'الزام احراز هویت دو مرحله‌ای' : 'Require two-factor authentication'}</p>
              <p className="text-xs" style={{ color: 'var(--soul-text-muted)' }}>{fa ? 'برای تمام نقش‌های CEO و HR' : 'Enforced for CEO and HR roles'}</p>
            </div>
            <Toggle on={require2FA} onChange={setRequire2FA} />
          </div>
          <div className="flex items-center justify-between" style={{ borderTop: '1px solid var(--soul-border)', paddingTop: '1rem' }}>
            <div>
              <p className="text-sm" style={{ color: 'var(--soul-text)' }}>{fa ? 'بازنشانی اجباری رمز عبور' : 'Force password reset on next login'}</p>
              <p className="text-xs" style={{ color: 'var(--soul-text-muted)' }}>{fa ? 'تمام کاربران فعال' : 'All active users'}</p>
            </div>
            <Toggle on={forcePasswordReset} onChange={setForcePasswordReset} />
          </div>
        </div>
      </SectionCard>

      <SectionCard title={fa ? 'تنظیمات نشست' : 'Session Settings'}>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm" style={{ color: 'var(--soul-text)' }}>{fa ? 'انقضای نشست (دقیقه)' : 'Session timeout (minutes)'}</p>
            <p className="text-xs" style={{ color: 'var(--soul-text-muted)' }}>{fa ? 'بعد از بی‌فعالیت' : 'After inactivity'}</p>
          </div>
          <input
            value={sessionTimeout}
            onChange={e => setSessionTimeout(e.target.value)}
            type="number"
            min={15}
            max={480}
            className="w-20 px-2 py-1.5 rounded-lg text-sm text-center border-0 outline-none"
            style={{ background: 'var(--soul-bg)', color: 'var(--soul-text)' }}
          />
        </div>
        <div className="flex items-start gap-3 mt-4 pt-4" style={{ borderTop: '1px solid var(--soul-border)' }}>
          <div className="flex-1">
            <p className="text-sm" style={{ color: 'var(--soul-text)' }}>{fa ? 'محدوده IP مجاز' : 'IP whitelist (optional)'}</p>
            <p className="text-xs mb-2" style={{ color: 'var(--soul-text-muted)' }}>{fa ? 'یک آدرس در هر خط' : 'One address per line'}</p>
            <textarea
              value={ipWhitelist}
              onChange={e => setIpWhitelist(e.target.value)}
              rows={3}
              className="w-full px-3 py-2 rounded-lg text-sm border-0 outline-none resize-none"
              style={{ background: 'var(--soul-bg)', color: 'var(--soul-text)' }}
              placeholder="185.12.x.x&#10;10.0.0.x"
            />
          </div>
        </div>
      </SectionCard>

      <SectionCard title={fa ? 'گزارش حسابرسی' : 'Audit Log'} subtitle={fa ? 'تمام رویدادهای مهم سیستم' : 'All significant system events'}>
        <div className="space-y-0">
          {initialAudit.map((entry, i) => (
            <div key={entry.id} className="flex items-start gap-3 py-3" style={{ borderBottom: i < initialAudit.length - 1 ? '1px solid var(--soul-border)' : 'none' }}>
              <div className="w-1.5 h-1.5 rounded-full mt-1.5 flex-shrink-0" style={{ background: 'var(--soul-primary)' }} />
              <div className="flex-1 min-w-0">
                <p className="text-xs font-medium" style={{ color: 'var(--soul-text)' }}>{fa ? entry.actionFa : entry.action}</p>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="text-xs" style={{ color: 'var(--soul-text-muted)' }}>{entry.actor}</span>
                  <span className="text-xs" style={{ color: 'var(--soul-border)' }}>·</span>
                  <span className="text-xs" style={{ color: 'var(--soul-text-muted)' }}>{entry.target}</span>
                  <span className="text-xs" style={{ color: 'var(--soul-border)' }}>·</span>
                  <span className="text-xs" style={{ color: 'var(--soul-text-muted)' }}>{entry.ip}</span>
                </div>
              </div>
              <span className="text-xs flex-shrink-0" style={{ color: 'var(--soul-text-muted)' }}>{entry.date}</span>
            </div>
          ))}
        </div>
      </SectionCard>
    </div>
  );
}

// ─── Section: System ──────────────────────────────────────────────────────

function SystemSection({ fa }: { fa: boolean }) {
  const { language, setLanguage } = useApp();
  const [aiEnabled, setAiEnabled] = useState(true);
  const [aiModel, setAiModel] = useState('claude-sonnet-5');
  const [autoArchive, setAutoArchive] = useState(true);
  const [archiveDays, setArchiveDays] = useState('90');
  const [exportStatus, setExportStatus] = useState<'idle' | 'loading' | 'done'>('idle');

  function handleExport(type: string) {
    setExportStatus('loading');
    setTimeout(() => setExportStatus('done'), 1200);
    setTimeout(() => setExportStatus('idle'), 3000);
  }

  return (
    <div className="space-y-4 animate-fade-in">
      <SectionCard title={fa ? 'زبان و منطقه' : 'Language & Region'} subtitle={fa ? 'زبان نمایش رابط کاربری را انتخاب کنید' : 'Select the display language for the interface'}>
        <div className="flex flex-col gap-2">
          {(['en', 'fa'] as const).map(lang => (
            <button
              key={lang}
              type="button"
              onClick={() => setLanguage(lang)}
              style={{
                display: 'flex', alignItems: 'center', gap: 10,
                padding: '10px 14px', borderRadius: 10, cursor: 'pointer',
                background: language === lang ? 'color-mix(in srgb, var(--soul-primary) 10%, transparent)' : 'var(--soul-elevated)',
                border: `1px solid ${language === lang ? 'var(--soul-primary)' : 'var(--soul-border)'}`,
                color: language === lang ? 'var(--soul-primary)' : 'var(--soul-text)',
                fontWeight: language === lang ? 500 : 400,
                fontSize: 13,
                transition: 'all 0.15s',
              }}
            >
              <span style={{
                width: 16, height: 16, borderRadius: '50%',
                border: `2px solid ${language === lang ? 'var(--soul-primary)' : 'var(--soul-border)'}`,
                display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
              }}>
                {language === lang && (
                  <span style={{ width: 7, height: 7, borderRadius: '50%', background: 'var(--soul-primary)', display: 'block' }} />
                )}
              </span>
              <span>{lang === 'en' ? 'English' : 'فارسی'}</span>
            </button>
          ))}
        </div>
      </SectionCard>

      <SectionCard title={fa ? 'تنظیمات هوش مصنوعی' : 'AI Configuration'} subtitle={fa ? 'مدل و رفتار سیستم هوش مصنوعی' : 'Control how the AI assistant behaves across workspaces'}>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm" style={{ color: 'var(--soul-text)' }}>{fa ? 'هوش مصنوعی فعال' : 'AI features enabled'}</p>
              <p className="text-xs" style={{ color: 'var(--soul-text-muted)' }}>{fa ? 'امتیازدهی رزومه، پیشنهادات و تحلیل‌ها' : 'Resume scoring, recommendations, and analytics'}</p>
            </div>
            <Toggle on={aiEnabled} onChange={setAiEnabled} />
          </div>
          {aiEnabled && (
            <div className="flex items-center justify-between pt-4" style={{ borderTop: '1px solid var(--soul-border)' }}>
              <div>
                <p className="text-sm" style={{ color: 'var(--soul-text)' }}>{fa ? 'مدل هوش مصنوعی' : 'AI Model'}</p>
                <p className="text-xs" style={{ color: 'var(--soul-text-muted)' }}>{fa ? 'مدل مورد استفاده برای تحلیل' : 'Model used for analysis tasks'}</p>
              </div>
              <div style={{ width: 200 }}>
                <SoulSelect
                  value={aiModel}
                  onChange={setAiModel}
                  options={[
                    { value: 'claude-sonnet-5', label: 'Claude Sonnet 5' },
                    { value: 'claude-haiku-4-5', label: 'Claude Haiku 4.5' },
                    { value: 'claude-opus-5', label: 'Claude Opus 5' },
                  ]}
                  small
                />
              </div>
            </div>
          )}
        </div>
      </SectionCard>

      <SectionCard title={fa ? 'آرشیو و نگهداری داده' : 'Data Archiving'} subtitle={fa ? 'مدیریت چرخه عمر داده‌ها' : 'Manage data retention and archiving policies'}>
        <div className="flex items-center justify-between mb-4">
          <div>
            <p className="text-sm" style={{ color: 'var(--soul-text)' }}>{fa ? 'آرشیو خودکار درخواست‌های بسته‌شده' : 'Auto-archive closed requests'}</p>
            <p className="text-xs" style={{ color: 'var(--soul-text-muted)' }}>{fa ? 'درخواست‌های لغو‌شده و تکمیل‌شده را پنهان می‌کند' : 'Hides cancelled and completed requests from default views'}</p>
          </div>
          <Toggle on={autoArchive} onChange={setAutoArchive} />
        </div>
        {autoArchive && (
          <div className="flex items-center justify-between pt-4" style={{ borderTop: '1px solid var(--soul-border)' }}>
            <div>
              <p className="text-sm" style={{ color: 'var(--soul-text)' }}>{fa ? 'پس از (روز)' : 'Archive after (days)'}</p>
              <p className="text-xs" style={{ color: 'var(--soul-text-muted)' }}>{fa ? 'پس از چه مدت آرشیو شود' : 'Days before archiving resolved items'}</p>
            </div>
            <input
              value={archiveDays}
              onChange={e => setArchiveDays(e.target.value)}
              type="number"
              min={7}
              max={365}
              className="w-20 px-2 py-1.5 rounded-lg text-sm text-center border-0 outline-none"
              style={{ background: 'var(--soul-bg)', color: 'var(--soul-text)' }}
            />
          </div>
        )}
      </SectionCard>

      <SectionCard title={fa ? 'خروجی داده' : 'Data Export'} subtitle={fa ? 'دانلود داده‌های سیستم در فرمت CSV' : 'Download system data as CSV for external use'}>
        <div className="grid grid-cols-2 gap-3">
          {[
            { label: fa ? 'کارمندان' : 'Employees', sub: fa ? 'تمام پرسنل' : 'All personnel records' },
            { label: fa ? 'درخواست‌های جذب' : 'Hiring Requests', sub: fa ? 'تاریخچه کامل' : 'Full history' },
            { label: fa ? 'گزارش حقوق' : 'Payroll Report', sub: fa ? 'دوره‌های ثبت‌شده' : 'All recorded periods' },
            { label: fa ? 'گزارش حسابرسی' : 'Audit Log', sub: fa ? 'تمام رویدادها' : 'All events' },
          ].map((item, i) => (
            <button
              key={i}
              onClick={() => handleExport(item.label)}
              className="rounded-xl p-4 text-left transition-all"
              style={{ background: 'var(--soul-bg)', border: '1px solid var(--soul-border)' }}
            >
              <div className="flex items-center gap-2 mb-1">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ color: 'var(--soul-primary)' }}>
                  <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4" /><polyline points="7 10 12 15 17 10" /><line x1="12" y1="15" x2="12" y2="3" />
                </svg>
                <span className="text-sm font-medium" style={{ color: 'var(--soul-text)' }}>{item.label}</span>
              </div>
              <p className="text-xs" style={{ color: 'var(--soul-text-muted)' }}>{item.sub}</p>
            </button>
          ))}
        </div>
        {exportStatus !== 'idle' && (
          <div className="mt-3 px-3 py-2 rounded-lg text-xs animate-fade-in" style={{ background: exportStatus === 'done' ? '#16a34a22' : 'var(--soul-elevated)', color: exportStatus === 'done' ? '#16a34a' : 'var(--soul-text-muted)' }}>
            {exportStatus === 'loading' ? (fa ? 'در حال آماده‌سازی فایل...' : 'Preparing export…') : (fa ? 'فایل آماده دانلود است' : 'Export ready — file downloaded')}
          </div>
        )}
      </SectionCard>

      <SectionCard title={fa ? 'درباره سیستم' : 'About SOUL'}>
        <div className="grid grid-cols-2 gap-4 text-sm">
          {[
            { label: fa ? 'نسخه' : 'Version', value: 'SOUL v2.1.0' },
            { label: fa ? 'محیط' : 'Environment', value: 'Production' },
            { label: fa ? 'پایگاه داده' : 'Database', value: 'Supabase (PostgreSQL)' },
            { label: fa ? 'آخرین به‌روزرسانی' : 'Last Updated', value: 'Sep 10, 2026' },
          ].map(({ label, value }) => (
            <div key={label}>
              <p className="text-xs" style={{ color: 'var(--soul-text-muted)' }}>{label}</p>
              <p className="font-medium mt-0.5" style={{ color: 'var(--soul-text)' }}>{value}</p>
            </div>
          ))}
        </div>
      </SectionCard>
    </div>
  );
}

// ─── Main Settings Workspace ──────────────────────────────────────────────

const SECTIONS: { id: Section; label: string; labelFa: string; icon: ReactNode; adminOnly?: boolean }[] = [
  {
    id: 'company',
    label: 'Company',
    labelFa: 'شرکت',
    icon: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z" /><polyline points="9 22 9 12 15 12 15 22" /></svg>,
  },
  {
    id: 'users',
    label: 'Users & Roles',
    labelFa: 'کاربران و نقش‌ها',
    icon: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75" /></svg>,
  },
  {
    id: 'notifications',
    label: 'Notifications',
    labelFa: 'اعلان‌ها',
    icon: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M13.73 21a2 2 0 01-3.46 0" /></svg>,
  },
  {
    id: 'connectors',
    label: 'Connectors',
    labelFa: 'کانکتورها',
    icon: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M10 13a5 5 0 007.54.54l3-3a5 5 0 00-7.07-7.07l-1.72 1.71" /><path d="M14 11a5 5 0 00-7.54-.54l-3 3a5 5 0 007.07 7.07l1.71-1.71" /></svg>,
  },
  {
    id: 'security',
    label: 'Security',
    labelFa: 'امنیت',
    icon: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /></svg>,
    adminOnly: true,
  },
  {
    id: 'system',
    label: 'System',
    labelFa: 'سیستم',
    icon: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z" /></svg>,
    adminOnly: true,
  },
];

export default function SettingsWorkspace() {
  const { currentUser, language } = useApp();
  const fa = language === 'fa';
  const [activeSection, setActiveSection] = useState<Section>('company');

  const isCEOorHR = currentUser.role === 'CEO' || currentUser.role === 'HR';

  if (!isCEOorHR) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center gap-4" style={{ background: 'var(--soul-bg)' }}>
        <div className="w-14 h-14 rounded-2xl flex items-center justify-center" style={{ background: 'var(--soul-elevated)' }}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" style={{ color: 'var(--soul-text-muted)' }}>
            <rect x="3" y="11" width="18" height="11" rx="2" ry="2" /><path d="M7 11V7a5 5 0 0110 0v4" />
          </svg>
        </div>
        <div className="text-center">
          <p className="font-semibold" style={{ color: 'var(--soul-text)' }}>{fa ? 'دسترسی محدود' : 'Access Restricted'}</p>
          <p className="text-sm mt-1" style={{ color: 'var(--soul-text-muted)' }}>
            {fa ? 'تنظیمات فقط برای CEO و HR در دسترس است' : 'Settings is only available to CEO and HR roles'}
          </p>
        </div>
      </div>
    );
  }

  const visibleSections = SECTIONS.filter(s => {
    if (s.adminOnly && currentUser.role !== 'CEO') return false;
    return true;
  });

  return (
    <div className="flex-1 flex min-h-0" style={{ background: 'var(--soul-bg)' }}>
      {/* Settings sidebar */}
      <aside className="w-52 flex-shrink-0 flex flex-col py-4 px-2 overflow-y-auto" style={{ background: 'var(--soul-sidebar)', borderInlineEnd: '1px solid var(--soul-border)' }}>
        <p className="px-3 py-2 text-xs font-medium uppercase tracking-wider" style={{ color: 'var(--soul-text-muted)', fontSize: '10px' }}>
          {fa ? 'بخش‌ها' : 'Sections'}
        </p>
        {visibleSections.map(sec => (
          <button
            key={sec.id}
            onClick={() => setActiveSection(sec.id)}
            className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm w-full text-start transition-all mb-0.5"
            style={{
              background: activeSection === sec.id ? 'var(--soul-primary-subtle)' : 'transparent',
              color: activeSection === sec.id ? 'var(--soul-primary-hover)' : 'var(--soul-text-secondary)',
              fontWeight: activeSection === sec.id ? '500' : '400',
            }}
          >
            <span style={{ color: activeSection === sec.id ? 'var(--soul-primary)' : 'var(--soul-text-muted)' }}>{sec.icon}</span>
            {fa ? sec.labelFa : sec.label}
          </button>
        ))}

        <div className="mt-auto pt-4 px-3" style={{ borderTop: '1px solid var(--soul-border)' }}>
          <div className="rounded-xl p-3" style={{ background: 'var(--soul-elevated)' }}>
            <p className="text-xs font-medium" style={{ color: 'var(--soul-text)' }}>SOUL v2.1.0</p>
            <p className="text-xs mt-0.5" style={{ color: 'var(--soul-text-muted)' }}>{fa ? 'بروز' : 'Up to date'}</p>
            <div className="flex items-center gap-1 mt-1.5">
              <span className="w-1.5 h-1.5 rounded-full" style={{ background: '#16a34a' }} />
              <span className="text-xs" style={{ color: '#16a34a' }}>{fa ? 'همه سرویس‌ها فعال' : 'All systems operational'}</span>
            </div>
          </div>
        </div>
      </aside>

      {/* Content area */}
      <main className="flex-1 overflow-y-auto">
        {/* Section header */}
        <div className="px-6 pt-6 pb-4 flex-shrink-0" style={{ borderBottom: '1px solid var(--soul-border)' }}>
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: 'var(--soul-primary-subtle)', color: 'var(--soul-primary)' }}>
              {visibleSections.find(s => s.id === activeSection)?.icon}
            </div>
            <div>
              <h1 className="text-lg font-bold" style={{ color: 'var(--soul-text)' }}>
                {fa
                  ? visibleSections.find(s => s.id === activeSection)?.labelFa
                  : visibleSections.find(s => s.id === activeSection)?.label}
              </h1>
              <p className="text-xs" style={{ color: 'var(--soul-text-muted)' }}>
                {activeSection === 'company' && (fa ? 'اطلاعات و تنظیمات سازمان' : 'Organization profile and configuration')}
                {activeSection === 'users' && (fa ? 'مدیریت کاربران و سطوح دسترسی' : 'User accounts and access control')}
                {activeSection === 'notifications' && (fa ? 'پیکربندی اعلان‌ها به‌ازای هر رویداد' : 'Configure per-event notification delivery')}
                {activeSection === 'connectors' && (fa ? 'اتصال Soul به سیستم‌های خارجی' : 'Connect Soul to external systems')}
                {activeSection === 'security' && (fa ? 'خط‌مشی امنیتی و گزارش رویدادها' : 'Security policies and event audit log')}
                {activeSection === 'system' && (fa ? 'پیکربندی هوش مصنوعی، آرشیو و خروجی داده' : 'AI configuration, archiving and data exports')}
              </p>
            </div>
          </div>
        </div>

        <div className="p-6">
          {activeSection === 'company' && <CompanySection fa={fa} />}
          {activeSection === 'users' && <UsersSection fa={fa} />}
          {activeSection === 'notifications' && <NotificationsSection fa={fa} />}
          {activeSection === 'connectors' && <ConnectorsSection fa={fa} />}
          {activeSection === 'security' && <SecuritySection fa={fa} />}
          {activeSection === 'system' && <SystemSection fa={fa} />}
        </div>
      </main>
    </div>
  );
}
