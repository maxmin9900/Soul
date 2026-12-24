import { useState } from 'react';
import { useApp } from '../context/AppContext';
import { useData } from '../context/DataContext';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function fmt(n: number) {
  return n.toLocaleString('en-US');
}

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

// ─── Identity Confirmation Screen ─────────────────────────────────────────────

function IdentityConfirm({ employee, onConfirm }: { employee: any; onConfirm: () => void }) {
  const { language } = useApp();
  const fa = language === 'fa';

  return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: 'var(--soul-bg)' }}>
      <div className="soul-glass rounded-2xl p-10 max-w-md w-full mx-4 text-center animate-fade-in">
        <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-6"
          style={{ background: 'var(--soul-primary)', opacity: 0.15 }}>
        </div>
        <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto -mt-[72px] mb-6"
          style={{ background: 'linear-gradient(135deg, var(--soul-primary), #7c3aed)' }}>
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
            <circle cx="12" cy="7" r="4" />
          </svg>
        </div>

        <p className="text-sm mb-2" style={{ color: 'var(--soul-text-muted)' }}>
          {fa ? 'پورتال سلف‌سرویس کارمند' : 'Employee Self-Service Portal'}
        </p>
        <h2 className="text-2xl font-bold mb-1" style={{ color: 'var(--soul-text)' }}>
          {fa ? 'آیا این شما هستید؟' : 'Is this you?'}
        </h2>
        <p className="text-sm mb-8" style={{ color: 'var(--soul-text-muted)' }}>
          {fa ? 'لطفاً هویت خود را تأیید کنید' : 'Please verify your identity to continue'}
        </p>

        <div className="rounded-xl p-5 mb-6 text-left" style={{ background: 'var(--soul-elevated)' }}>
          <div className="flex items-center gap-4 mb-4">
            <Avatar initials={employee.avatar} size="lg" />
            <div>
              <p className="font-semibold text-base" style={{ color: 'var(--soul-text)' }}>{employee.name}</p>
              <p className="text-sm" style={{ color: 'var(--soul-text-muted)' }}>{employee.positionTitle}</p>
              <p className="text-xs mt-1" style={{ color: 'var(--soul-text-muted)' }}>{employee.department} · {employee.team}</p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <p className="text-xs mb-1" style={{ color: 'var(--soul-text-muted)' }}>{fa ? 'تاریخ شروع' : 'Start Date'}</p>
              <p style={{ color: 'var(--soul-text)' }}>{fmtDate(employee.startDate)}</p>
            </div>
            <div>
              <p className="text-xs mb-1" style={{ color: 'var(--soul-text-muted)' }}>{fa ? 'نوع قرارداد' : 'Contract'}</p>
              <p style={{ color: 'var(--soul-text)' }}>{employee.contractType}</p>
            </div>
          </div>
        </div>

        <button
          onClick={onConfirm}
          className="w-full py-3 rounded-xl font-semibold text-sm transition-all"
          style={{ background: 'var(--soul-primary)', color: '#fff' }}
        >
          {fa ? 'بله، این منم — ادامه' : 'Yes, this is me — Continue'}
        </button>
        <p className="text-xs mt-3" style={{ color: 'var(--soul-text-muted)' }}>
          {fa ? 'اگر اشتباهی پیش آمده، با منابع انسانی تماس بگیرید' : 'If this is incorrect, contact HR support'}
        </p>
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

  function handleSave() {
    onUpdate(nationalId, phone, bankAccount, sheba);
    setEditing(false);
  }

  const field = (label: string, value: string, readOnly = true) => (
    <div>
      <p className="text-xs mb-1" style={{ color: 'var(--soul-text-muted)' }}>{label}</p>
      <p className="text-sm font-medium" style={{ color: 'var(--soul-text)' }}>{value || '—'}</p>
    </div>
  );

  const editField = (label: string, value: string, setter: (v: string) => void, placeholder?: string) => (
    <div>
      <label className="text-xs mb-1 block" style={{ color: 'var(--soul-text-muted)' }}>{label}</label>
      <input
        value={value}
        onChange={e => setter(e.target.value)}
        placeholder={placeholder}
        className="w-full px-3 py-2 rounded-lg text-sm border-0 outline-none"
        style={{ background: 'var(--soul-bg)', color: 'var(--soul-text)' }}
      />
    </div>
  );

  return (
    <div className="space-y-4 animate-fade-in">
      {/* Personal Card */}
      <div className="soul-glass rounded-xl p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold" style={{ color: 'var(--soul-text)' }}>
            {fa ? 'اطلاعات شخصی' : 'Personal Information'}
          </h3>
          <span className="text-xs px-2 py-0.5 rounded-full" style={{ background: 'var(--soul-elevated)', color: 'var(--soul-text-muted)' }}>
            {fa ? 'فقط خواندنی' : 'Read-only'}
          </span>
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

      {/* Editable Identity Card */}
      <div className="soul-glass rounded-xl p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold" style={{ color: 'var(--soul-text)' }}>
            {fa ? 'اطلاعات هویتی و بانکی' : 'Identity & Banking'}
          </h3>
          {!editing && (
            <button
              onClick={() => setEditing(true)}
              className="text-xs px-3 py-1.5 rounded-lg transition-all"
              style={{ background: 'var(--soul-primary)', color: '#fff' }}
            >
              {fa ? 'ویرایش' : 'Edit'}
            </button>
          )}
        </div>
        {editing ? (
          <div className="space-y-3">
            {editField(fa ? 'کد ملی' : 'National ID', nationalId, setNationalId, '0000000000')}
            {editField(fa ? 'تلفن' : 'Phone', phone, setPhone, '+98...')}
            {editField(fa ? 'شماره حساب بانکی' : 'Bank Account', bankAccount, setBankAccount)}
            {editField(fa ? 'شماره شبا' : 'SHEBA (IBAN)', sheba, setSheba, 'IR...')}
            <div className="flex gap-2 pt-1">
              <button onClick={handleSave} className="px-4 py-2 rounded-lg text-sm font-medium transition-all" style={{ background: 'var(--soul-primary)', color: '#fff' }}>
                {fa ? 'ذخیره' : 'Save'}
              </button>
              <button onClick={() => setEditing(false)} className="px-4 py-2 rounded-lg text-sm font-medium transition-all" style={{ background: 'var(--soul-elevated)', color: 'var(--soul-text)' }}>
                {fa ? 'لغو' : 'Cancel'}
              </button>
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

      {/* Benefits */}
      <div className="soul-glass rounded-xl p-5">
        <h3 className="text-sm font-semibold mb-3" style={{ color: 'var(--soul-text)' }}>
          {fa ? 'مزایا' : 'Benefits'}
        </h3>
        <p className="text-sm" style={{ color: 'var(--soul-text-muted)' }}>{employee.benefits || '—'}</p>
      </div>
    </div>
  );
}

// ─── Tab: Announcements ───────────────────────────────────────────────────────

function AnnouncementsTab({ empId }: { empId: string }) {
  const { language } = useApp();
  const fa = language === 'fa';
  const { announcements, readAnnouncements, markAnnouncementRead } = useData();
  const [selected, setSelected] = useState<string | null>(null);

  function isRead(annId: string) {
    return !!readAnnouncements[`${empId}:${annId}`];
  }

  const ann = selected ? announcements.find(a => a.id === selected) : null;

  return (
    <div className="animate-fade-in">
      {ann ? (
        <div className="soul-glass rounded-xl p-5">
          <button
            onClick={() => setSelected(null)}
            className="flex items-center gap-2 text-sm mb-4 transition-all"
            style={{ color: 'var(--soul-primary)' }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M19 12H5M12 19l-7-7 7-7" /></svg>
            {fa ? 'بازگشت' : 'Back'}
          </button>
          <div className="flex items-start justify-between mb-2">
            <h3 className="font-semibold text-base" style={{ color: 'var(--soul-text)' }}>
              {fa ? ann.titleFa : ann.title}
            </h3>
            <span className="text-xs" style={{ color: 'var(--soul-text-muted)' }}>{fmtDate(ann.publishedAt)}</span>
          </div>
          <p className="text-sm leading-relaxed whitespace-pre-wrap" style={{ color: 'var(--soul-text-muted)' }}>
            {fa ? ann.bodyFa : ann.body}
          </p>
          {ann.fileUrl && (
            <div className="mt-4 flex items-center gap-3 p-3 rounded-lg" style={{ background: 'var(--soul-elevated)' }}>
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
      ) : (
        <div className="space-y-2">
          {announcements.length === 0 && (
            <div className="soul-glass rounded-xl p-8 text-center">
              <p className="text-sm" style={{ color: 'var(--soul-text-muted)' }}>{fa ? 'اطلاعیه‌ای موجود نیست' : 'No announcements yet'}</p>
            </div>
          )}
          {announcements.map(a => {
            const read = isRead(a.id);
            return (
              <button
                key={a.id}
                onClick={() => { setSelected(a.id); if (!read) markAnnouncementRead(a.id, empId); }}
                className="w-full soul-glass rounded-xl p-4 text-left transition-all soul-glass-hover flex items-start gap-3"
              >
                <div className={`w-2 h-2 rounded-full mt-1.5 flex-shrink-0 ${read ? 'opacity-0' : ''}`}
                  style={{ background: 'var(--soul-primary)' }} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <p className={`text-sm font-medium truncate ${read ? 'opacity-60' : ''}`} style={{ color: 'var(--soul-text)' }}>
                      {fa ? a.titleFa : a.title}
                    </p>
                    <span className="text-xs flex-shrink-0" style={{ color: 'var(--soul-text-muted)' }}>{fmtDate(a.publishedAt)}</span>
                  </div>
                  <p className="text-xs mt-1 truncate" style={{ color: 'var(--soul-text-muted)' }}>
                    {fa ? a.bodyFa : a.body}
                  </p>
                  {a.type === 'file' && (
                    <span className="inline-flex items-center gap-1 mt-1.5 text-xs px-2 py-0.5 rounded" style={{ background: 'var(--soul-elevated)', color: 'var(--soul-text-muted)' }}>
                      <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" />
                      </svg>
                      {a.fileName}
                    </span>
                  )}
                </div>
              </button>
            );
          })}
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
    addWorkReport({
      employeeId: empId,
      title: title.trim(),
      fileName: fileName.trim() || 'report.pdf',
      fileSize: '—',
      uploadedAt: new Date().toISOString().split('T')[0],
      period: period.trim() || 'N/A',
    });
    setTitle(''); setPeriod(''); setFileName('');
    setShowForm(false);
  }

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold" style={{ color: 'var(--soul-text)' }}>
          {fa ? `${myReports.length} گزارش ثبت‌شده` : `${myReports.length} submitted reports`}
        </h3>
        <button
          onClick={() => setShowForm(v => !v)}
          className="flex items-center gap-2 text-sm px-3 py-1.5 rounded-lg transition-all"
          style={{ background: 'var(--soul-primary)', color: '#fff' }}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>
          {fa ? 'ارسال گزارش' : 'Submit Report'}
        </button>
      </div>

      {showForm && (
        <div className="soul-glass rounded-xl p-4 space-y-3 animate-fade-in">
          <h4 className="text-sm font-semibold" style={{ color: 'var(--soul-text)' }}>{fa ? 'گزارش جدید' : 'New Report'}</h4>
          <div>
            <label className="text-xs block mb-1" style={{ color: 'var(--soul-text-muted)' }}>{fa ? 'عنوان گزارش' : 'Report Title'}</label>
            <input value={title} onChange={e => setTitle(e.target.value)} className="w-full px-3 py-2 rounded-lg text-sm border-0 outline-none" style={{ background: 'var(--soul-bg)', color: 'var(--soul-text)' }} placeholder={fa ? 'عنوان را وارد کنید' : 'Enter title'} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs block mb-1" style={{ color: 'var(--soul-text-muted)' }}>{fa ? 'دوره' : 'Period'}</label>
              <input value={period} onChange={e => setPeriod(e.target.value)} className="w-full px-3 py-2 rounded-lg text-sm border-0 outline-none" style={{ background: 'var(--soul-bg)', color: 'var(--soul-text)' }} placeholder={fa ? 'مثلاً شهریور ۱۴۰۵' : 'e.g. Sep 2026'} />
            </div>
            <div>
              <label className="text-xs block mb-1" style={{ color: 'var(--soul-text-muted)' }}>{fa ? 'نام فایل' : 'File Name'}</label>
              <input value={fileName} onChange={e => setFileName(e.target.value)} className="w-full px-3 py-2 rounded-lg text-sm border-0 outline-none" style={{ background: 'var(--soul-bg)', color: 'var(--soul-text)' }} placeholder="report.pdf" />
            </div>
          </div>
          <div className="flex gap-2">
            <button onClick={handleSubmit} className="px-4 py-2 rounded-lg text-sm font-medium" style={{ background: 'var(--soul-primary)', color: '#fff' }}>
              {fa ? 'ارسال' : 'Submit'}
            </button>
            <button onClick={() => setShowForm(false)} className="px-4 py-2 rounded-lg text-sm font-medium" style={{ background: 'var(--soul-elevated)', color: 'var(--soul-text)' }}>
              {fa ? 'لغو' : 'Cancel'}
            </button>
          </div>
        </div>
      )}

      <div className="space-y-2">
        {myReports.length === 0 && (
          <div className="soul-glass rounded-xl p-8 text-center">
            <p className="text-sm" style={{ color: 'var(--soul-text-muted)' }}>{fa ? 'هنوز گزارشی ارسال نشده' : 'No reports submitted yet'}</p>
          </div>
        )}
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

  const myRows = payrollPeriods.flatMap(p => {
    const row = p.rows.find(r => r.employeeId === empId);
    if (!row) return [];
    return [{ period: p, row }];
  });

  const statusStyle = (s: string) => {
    if (s === 'Paid') return { background: '#16a34a22', color: '#16a34a' };
    if (s === 'Pending') return { background: '#d9770622', color: '#d97706' };
    return { background: '#dc262622', color: '#dc2626' };
  };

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
        {myRows.length === 0 && (
          <div className="soul-glass rounded-xl p-8 text-center">
            <p className="text-sm" style={{ color: 'var(--soul-text-muted)' }}>{fa ? 'سابقه پرداختی موجود نیست' : 'No payment history found'}</p>
          </div>
        )}
        {myRows.map(({ period, row }) => (
          <div key={period.id} className="soul-glass rounded-xl p-4">
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm font-semibold" style={{ color: 'var(--soul-text)' }}>{period.month} {period.year}</p>
              <span className="text-xs px-2 py-0.5 rounded-full font-medium" style={statusStyle(row.paymentStatus)}>
                {row.paymentStatus}
              </span>
            </div>
            <div className="grid grid-cols-4 gap-3 text-xs">
              <div>
                <p style={{ color: 'var(--soul-text-muted)' }}>{fa ? 'حقوق پایه' : 'Base Salary'}</p>
                <p className="font-medium mt-0.5" style={{ color: 'var(--soul-text)' }}>{fmt(row.baseSalary)} T</p>
              </div>
              <div>
                <p style={{ color: 'var(--soul-text-muted)' }}>{fa ? 'پاداش' : 'Bonus'}</p>
                <p className="font-medium mt-0.5" style={{ color: '#16a34a' }}>+{fmt(row.bonus)} T</p>
              </div>
              <div>
                <p style={{ color: 'var(--soul-text-muted)' }}>{fa ? 'کسورات' : 'Deductions'}</p>
                <p className="font-medium mt-0.5" style={{ color: '#dc2626' }}>-{fmt(row.deductions)} T</p>
              </div>
              <div>
                <p style={{ color: 'var(--soul-text-muted)' }}>{fa ? 'مبلغ نهایی' : 'Net Pay'}</p>
                <p className="font-bold mt-0.5" style={{ color: 'var(--soul-primary)' }}>{fmt(row.finalAmount)} T</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Main ESS Workspace ───────────────────────────────────────────────────────

type EssTab = 'profile' | 'announcements' | 'reports' | 'payment';

export default function ESSWorkspace() {
  const { currentUser, language } = useApp();
  const fa = language === 'fa';
  const { employees, updateEmployeeIdentity, announcements, readAnnouncements } = useData();
  const [confirmed, setConfirmed] = useState(false);
  const [activeTab, setActiveTab] = useState<EssTab>('profile');

  const employee = employees.find(e => e.id === currentUser.id) ?? employees.find(e => e.name === currentUser.name);

  if (!employee) {
    return (
      <div className="flex-1 flex items-center justify-center" style={{ color: 'var(--soul-text-muted)' }}>
        <p className="text-sm">{fa ? 'پروفایل کارمندی یافت نشد' : 'No employee profile found for this account'}</p>
      </div>
    );
  }

  if (!confirmed) {
    return <IdentityConfirm employee={employee} onConfirm={() => setConfirmed(true)} />;
  }

  const unreadCount = announcements.filter(a => !readAnnouncements[`${employee.id}:${a.id}`]).length;

  const tabs: { id: EssTab; label: string; labelFa: string; badge?: number }[] = [
    { id: 'profile', label: 'Profile', labelFa: 'پروفایل' },
    { id: 'announcements', label: 'Announcements', labelFa: 'اطلاعیه‌ها', badge: unreadCount },
    { id: 'reports', label: 'Work Reports', labelFa: 'گزارش‌کاری' },
    { id: 'payment', label: 'Payment History', labelFa: 'سابقه پرداخت' },
  ];

  return (
    <div className="flex-1 flex flex-col min-h-0" style={{ background: 'var(--soul-bg)' }}>
      {/* Top bar */}
      <div className="px-6 pt-6 pb-4 flex-shrink-0" style={{ borderBottom: '1px solid var(--soul-border)' }}>
        <div className="flex items-center gap-4 mb-5">
          <Avatar initials={employee.avatar} size="lg" />
          <div>
            <h1 className="text-xl font-bold" style={{ color: 'var(--soul-text)' }}>{employee.name}</h1>
            <p className="text-sm" style={{ color: 'var(--soul-text-muted)' }}>{employee.positionTitle} · {employee.department}</p>
          </div>
          <div className="ml-auto">
            <span className="text-xs px-2 py-1 rounded-full" style={{ background: '#16a34a22', color: '#16a34a' }}>
              {fa ? 'فعال' : 'Active'}
            </span>
          </div>
        </div>

        {/* Tab Bar */}
        <div className="flex gap-1">
          {tabs.map(t => (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              className="relative flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium transition-all"
              style={{
                background: activeTab === t.id ? 'var(--soul-primary)' : 'transparent',
                color: activeTab === t.id ? '#fff' : 'var(--soul-text-muted)',
              }}
            >
              {fa ? t.labelFa : t.label}
              {t.badge ? (
                <span className="text-xs px-1.5 py-0.5 rounded-full font-bold" style={{ background: activeTab === t.id ? 'rgba(255,255,255,0.25)' : 'var(--soul-primary)', color: activeTab === t.id ? '#fff' : '#fff', fontSize: '10px' }}>
                  {t.badge}
                </span>
              ) : null}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-6">
        <div className="max-w-2xl mx-auto">
          {activeTab === 'profile' && (
            <ProfileTab
              employee={employee}
              onUpdate={(nid, ph, ba, sh) => updateEmployeeIdentity(employee.id, nid, ph, ba, sh)}
            />
          )}
          {activeTab === 'announcements' && <AnnouncementsTab empId={employee.id} />}
          {activeTab === 'reports' && <WorkReportsTab empId={employee.id} />}
          {activeTab === 'payment' && <PaymentHistoryTab empId={employee.id} />}
        </div>
      </div>
    </div>
  );
}
