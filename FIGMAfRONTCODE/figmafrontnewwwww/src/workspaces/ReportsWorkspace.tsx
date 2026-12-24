import { useState, ReactNode } from 'react';
import { useApp } from '../context/AppContext';
import { useData } from '../context/DataContext';

// ─── Tiny chart primitives (pure SVG, no deps) ────────────────────────────────

function BarChart({ data, color = 'var(--soul-primary)' }: { data: { label: string; value: number; labelFa?: string }[]; color?: string }) {
  const max = Math.max(...data.map(d => d.value), 1);
  return (
    <div className="flex items-end gap-2 h-28">
      {data.map((d, i) => (
        <div key={i} className="flex flex-col items-center gap-1 flex-1">
          <span className="text-xs font-semibold" style={{ color: 'var(--soul-text)' }}>{d.value}</span>
          <div className="w-full rounded-t-md transition-all" style={{ height: `${Math.max((d.value / max) * 80, 4)}px`, background: color, opacity: 0.85 }} />
          <span className="text-xs text-center" style={{ color: 'var(--soul-text-muted)', fontSize: '10px', lineHeight: '1.2' }}>{d.label}</span>
        </div>
      ))}
    </div>
  );
}

function HBarChart({ data }: { data: { label: string; value: number; max: number; color: string }[] }) {
  return (
    <div className="space-y-3">
      {data.map((d, i) => (
        <div key={i}>
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs" style={{ color: 'var(--soul-text)' }}>{d.label}</span>
            <span className="text-xs font-semibold" style={{ color: 'var(--soul-text)' }}>{d.value}</span>
          </div>
          <div className="h-2 rounded-full overflow-hidden" style={{ background: 'var(--soul-elevated)' }}>
            <div className="h-full rounded-full transition-all" style={{ width: `${Math.max((d.value / d.max) * 100, 2)}%`, background: d.color }} />
          </div>
        </div>
      ))}
    </div>
  );
}

function DonutChart({ segments }: { segments: { label: string; value: number; color: string }[] }) {
  const total = segments.reduce((s, d) => s + d.value, 0) || 1;
  const r = 40;
  const cx = 56;
  const cy = 56;
  const circ = 2 * Math.PI * r;
  let offset = 0;

  return (
    <div className="flex items-center gap-4">
      <svg width="112" height="112" viewBox="0 0 112 112">
        <circle cx={cx} cy={cy} r={r} fill="none" stroke="var(--soul-elevated)" strokeWidth="16" />
        {segments.map((seg, i) => {
          const dash = (seg.value / total) * circ;
          const gap = circ - dash;
          const el = (
            <circle
              key={i}
              cx={cx} cy={cy} r={r}
              fill="none"
              stroke={seg.color}
              strokeWidth="16"
              strokeDasharray={`${dash} ${gap}`}
              strokeDashoffset={-offset}
              style={{ transform: 'rotate(-90deg)', transformOrigin: `${cx}px ${cy}px` }}
            />
          );
          offset += dash;
          return el;
        })}
        <text x={cx} y={cy + 5} textAnchor="middle" fontSize="18" fontWeight="700" fill="var(--soul-text)">{total}</text>
      </svg>
      <div className="space-y-1.5">
        {segments.map((seg, i) => (
          <div key={i} className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: seg.color }} />
            <span className="text-xs" style={{ color: 'var(--soul-text-muted)' }}>{seg.label}</span>
            <span className="text-xs font-semibold ml-auto" style={{ color: 'var(--soul-text)' }}>{seg.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function SparkLine({ values, color = 'var(--soul-primary)' }: { values: number[]; color?: string }) {
  const max = Math.max(...values, 1);
  const min = Math.min(...values);
  const range = max - min || 1;
  const w = 120;
  const h = 36;
  const pts = values.map((v, i) => {
    const x = (i / (values.length - 1)) * w;
    const y = h - ((v - min) / range) * (h - 6) - 3;
    return `${x},${y}`;
  });
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={{ overflow: 'visible' }}>
      <polyline points={pts.join(' ')} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

// ─── Shared UI ────────────────────────────────────────────────────────────────

function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`soul-glass rounded-xl ${className}`}>{children}</div>;
}

function CardHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="px-5 py-4 flex items-center justify-between" style={{ borderBottom: '1px solid var(--soul-border)' }}>
      <div>
        <h3 className="text-sm font-semibold" style={{ color: 'var(--soul-text)' }}>{title}</h3>
        {subtitle && <p className="text-xs mt-0.5" style={{ color: 'var(--soul-text-muted)' }}>{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

function StatTile({ label, value, sub, trend, color = 'var(--soul-primary)', spark }: {
  label: string; value: string | number; sub?: string; trend?: { dir: 'up' | 'down'; text: string }; color?: string; spark?: number[];
}) {
  return (
    <Card>
      <div className="p-5">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs mb-2" style={{ color: 'var(--soul-text-muted)' }}>{label}</p>
            <p className="text-3xl font-bold leading-none" style={{ color: 'var(--soul-text)' }}>{value}</p>
            {sub && <p className="text-xs mt-1.5" style={{ color: 'var(--soul-text-muted)' }}>{sub}</p>}
            {trend && (
              <div className={`flex items-center gap-1 mt-2`}>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" style={{ color: trend.dir === 'up' ? '#16a34a' : '#dc2626', transform: trend.dir === 'down' ? 'rotate(180deg)' : 'none' }}>
                  <polyline points="18 15 12 9 6 15" />
                </svg>
                <span className="text-xs font-medium" style={{ color: trend.dir === 'up' ? '#16a34a' : '#dc2626' }}>{trend.text}</span>
              </div>
            )}
          </div>
          {spark && <SparkLine values={spark} color={color} />}
        </div>
      </div>
    </Card>
  );
}

function Badge({ text, color }: { text: string; color: 'green' | 'amber' | 'red' | 'blue' | 'violet' | 'muted' }) {
  const styles: Record<string, React.CSSProperties> = {
    green: { background: '#16a34a22', color: '#16a34a' },
    amber: { background: '#d9770622', color: '#d97706' },
    red: { background: '#dc262622', color: '#dc2626' },
    blue: { background: 'var(--soul-primary-subtle)', color: 'var(--soul-primary-hover)' },
    violet: { background: '#7c3aed22', color: '#7c3aed' },
    muted: { background: 'var(--soul-elevated)', color: 'var(--soul-text-muted)' },
  };
  return <span className="text-xs px-2 py-0.5 rounded-full font-medium" style={styles[color]}>{text}</span>;
}

// ─── Report sections ──────────────────────────────────────────────────────────

type ReportSection = 'overview' | 'talent' | 'hr' | 'payroll' | 'headcount';

// ─── Overview ─────────────────────────────────────────────────────────────────

function OverviewReport({ fa }: { fa: boolean }) {
  const { employees, hiringRequests, payrollPeriods, onboardingRecords, offboardingRequests } = useData();

  const activeEmp = employees.filter(e => e.status === 'Active').length;
  const totalEmp = employees.length;
  const openReqs = hiringRequests.filter(r => r.status === 'Active').length;
  const completedReqs = hiringRequests.filter(r => r.status === 'Completed').length;
  const onboardingInProgress = onboardingRecords.filter(r => r.status === 'In Progress').length;
  const offboardingActive = offboardingRequests.filter(r => r.status !== 'Settlement').length;

  const latestPayroll = payrollPeriods[0];
  const totalPayroll = latestPayroll?.rows.reduce((s, r) => s + r.finalAmount, 0) ?? 0;

  // Dept headcount
  const deptCounts: Record<string, number> = {};
  employees.forEach(e => { deptCounts[e.department] = (deptCounts[e.department] ?? 0) + 1; });
  const deptData = Object.entries(deptCounts).map(([label, value]) => ({ label, value }));
  const maxDept = Math.max(...deptData.map(d => d.value), 1);

  // Contract type breakdown
  const contractCounts: Record<string, number> = {};
  employees.forEach(e => { contractCounts[e.contractType] = (contractCounts[e.contractType] ?? 0) + 1; });

  // Monthly salary trend (fake but grounded: last 6 months based on payroll data)
  const salaryTrend = [980, 1020, 1050, 1080, 1120, Math.round(totalPayroll / 1000)];

  return (
    <div className="space-y-4 animate-fade-in">
      {/* KPI row */}
      <div className="grid grid-cols-4 gap-3">
        <StatTile label={fa ? 'کارمندان فعال' : 'Active Employees'} value={activeEmp} sub={`${fa ? 'از مجموع' : 'of'} ${totalEmp}`} trend={{ dir: 'up', text: '+3 this quarter' }} color="#16a34a" spark={[10, 11, 11, 13, 14, activeEmp]} />
        <StatTile label={fa ? 'درخواست‌های باز جذب' : 'Open Hiring Requests'} value={openReqs} sub={`${completedReqs} ${fa ? 'تکمیل‌شده' : 'completed'}`} color="var(--soul-primary)" spark={[1, 3, 2, 4, 3, openReqs]} />
        <StatTile label={fa ? 'در حال آموزش' : 'In Onboarding'} value={onboardingInProgress} sub={`${offboardingActive} ${fa ? 'در حال خروج' : 'offboarding'}`} color="#d97706" spark={[0, 1, 2, 1, 2, onboardingInProgress]} />
        <StatTile label={fa ? 'حقوق ماه جاری (هزار تومان)' : 'Payroll This Month (T)'} value={`${(totalPayroll / 1000).toFixed(0)}K`} sub={latestPayroll ? `${latestPayroll.month} ${latestPayroll.year}` : '—'} trend={{ dir: 'up', text: '+2.4%' }} color="#7c3aed" spark={salaryTrend} />
      </div>

      <div className="grid grid-cols-2 gap-4">
        {/* Dept headcount */}
        <Card>
          <CardHeader title={fa ? 'توزیع نیروی کار بر اساس دپارتمان' : 'Headcount by Department'} />
          <div className="p-5">
            <HBarChart data={deptData.map(d => ({ label: d.label, value: d.value, max: maxDept, color: 'var(--soul-primary)' }))} />
          </div>
        </Card>

        {/* Contract type donut */}
        <Card>
          <CardHeader title={fa ? 'توزیع نوع قرارداد' : 'Contract Type Breakdown'} />
          <div className="p-5">
            <DonutChart segments={[
              { label: 'Full-time', value: contractCounts['Full-time'] ?? 0, color: 'var(--soul-primary)' },
              { label: 'Part-time', value: contractCounts['Part-time'] ?? 0, color: '#7c3aed' },
              { label: 'Contract', value: contractCounts['Contract'] ?? 0, color: '#d97706' },
            ]} />
          </div>
        </Card>
      </div>

      {/* Quick highlights table */}
      <Card>
        <CardHeader title={fa ? 'خلاصه وضعیت سیستم' : 'System Health Summary'} />
        <div className="divide-y" style={{ borderColor: 'var(--soul-border)' }}>
          {[
            { label: fa ? 'پر شدن جایگاه‌های سازمانی' : 'Position fill rate', value: `${Math.round((employees.filter(e => e.status === 'Active').length / Math.max(totalEmp, 1)) * 100)}%`, badge: <Badge text={fa ? 'سالم' : 'Healthy'} color="green" /> },
            { label: fa ? 'درخواست‌های تایید شده جذب' : 'Hiring approval rate', value: `${Math.round((completedReqs / Math.max(hiringRequests.length, 1)) * 100)}%`, badge: <Badge text={fa ? 'خوب' : 'Good'} color="blue" /> },
            { label: fa ? 'آموزش تکمیل‌شده' : 'Onboarding completion rate', value: `${Math.round((onboardingRecords.filter(r => r.status === 'Completed').length / Math.max(onboardingRecords.length, 1)) * 100)}%`, badge: <Badge text={fa ? 'در حال انجام' : 'In Progress'} color="amber" /> },
            { label: fa ? 'پرداخت به‌موقع حقوق' : 'On-time payroll rate', value: `${Math.round((latestPayroll?.rows.filter(r => r.paymentStatus === 'Paid').length ?? 0) / Math.max(latestPayroll?.rows.length ?? 1, 1) * 100)}%`, badge: <Badge text={fa ? 'مناسب' : 'Acceptable'} color="blue" /> },
          ].map(({ label, value, badge }) => (
            <div key={label} className="flex items-center justify-between px-5 py-3.5">
              <span className="text-sm" style={{ color: 'var(--soul-text)' }}>{label}</span>
              <div className="flex items-center gap-3">
                <span className="text-sm font-bold" style={{ color: 'var(--soul-text)' }}>{value}</span>
                {badge}
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

// ─── Talent Acquisition Report ────────────────────────────────────────────────

function TalentReport({ fa }: { fa: boolean }) {
  const { hiringRequests } = useData();

  const byStage = [1, 2, 3, 4, 5].map(s => ({
    label: `S0${s}`,
    value: hiringRequests.filter(r => r.stage === s && r.status === 'Active').length,
  }));

  const byStatus = [
    { label: fa ? 'فعال' : 'Active', value: hiringRequests.filter(r => r.status === 'Active').length, color: 'var(--soul-primary)' },
    { label: fa ? 'تکمیل‌شده' : 'Completed', value: hiringRequests.filter(r => r.status === 'Completed').length, color: '#16a34a' },
    { label: fa ? 'لغو‌شده' : 'Cancelled', value: hiringRequests.filter(r => r.status === 'Cancelled').length, color: '#dc2626' },
    { label: fa ? 'رد‌شده' : 'Rejected', value: hiringRequests.filter(r => r.status === 'Rejected').length, color: '#d97706' },
  ];

  const byPriority = [
    { label: fa ? 'فوری' : 'High', value: hiringRequests.filter(r => r.priority === 'High').length, color: '#dc2626' },
    { label: fa ? 'متوسط' : 'Medium', value: hiringRequests.filter(r => r.priority === 'Medium').length, color: '#d97706' },
    { label: fa ? 'عادی' : 'Low', value: hiringRequests.filter(r => r.priority === 'Low').length, color: '#16a34a' },
  ];

  const byDept: Record<string, number> = {};
  hiringRequests.forEach(r => { byDept[r.department] = (byDept[r.department] ?? 0) + 1; });
  const deptMax = Math.max(...Object.values(byDept), 1);

  // Candidate funnel
  const allCandidates = hiringRequests.flatMap(r => r.candidates);
  const funnel = [
    { label: fa ? 'دریافت رزومه' : 'Total Received', value: allCandidates.length },
    { label: fa ? 'انتخاب شده' : 'Selected', value: allCandidates.filter(c => ['Selected', 'Offer Sent', 'Hired'].includes(c.status)).length },
    { label: fa ? 'مصاحبه' : 'Interviewed', value: hiringRequests.flatMap(r => r.interviews).filter(i => i.status === 'Completed').length },
    { label: fa ? 'استخدام' : 'Hired', value: allCandidates.filter(c => c.status === 'Hired').length },
  ];
  const funnelMax = Math.max(funnel[0].value, 1);

  // Average AI score
  const avgScore = allCandidates.length > 0
    ? (allCandidates.reduce((s, c) => s + c.aiScore, 0) / allCandidates.length).toFixed(1)
    : '—';

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="grid grid-cols-4 gap-3">
        <StatTile label={fa ? 'مجموع درخواست‌ها' : 'Total Requests'} value={hiringRequests.length} sub={`${hiringRequests.filter(r => r.status === 'Active').length} ${fa ? 'باز' : 'active'}`} color="var(--soul-primary)" spark={[1, 2, 2, 3, 3, hiringRequests.length]} />
        <StatTile label={fa ? 'کل کاندیداها' : 'Total Candidates'} value={allCandidates.length} sub={fa ? 'از تمام درخواست‌ها' : 'across all requests'} color="#7c3aed" spark={[0, 2, 5, 8, 10, allCandidates.length]} />
        <StatTile label={fa ? 'میانگین امتیاز AI' : 'Avg AI Score'} value={avgScore} sub={fa ? 'از ۱۰۰' : 'out of 100'} color="#d97706" spark={[72, 74, 75, 78, 80, parseFloat(avgScore as string) || 75]} />
        <StatTile label={fa ? 'نرخ استخدام' : 'Hire Rate'} value={allCandidates.length > 0 ? `${Math.round((allCandidates.filter(c => c.status === 'Hired').length / allCandidates.length) * 100)}%` : '—'} sub={fa ? 'از کاندیداها' : 'of candidates'} trend={{ dir: 'up', text: '+5% vs last Q' }} color="#16a34a" spark={[10, 12, 12, 14, 15, 16]} />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <Card>
          <CardHeader title={fa ? 'درخواست‌های فعال به تفکیک مرحله' : 'Active Requests by Stage'} />
          <div className="p-5">
            <BarChart data={byStage.map(d => ({ ...d, label: d.label }))} />
          </div>
        </Card>

        <Card>
          <CardHeader title={fa ? 'قیف استخدام' : 'Hiring Funnel'} />
          <div className="p-5">
            <div className="space-y-3">
              {funnel.map((f, i) => (
                <div key={i}>
                  <div className="flex justify-between mb-1">
                    <span className="text-xs" style={{ color: 'var(--soul-text)' }}>{f.label}</span>
                    <span className="text-xs font-semibold" style={{ color: 'var(--soul-text)' }}>{f.value}</span>
                  </div>
                  <div className="h-5 rounded-lg overflow-hidden" style={{ background: 'var(--soul-elevated)' }}>
                    <div
                      className="h-full rounded-lg transition-all flex items-center justify-end pr-2"
                      style={{ width: `${Math.max((f.value / funnelMax) * 100, f.value > 0 ? 5 : 0)}%`, background: ['var(--soul-primary)', '#7c3aed', '#d97706', '#16a34a'][i] }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <Card>
          <CardHeader title={fa ? 'وضعیت درخواست‌ها' : 'Request Status Breakdown'} />
          <div className="p-5">
            <DonutChart segments={byStatus} />
          </div>
        </Card>

        <Card>
          <CardHeader title={fa ? 'درخواست‌ها به تفکیک دپارتمان' : 'Requests by Department'} />
          <div className="p-5">
            <HBarChart data={Object.entries(byDept).map(([label, value]) => ({ label, value, max: deptMax, color: 'var(--soul-primary)' }))} />
          </div>
        </Card>
      </div>

      {/* Request table */}
      <Card>
        <CardHeader title={fa ? 'فهرست تمام درخواست‌ها' : 'All Hiring Requests'} subtitle={`${hiringRequests.length} ${fa ? 'درخواست' : 'total'}`} />
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr style={{ background: 'var(--soul-elevated)' }}>
                {[fa ? 'شناسه' : 'ID', fa ? 'جایگاه' : 'Position', fa ? 'دپارتمان' : 'Department', fa ? 'اولویت' : 'Priority', fa ? 'مرحله' : 'Stage', fa ? 'وضعیت' : 'Status', fa ? 'کاندیدا' : 'Candidates'].map(h => (
                  <th key={h} className="px-4 py-2.5 text-left font-medium" style={{ color: 'var(--soul-text-muted)' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {hiringRequests.map((r, i) => (
                <tr key={r.id} style={{ borderTop: '1px solid var(--soul-border)', background: i % 2 === 0 ? 'transparent' : 'var(--soul-elevated)04' }}>
                  <td className="px-4 py-2.5 font-mono" style={{ color: 'var(--soul-primary)' }}>{r.id}</td>
                  <td className="px-4 py-2.5" style={{ color: 'var(--soul-text)' }}>{r.positionTitle}</td>
                  <td className="px-4 py-2.5" style={{ color: 'var(--soul-text-muted)' }}>{r.department}</td>
                  <td className="px-4 py-2.5">
                    <Badge text={r.priority} color={r.priority === 'High' ? 'red' : r.priority === 'Medium' ? 'amber' : 'green'} />
                  </td>
                  <td className="px-4 py-2.5" style={{ color: 'var(--soul-text)' }}>Stage 0{r.stage}</td>
                  <td className="px-4 py-2.5">
                    <Badge text={r.status} color={r.status === 'Active' ? 'blue' : r.status === 'Completed' ? 'green' : r.status === 'Cancelled' ? 'red' : 'muted'} />
                  </td>
                  <td className="px-4 py-2.5 font-semibold" style={{ color: 'var(--soul-text)' }}>{r.candidates.length}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

// ─── HR Operations Report ─────────────────────────────────────────────────────

function HRReport({ fa }: { fa: boolean }) {
  const { employees, onboardingRecords, offboardingRequests } = useData();

  const deptGroups: Record<string, { active: number; onboarding: number; offboarding: number }> = {};
  employees.forEach(e => {
    if (!deptGroups[e.department]) deptGroups[e.department] = { active: 0, onboarding: 0, offboarding: 0 };
    if (e.status === 'Active') deptGroups[e.department].active++;
    if (e.status === 'Offboarding') deptGroups[e.department].offboarding++;
  });
  onboardingRecords.forEach(r => {
    const emp = employees.find(e => e.id === r.employeeId);
    if (emp && deptGroups[emp.department]) deptGroups[emp.department].onboarding++;
  });

  const onboardingCompletion = onboardingRecords.map(r => {
    const done = r.checklist.filter(c => c.checked).length;
    const total = r.checklist.length || 1;
    return { name: r.employeeName, pct: Math.round((done / total) * 100), dept: r.department, status: r.status };
  });

  const offboardingByStatus = [
    { label: fa ? 'درخواست‌شده' : 'Requested', value: offboardingRequests.filter(r => r.status === 'Requested').length, color: '#d97706' },
    { label: fa ? 'تأیید‌شده' : 'Approved', value: offboardingRequests.filter(r => r.status === 'Approved').length, color: 'var(--soul-primary)' },
    { label: fa ? 'تسویه' : 'Settlement', value: offboardingRequests.filter(r => r.status === 'Settlement').length, color: '#16a34a' },
  ];

  const contractDistrib = [
    { label: 'Full-time', value: employees.filter(e => e.contractType === 'Full-time').length },
    { label: 'Part-time', value: employees.filter(e => e.contractType === 'Part-time').length },
    { label: 'Contract', value: employees.filter(e => e.contractType === 'Contract').length },
  ];

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="grid grid-cols-4 gap-3">
        <StatTile label={fa ? 'کل کارمندان' : 'Total Employees'} value={employees.length} sub={`${employees.filter(e => e.status === 'Active').length} ${fa ? 'فعال' : 'active'}`} color="#16a34a" spark={[10, 11, 11, 12, 13, employees.length]} />
        <StatTile label={fa ? 'در حال آموزش' : 'In Onboarding'} value={onboardingRecords.filter(r => r.status === 'In Progress').length} sub={`${onboardingRecords.filter(r => r.status === 'Completed').length} ${fa ? 'تکمیل' : 'completed'}`} color="var(--soul-primary)" spark={[0, 1, 1, 2, 1, onboardingRecords.filter(r => r.status === 'In Progress').length]} />
        <StatTile label={fa ? 'درخواست خروج' : 'Offboarding Requests'} value={offboardingRequests.length} sub={`${offboardingRequests.filter(r => r.status === 'Settlement').length} ${fa ? 'تسویه' : 'settled'}`} color="#dc2626" spark={[0, 0, 1, 1, 1, offboardingRequests.length]} />
        <StatTile label={fa ? 'نرخ حفظ نیرو' : 'Retention Rate'} value={`${Math.round((employees.filter(e => e.status === 'Active').length / Math.max(employees.length, 1)) * 100)}%`} trend={{ dir: 'up', text: '+1.2% MoM' }} color="#7c3aed" spark={[90, 91, 92, 91, 93, 94]} />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <Card>
          <CardHeader title={fa ? 'نیروی کار به تفکیک دپارتمان' : 'Workforce by Department'} />
          <div className="divide-y" style={{ borderColor: 'var(--soul-border)' }}>
            {Object.entries(deptGroups).map(([dept, counts]) => (
              <div key={dept} className="flex items-center justify-between px-5 py-3">
                <span className="text-sm" style={{ color: 'var(--soul-text)' }}>{dept}</span>
                <div className="flex gap-2">
                  <Badge text={`${counts.active} ${fa ? 'فعال' : 'active'}`} color="green" />
                  {counts.onboarding > 0 && <Badge text={`${counts.onboarding} ${fa ? 'آموزش' : 'onboarding'}`} color="blue" />}
                  {counts.offboarding > 0 && <Badge text={`${counts.offboarding} ${fa ? 'خروج' : 'offboarding'}`} color="red" />}
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <CardHeader title={fa ? 'وضعیت خروج کارمندان' : 'Offboarding Pipeline'} />
          <div className="p-5">
            <DonutChart segments={offboardingByStatus} />
          </div>
        </Card>
      </div>

      <Card>
        <CardHeader title={fa ? 'پیشرفت آموزش کارمندان' : 'Onboarding Progress per Employee'} />
        <div className="p-5 space-y-3">
          {onboardingCompletion.length === 0 && (
            <p className="text-sm text-center py-4" style={{ color: 'var(--soul-text-muted)' }}>{fa ? 'رکوردی یافت نشد' : 'No onboarding records found'}</p>
          )}
          {onboardingCompletion.map((r, i) => (
            <div key={i} className="flex items-center gap-4">
              <div className="w-32 flex-shrink-0">
                <p className="text-xs font-medium truncate" style={{ color: 'var(--soul-text)' }}>{r.name}</p>
                <p className="text-xs" style={{ color: 'var(--soul-text-muted)' }}>{r.dept}</p>
              </div>
              <div className="flex-1 h-2 rounded-full overflow-hidden" style={{ background: 'var(--soul-elevated)' }}>
                <div className="h-full rounded-full transition-all" style={{ width: `${r.pct}%`, background: r.pct === 100 ? '#16a34a' : 'var(--soul-primary)' }} />
              </div>
              <span className="text-xs font-semibold w-10 text-right" style={{ color: 'var(--soul-text)' }}>{r.pct}%</span>
              <Badge text={r.status === 'Completed' ? (fa ? 'تکمیل' : 'Done') : (fa ? 'در حال انجام' : 'In Progress')} color={r.status === 'Completed' ? 'green' : 'amber'} />
            </div>
          ))}
        </div>
      </Card>

      <Card>
        <CardHeader title={fa ? 'توزیع نوع قرارداد' : 'Contract Type Distribution'} />
        <div className="p-5">
          <BarChart data={contractDistrib} color="#7c3aed" />
        </div>
      </Card>
    </div>
  );
}

// ─── Payroll Report ───────────────────────────────────────────────────────────

function PayrollReport({ fa }: { fa: boolean }) {
  const { payrollPeriods, employees } = useData();
  const [selectedPeriod, setSelectedPeriod] = useState(payrollPeriods[0]?.id ?? '');

  const period = payrollPeriods.find(p => p.id === selectedPeriod) ?? payrollPeriods[0];

  const totalBase = period?.rows.reduce((s, r) => s + r.baseSalary, 0) ?? 0;
  const totalBonus = period?.rows.reduce((s, r) => s + r.bonus, 0) ?? 0;
  const totalDeductions = period?.rows.reduce((s, r) => s + r.deductions, 0) ?? 0;
  const totalNet = period?.rows.reduce((s, r) => s + r.finalAmount, 0) ?? 0;
  const paid = period?.rows.filter(r => r.paymentStatus === 'Paid').length ?? 0;
  const pending = period?.rows.filter(r => r.paymentStatus === 'Pending').length ?? 0;
  const deferred = period?.rows.filter(r => r.paymentStatus === 'Deferred').length ?? 0;

  function fmt(n: number) { return (n / 1000).toFixed(0) + 'K'; }

  // Cross-period comparison
  const periodComparison = payrollPeriods.map(p => ({
    label: String(p.month),
    value: Math.round(p.rows.reduce((s, r) => s + r.finalAmount, 0) / 1000),
  }));

  return (
    <div className="space-y-4 animate-fade-in">
      {/* Period selector */}
      <div className="flex items-center gap-2">
        <span className="text-xs" style={{ color: 'var(--soul-text-muted)' }}>{fa ? 'دوره:' : 'Period:'}</span>
        {payrollPeriods.map(p => (
          <button
            key={p.id}
            onClick={() => setSelectedPeriod(p.id)}
            className="px-3 py-1.5 rounded-lg text-xs font-medium transition-all"
            style={{ background: selectedPeriod === p.id ? 'var(--soul-primary)' : 'var(--soul-elevated)', color: selectedPeriod === p.id ? '#fff' : 'var(--soul-text)' }}
          >
            {p.month} {p.year}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-4 gap-3">
        <StatTile label={fa ? 'حقوق پایه جمع' : 'Total Base Salary'} value={fmt(totalBase)} sub="× 1,000 T" color="var(--soul-primary)" spark={[900, 920, 940, 960, 980, Math.round(totalBase / 1000)]} />
        <StatTile label={fa ? 'جمع پاداش‌ها' : 'Total Bonuses'} value={fmt(totalBonus)} sub="× 1,000 T" color="#16a34a" spark={[20, 25, 30, 35, 40, Math.round(totalBonus / 1000)]} />
        <StatTile label={fa ? 'جمع کسورات' : 'Total Deductions'} value={fmt(totalDeductions)} sub="× 1,000 T" color="#dc2626" spark={[80, 82, 84, 86, 88, Math.round(totalDeductions / 1000)]} />
        <StatTile label={fa ? 'خالص پرداختی' : 'Net Payroll'} value={fmt(totalNet)} sub="× 1,000 T" trend={{ dir: 'up', text: '+2.4% MoM' }} color="#7c3aed" spark={[840, 862, 880, 900, 920, Math.round(totalNet / 1000)]} />
      </div>

      <div className="grid grid-cols-2 gap-4">
        {/* Payment status donut */}
        <Card>
          <CardHeader title={fa ? 'وضعیت پرداخت این دوره' : 'Payment Status This Period'} />
          <div className="p-5">
            <DonutChart segments={[
              { label: fa ? 'پرداخت‌شده' : 'Paid', value: paid, color: '#16a34a' },
              { label: fa ? 'در انتظار' : 'Pending', value: pending, color: '#d97706' },
              { label: fa ? 'به تعویق' : 'Deferred', value: deferred, color: '#dc2626' },
            ]} />
          </div>
        </Card>

        {/* Cross-period bar */}
        <Card>
          <CardHeader title={fa ? 'مقایسه دوره‌ها (هزار تومان)' : 'Period Comparison (×1K T)'} />
          <div className="p-5">
            <BarChart data={periodComparison} color="#7c3aed" />
          </div>
        </Card>
      </div>

      {/* Payroll table */}
      <Card>
        <CardHeader title={`${fa ? 'جزئیات حقوق' : 'Payroll Detail'} — ${period?.month ?? ''} ${period?.year ?? ''}`} subtitle={`${period?.rows.length ?? 0} ${fa ? 'ردیف' : 'rows'}`} />
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr style={{ background: 'var(--soul-elevated)' }}>
                {[fa ? 'کارمند' : 'Employee', fa ? 'دپارتمان' : 'Department', fa ? 'پایه' : 'Base', fa ? 'پاداش' : 'Bonus', fa ? 'کسر' : 'Deduct', fa ? 'خالص' : 'Net', fa ? 'وضعیت' : 'Status'].map(h => (
                  <th key={h} className="px-4 py-2.5 text-left font-medium" style={{ color: 'var(--soul-text-muted)' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {period?.rows.map((row, i) => {
                const emp = employees.find(e => e.id === row.employeeId);
                return (
                  <tr key={row.employeeId} style={{ borderTop: '1px solid var(--soul-border)' }}>
                    <td className="px-4 py-2.5">
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-full flex items-center justify-center text-white font-bold flex-shrink-0" style={{ background: 'var(--soul-primary)', fontSize: '9px' }}>{emp?.avatar ?? '?'}</div>
                        <span style={{ color: 'var(--soul-text)' }}>{emp?.name ?? row.employeeId}</span>
                      </div>
                    </td>
                    <td className="px-4 py-2.5" style={{ color: 'var(--soul-text-muted)' }}>{emp?.department ?? '—'}</td>
                    <td className="px-4 py-2.5" style={{ color: 'var(--soul-text)' }}>{row.baseSalary.toLocaleString()}</td>
                    <td className="px-4 py-2.5" style={{ color: '#16a34a' }}>+{row.bonus.toLocaleString()}</td>
                    <td className="px-4 py-2.5" style={{ color: '#dc2626' }}>-{row.deductions.toLocaleString()}</td>
                    <td className="px-4 py-2.5 font-bold" style={{ color: 'var(--soul-text)' }}>{row.finalAmount.toLocaleString()}</td>
                    <td className="px-4 py-2.5">
                      <Badge text={row.paymentStatus} color={row.paymentStatus === 'Paid' ? 'green' : row.paymentStatus === 'Pending' ? 'amber' : 'red'} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

// ─── Headcount Report ─────────────────────────────────────────────────────────

function HeadcountReport({ fa }: { fa: boolean }) {
  const { employees, departments } = useData();

  // By department + team
  const deptBreakdown = departments.map(dept => {
    const deptEmps = employees.filter(e => e.department === dept.name);
    const teamBreakdown = dept.teams.map(team => ({
      name: team.name,
      nameFa: team.nameFa,
      count: employees.filter(e => e.team === team.name).length,
    }));
    return { dept: dept.name, deptFa: dept.nameFa, total: deptEmps.length, teams: teamBreakdown };
  });

  // Salary distribution buckets
  const salaryBuckets = [
    { label: '< 5M', value: employees.filter(e => e.salary < 5_000_000).length },
    { label: '5–10M', value: employees.filter(e => e.salary >= 5_000_000 && e.salary < 10_000_000).length },
    { label: '10–20M', value: employees.filter(e => e.salary >= 10_000_000 && e.salary < 20_000_000).length },
    { label: '20M+', value: employees.filter(e => e.salary >= 20_000_000).length },
  ];

  // Start date cohorts by year
  const cohorts: Record<string, number> = {};
  employees.forEach(e => {
    const yr = e.startDate.slice(0, 4);
    cohorts[yr] = (cohorts[yr] ?? 0) + 1;
  });
  const cohortData = Object.entries(cohorts).sort(([a], [b]) => a.localeCompare(b)).map(([label, value]) => ({ label, value }));

  // Avg salary per dept
  const avgSalaryByDept = departments.map(dept => {
    const emps = employees.filter(e => e.department === dept.name && e.salary > 0);
    const avg = emps.length > 0 ? Math.round(emps.reduce((s, e) => s + e.salary, 0) / emps.length / 1000) : 0;
    return { label: dept.name, value: avg };
  });
  const maxAvg = Math.max(...avgSalaryByDept.map(d => d.value), 1);

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="grid grid-cols-4 gap-3">
        <StatTile label={fa ? 'کل کارمندان' : 'Total Headcount'} value={employees.length} sub={`${departments.length} ${fa ? 'دپارتمان' : 'departments'}`} color="var(--soul-primary)" spark={[8, 9, 10, 11, 12, employees.length]} />
        <StatTile label={fa ? 'میانگین حقوق (هزار تومان)' : 'Avg Salary (K T)'} value={`${Math.round(employees.filter(e => e.salary > 0).reduce((s, e) => s + e.salary, 0) / Math.max(employees.filter(e => e.salary > 0).length, 1) / 1000)}K`} sub={fa ? 'ناخالص' : 'gross'} color="#7c3aed" spark={[1200, 1250, 1280, 1300, 1320, 1350]} />
        <StatTile label={fa ? 'تعداد تیم‌ها' : 'Total Teams'} value={departments.reduce((s, d) => s + d.teams.length, 0)} sub={fa ? 'در تمام دپارتمان‌ها' : 'across all depts'} color="#d97706" spark={[4, 5, 6, 7, 8, departments.reduce((s, d) => s + d.teams.length, 0)]} />
        <StatTile label={fa ? 'جایگاه‌های پر شده' : 'Filled Positions'} value={employees.filter(e => e.status === 'Active').length} trend={{ dir: 'up', text: '+2 this month' }} color="#16a34a" spark={[9, 10, 11, 11, 12, employees.filter(e => e.status === 'Active').length]} />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <Card>
          <CardHeader title={fa ? 'هرم سازمانی' : 'Org Structure Breakdown'} subtitle={fa ? 'کارمندان به تفکیک دپارتمان و تیم' : 'Employees by department and team'} />
          <div className="divide-y" style={{ borderColor: 'var(--soul-border)' }}>
            {deptBreakdown.map(d => (
              <div key={d.dept} className="px-5 py-3">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-semibold" style={{ color: 'var(--soul-text)' }}>{fa ? d.deptFa : d.dept}</span>
                  <Badge text={`${d.total} ${fa ? 'نفر' : 'people'}`} color="blue" />
                </div>
                {d.teams.map(t => (
                  <div key={t.name} className="flex items-center justify-between py-1 pl-4">
                    <span className="text-xs" style={{ color: 'var(--soul-text-muted)' }}>{fa ? t.nameFa : t.name}</span>
                    <span className="text-xs font-medium" style={{ color: 'var(--soul-text)' }}>{t.count}</span>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <CardHeader title={fa ? 'توزیع حقوق' : 'Salary Distribution'} subtitle={fa ? 'تعداد کارمند در هر بازه حقوقی' : 'Employees per salary bracket'} />
          <div className="p-5">
            <BarChart data={salaryBuckets} color="#7c3aed" />
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <Card>
          <CardHeader title={fa ? 'کارمند به تفکیک سال ورود' : 'Hire Cohorts by Year'} />
          <div className="p-5">
            <BarChart data={cohortData} color="#16a34a" />
          </div>
        </Card>

        <Card>
          <CardHeader title={fa ? 'میانگین حقوق به تفکیک دپارتمان (هزار تومان)' : 'Avg Salary by Department (K T)'} />
          <div className="p-5">
            <HBarChart data={avgSalaryByDept.map(d => ({ label: d.label, value: d.value, max: maxAvg, color: 'var(--soul-primary)' }))} />
          </div>
        </Card>
      </div>

      {/* Full employee list */}
      <Card>
        <CardHeader title={fa ? 'فهرست کارمندان' : 'Full Employee Roster'} subtitle={`${employees.length} ${fa ? 'نفر' : 'employees'}`} />
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr style={{ background: 'var(--soul-elevated)' }}>
                {[fa ? 'نام' : 'Name', fa ? 'جایگاه' : 'Position', fa ? 'دپارتمان' : 'Department', fa ? 'تیم' : 'Team', fa ? 'تاریخ شروع' : 'Start Date', fa ? 'قرارداد' : 'Contract', fa ? 'وضعیت' : 'Status'].map(h => (
                  <th key={h} className="px-4 py-2.5 text-left font-medium" style={{ color: 'var(--soul-text-muted)' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {employees.map((e, i) => (
                <tr key={e.id} style={{ borderTop: '1px solid var(--soul-border)' }}>
                  <td className="px-4 py-2.5">
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 rounded-full flex items-center justify-center text-white font-bold flex-shrink-0" style={{ background: 'linear-gradient(135deg, var(--soul-primary), #7c3aed)', fontSize: '9px' }}>{e.avatar}</div>
                      <span style={{ color: 'var(--soul-text)' }}>{e.name}</span>
                    </div>
                  </td>
                  <td className="px-4 py-2.5" style={{ color: 'var(--soul-text-muted)' }}>{e.positionTitle}</td>
                  <td className="px-4 py-2.5" style={{ color: 'var(--soul-text-muted)' }}>{e.department}</td>
                  <td className="px-4 py-2.5" style={{ color: 'var(--soul-text-muted)' }}>{e.team}</td>
                  <td className="px-4 py-2.5" style={{ color: 'var(--soul-text)' }}>{e.startDate}</td>
                  <td className="px-4 py-2.5">
                    <Badge text={e.contractType} color={e.contractType === 'Full-time' ? 'blue' : e.contractType === 'Part-time' ? 'violet' : 'muted'} />
                  </td>
                  <td className="px-4 py-2.5">
                    <Badge text={e.status} color={e.status === 'Active' ? 'green' : e.status === 'Offboarding' ? 'amber' : 'muted'} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

// ─── Nav sidebar ──────────────────────────────────────────────────────────────

const REPORT_SECTIONS: { id: ReportSection; label: string; labelFa: string; icon: ReactNode }[] = [
  {
    id: 'overview',
    label: 'Overview',
    labelFa: 'نمای کلی',
    icon: <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></svg>,
  },
  {
    id: 'talent',
    label: 'Talent Acquisition',
    labelFa: 'جذب نیرو',
    icon: <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75" /></svg>,
  },
  {
    id: 'hr',
    label: 'HR Operations',
    labelFa: 'عملیات منابع انسانی',
    icon: <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M9 11l3 3L22 4" /><path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11" /></svg>,
  },
  {
    id: 'payroll',
    label: 'Payroll',
    labelFa: 'حقوق و دستمزد',
    icon: <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><line x1="12" y1="1" x2="12" y2="23" /><path d="M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" /></svg>,
  },
  {
    id: 'headcount',
    label: 'Headcount',
    labelFa: 'سرشماری نیرو',
    icon: <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z" /><polyline points="9 22 9 12 15 12 15 22" /></svg>,
  },
];

// ─── Main ─────────────────────────────────────────────────────────────────────

export default function ReportsWorkspace() {
  const { currentUser, language } = useApp();
  const fa = language === 'fa';
  const [activeSection, setActiveSection] = useState<ReportSection>('overview');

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
            {fa ? 'گزارش‌ها فقط برای CEO و HR در دسترس است' : 'Reports are only available to CEO and HR roles'}
          </p>
        </div>
      </div>
    );
  }

  const current = REPORT_SECTIONS.find(s => s.id === activeSection)!;

  return (
    <div className="flex-1 flex min-h-0" style={{ background: 'var(--soul-bg)' }}>
      {/* Reports sidebar */}
      <aside className="w-52 flex-shrink-0 flex flex-col py-4 px-2 overflow-y-auto" style={{ background: 'var(--soul-sidebar)', borderInlineEnd: '1px solid var(--soul-border)' }}>
        <p className="px-3 py-2 text-xs font-medium uppercase tracking-wider" style={{ color: 'var(--soul-text-muted)', fontSize: '10px' }}>
          {fa ? 'گزارش‌ها' : 'Reports'}
        </p>
        {REPORT_SECTIONS.map(sec => (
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
            <p className="text-xs font-medium" style={{ color: 'var(--soul-text)' }}>{fa ? 'داده‌های زنده' : 'Live Data'}</p>
            <div className="flex items-center gap-1 mt-1">
              <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: '#16a34a' }} />
              <span className="text-xs" style={{ color: '#16a34a' }}>{fa ? 'به‌روز' : 'Real-time sync'}</span>
            </div>
          </div>
        </div>
      </aside>

      {/* Content area */}
      <main className="flex-1 overflow-y-auto">
        {/* Header */}
        <div className="px-6 pt-6 pb-4" style={{ borderBottom: '1px solid var(--soul-border)' }}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: 'var(--soul-primary-subtle)', color: 'var(--soul-primary)' }}>
                {current.icon}
              </div>
              <div>
                <h1 className="text-lg font-bold" style={{ color: 'var(--soul-text)' }}>{fa ? current.labelFa : current.label}</h1>
                <p className="text-xs" style={{ color: 'var(--soul-text-muted)' }}>
                  {fa ? 'تحلیل زنده از داده‌های سیستم' : 'Live analytics from system data'} · {new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
                </p>
              </div>
            </div>
            <button
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-all"
              style={{ background: 'var(--soul-elevated)', color: 'var(--soul-text)' }}
              onClick={() => {}}
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4" /><polyline points="7 10 12 15 17 10" /><line x1="12" y1="15" x2="12" y2="3" />
              </svg>
              {fa ? 'خروجی CSV' : 'Export CSV'}
            </button>
          </div>
        </div>

        <div className="p-6">
          {activeSection === 'overview' && <OverviewReport fa={fa} />}
          {activeSection === 'talent' && <TalentReport fa={fa} />}
          {activeSection === 'hr' && <HRReport fa={fa} />}
          {activeSection === 'payroll' && <PayrollReport fa={fa} />}
          {activeSection === 'headcount' && <HeadcountReport fa={fa} />}
        </div>
      </main>
    </div>
  );
}
