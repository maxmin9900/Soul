import { useState, useCallback } from 'react';
import { useApp } from '../context/AppContext';

// ─── Types ───────────────────────────────────────────────────────────────────

type ActionStatus = 'Not Started' | 'In Progress' | 'Done';

interface Dimension {
  id: string;
  name: string;
  nameFa: string;
  score: number;
  description: string;
  descriptionFa: string;
  kpis: KPIItem[];
  evidence: EvidenceItem[];
}

interface KPIItem {
  name: string;
  nameFa: string;
  value: string;
  trend: 'up' | 'down' | 'flat';
}

interface EvidenceItem {
  label: string;
  labelFa: string;
  value: boolean | string;
  type: 'bool' | 'text' | 'percent';
}

interface Action {
  id: string;
  dimensionId: string;
  gap: string;
  gapFa: string;
  recommendation: string;
  recommendationFa: string;
  action: string;
  actionFa: string;
  owner: string;
  ownerFa: string;
  deadline: string;
  status: ActionStatus;
  measurement: string;
  measurementFa: string;
}

interface ProcessRecord {
  name: string;
  nameFa: string;
  policyExists: boolean;
  documented: boolean;
  executed: boolean;
  owner: string;
  frequency: string;
  lastExecution: string;
  coverage: string;
  compliance: string;
  effectiveness: string;
}

// ─── Seed Data ────────────────────────────────────────────────────────────────

const INIT_DIMENSIONS: Dimension[] = [
  {
    id: 'strategy', name: 'Strategy', nameFa: 'استراتژی', score: 72,
    description: 'HR strategy alignment and organizational planning',
    descriptionFa: 'همسویی استراتژی HR با اهداف سازمانی',
    kpis: [
      { name: 'HR Plan Coverage', nameFa: 'پوشش برنامه HR', value: '78%', trend: 'up' },
      { name: 'Budget Utilization', nameFa: 'مصرف بودجه', value: '83%', trend: 'flat' },
    ],
    evidence: [
      { label: 'Policy Exists', labelFa: 'خط‌مشی موجود', value: true, type: 'bool' },
      { label: 'Process Documented', labelFa: 'مستند شده', value: true, type: 'bool' },
      { label: 'Owner Assigned', labelFa: 'مالک تعیین شده', value: true, type: 'bool' },
      { label: 'Frequency', labelFa: 'دوره‌ای', value: 'Annual', type: 'text' },
      { label: 'Effectiveness', labelFa: 'اثربخشی', value: '72%', type: 'percent' },
    ],
  },
  {
    id: 'structure', name: 'Structure', nameFa: 'ساختار', score: 81,
    description: 'Organizational structure design and efficiency',
    descriptionFa: 'طراحی و کارایی ساختار سازمانی',
    kpis: [
      { name: 'Span of Control', nameFa: 'دامنه کنترل', value: '1:7', trend: 'flat' },
      { name: 'Org Chart Accuracy', nameFa: 'دقت چارت سازمانی', value: '94%', trend: 'up' },
    ],
    evidence: [
      { label: 'Policy Exists', labelFa: 'خط‌مشی موجود', value: true, type: 'bool' },
      { label: 'Process Documented', labelFa: 'مستند شده', value: true, type: 'bool' },
      { label: 'Owner Assigned', labelFa: 'مالک تعیین شده', value: true, type: 'bool' },
      { label: 'Frequency', labelFa: 'دوره‌ای', value: 'Quarterly', type: 'text' },
      { label: 'Effectiveness', labelFa: 'اثربخشی', value: '81%', type: 'percent' },
    ],
  },
  {
    id: 'recruitment', name: 'Recruitment', nameFa: 'جذب', score: 64,
    description: 'Talent acquisition and hiring pipeline maturity',
    descriptionFa: 'بلوغ فرآیند جذب و استخدام',
    kpis: [
      { name: 'Time to Hire', nameFa: 'زمان استخدام', value: '31 days', trend: 'down' },
      { name: 'Offer Accept Rate', nameFa: 'نرخ قبول پیشنهاد', value: '74%', trend: 'flat' },
      { name: 'Quality of Hire', nameFa: 'کیفیت استخدام', value: '62%', trend: 'up' },
    ],
    evidence: [
      { label: 'Policy Exists', labelFa: 'خط‌مشی موجود', value: true, type: 'bool' },
      { label: 'Process Documented', labelFa: 'مستند شده', value: false, type: 'bool' },
      { label: 'Owner Assigned', labelFa: 'مالک تعیین شده', value: true, type: 'bool' },
      { label: 'Frequency', labelFa: 'دوره‌ای', value: 'On-demand', type: 'text' },
      { label: 'Effectiveness', labelFa: 'اثربخشی', value: '64%', type: 'percent' },
    ],
  },
  {
    id: 'onboarding', name: 'Onboarding', nameFa: 'ورود به سازمان', score: 88,
    description: 'New employee onboarding process quality',
    descriptionFa: 'کیفیت فرآیند پذیرش کارمند جدید',
    kpis: [
      { name: 'Onboarding Satisfaction', nameFa: 'رضایت از آموزش', value: '91%', trend: 'up' },
      { name: 'Day-30 Retention', nameFa: 'ماندگاری روز ۳۰', value: '97%', trend: 'flat' },
    ],
    evidence: [
      { label: 'Policy Exists', labelFa: 'خط‌مشی موجود', value: true, type: 'bool' },
      { label: 'Process Documented', labelFa: 'مستند شده', value: true, type: 'bool' },
      { label: 'Owner Assigned', labelFa: 'مالک تعیین شده', value: true, type: 'bool' },
      { label: 'Frequency', labelFa: 'دوره‌ای', value: 'Per hire', type: 'text' },
      { label: 'Effectiveness', labelFa: 'اثربخشی', value: '88%', type: 'percent' },
    ],
  },
  {
    id: 'performance', name: 'Performance', nameFa: 'عملکرد', score: 51,
    description: 'Performance management and evaluation systems',
    descriptionFa: 'سیستم‌های مدیریت و ارزیابی عملکرد',
    kpis: [
      { name: 'Review Completion', nameFa: 'تکمیل ارزیابی', value: '61%', trend: 'down' },
      { name: 'Goal Achievement', nameFa: 'دستیابی به اهداف', value: '54%', trend: 'down' },
      { name: 'Calibration Done', nameFa: 'کالیبراسیون انجام شده', value: '40%', trend: 'down' },
    ],
    evidence: [
      { label: 'Policy Exists', labelFa: 'خط‌مشی موجود', value: true, type: 'bool' },
      { label: 'Process Documented', labelFa: 'مستند شده', value: false, type: 'bool' },
      { label: 'Owner Assigned', labelFa: 'مالک تعیین شده', value: false, type: 'bool' },
      { label: 'Frequency', labelFa: 'دوره‌ای', value: 'Annual', type: 'text' },
      { label: 'Effectiveness', labelFa: 'اثربخشی', value: '51%', type: 'percent' },
    ],
  },
  {
    id: 'learning', name: 'Learning', nameFa: 'یادگیری', score: 43,
    description: 'Learning & development capability and effectiveness',
    descriptionFa: 'ظرفیت و اثربخشی یادگیری و توسعه',
    kpis: [
      { name: 'Training Effectiveness', nameFa: 'اثربخشی آموزش', value: '42%', trend: 'down' },
      { name: 'Training Hours/Employee', nameFa: 'ساعت آموزش/نفر', value: '14h', trend: 'flat' },
    ],
    evidence: [
      { label: 'Policy Exists', labelFa: 'خط‌مشی موجود', value: false, type: 'bool' },
      { label: 'Process Documented', labelFa: 'مستند شده', value: false, type: 'bool' },
      { label: 'Owner Assigned', labelFa: 'مالک تعیین شده', value: true, type: 'bool' },
      { label: 'Frequency', labelFa: 'دوره‌ای', value: 'Ad hoc', type: 'text' },
      { label: 'Effectiveness', labelFa: 'اثربخشی', value: '43%', type: 'percent' },
    ],
  },
  {
    id: 'compensation', name: 'Compensation', nameFa: 'جبران خدمت', score: 70,
    description: 'Compensation structure, equity, and benefits',
    descriptionFa: 'ساختار حقوق، عدالت و مزایا',
    kpis: [
      { name: 'Pay Equity Score', nameFa: 'امتیاز برابری حقوق', value: '73%', trend: 'up' },
      { name: 'Benefits Utilization', nameFa: 'استفاده از مزایا', value: '67%', trend: 'flat' },
    ],
    evidence: [
      { label: 'Policy Exists', labelFa: 'خط‌مشی موجود', value: true, type: 'bool' },
      { label: 'Process Documented', labelFa: 'مستند شده', value: true, type: 'bool' },
      { label: 'Owner Assigned', labelFa: 'مالک تعیین شده', value: true, type: 'bool' },
      { label: 'Frequency', labelFa: 'دوره‌ای', value: 'Annual', type: 'text' },
      { label: 'Effectiveness', labelFa: 'اثربخشی', value: '70%', type: 'percent' },
    ],
  },
  {
    id: 'retention', name: 'Retention', nameFa: 'نگهداشت', score: 58,
    description: 'Employee retention strategies and engagement',
    descriptionFa: 'استراتژی‌های نگهداشت و تعلق سازمانی',
    kpis: [
      { name: 'Voluntary Turnover', nameFa: 'ترک داوطلبانه', value: '18%', trend: 'up' },
      { name: 'Engagement Score', nameFa: 'نمره تعلق', value: '61%', trend: 'down' },
    ],
    evidence: [
      { label: 'Policy Exists', labelFa: 'خط‌مشی موجود', value: true, type: 'bool' },
      { label: 'Process Documented', labelFa: 'مستند شده', value: false, type: 'bool' },
      { label: 'Owner Assigned', labelFa: 'مالک تعیین شده', value: true, type: 'bool' },
      { label: 'Frequency', labelFa: 'دوره‌ای', value: 'Bi-annual', type: 'text' },
      { label: 'Effectiveness', labelFa: 'اثربخشی', value: '58%', type: 'percent' },
    ],
  },
  {
    id: 'analytics', name: 'HR Analytics', nameFa: 'تحلیل HR', score: 36,
    description: 'Data-driven HR decision making capability',
    descriptionFa: 'ظرفیت تصمیم‌گیری داده‌محور در HR',
    kpis: [
      { name: 'Data Coverage', nameFa: 'پوشش داده', value: '34%', trend: 'flat' },
      { name: 'Report Frequency', nameFa: 'دفعات گزارش', value: 'Monthly', trend: 'flat' },
    ],
    evidence: [
      { label: 'Policy Exists', labelFa: 'خط‌مشی موجود', value: false, type: 'bool' },
      { label: 'Process Documented', labelFa: 'مستند شده', value: false, type: 'bool' },
      { label: 'Owner Assigned', labelFa: 'مالک تعیین شده', value: false, type: 'bool' },
      { label: 'Frequency', labelFa: 'دوره‌ای', value: 'Ad hoc', type: 'text' },
      { label: 'Effectiveness', labelFa: 'اثربخشی', value: '36%', type: 'percent' },
    ],
  },
];

const INIT_ACTIONS: Action[] = [
  {
    id: 'a1', dimensionId: 'performance',
    gap: 'Performance Management', gapFa: 'مدیریت عملکرد',
    recommendation: 'Implement structured quarterly OKR review cycles across all teams',
    recommendationFa: 'پیاده‌سازی چرخه‌های بررسی OKR فصلی در تمام تیم‌ها',
    action: 'Define OKR framework, train all managers, run pilot in Q4',
    actionFa: 'تعریف چارچوب OKR، آموزش مدیران، پایلوت در فصل چهارم',
    owner: 'HR Manager', ownerFa: 'مدیر منابع انسانی',
    deadline: '2026-12-01', status: 'In Progress',
    measurement: 'Review Completion ≥ 85%', measurementFa: 'تکمیل ارزیابی ≥ ۸۵٪',
  },
  {
    id: 'a2', dimensionId: 'analytics',
    gap: 'HR Analytics', gapFa: 'تحلیل HR',
    recommendation: 'Deploy an integrated people analytics dashboard with live KPIs',
    recommendationFa: 'راه‌اندازی داشبورد تحلیل نیروی انسانی با KPI‌های زنده',
    action: 'Integrate HRIS data sources, build KPI views, schedule monthly reviews',
    actionFa: 'یکپارچه‌سازی منابع داده HRIS، ساخت نماهای KPI، برنامه‌ریزی بررسی ماهانه',
    owner: 'CEO', ownerFa: 'مدیرعامل',
    deadline: '2027-01-15', status: 'Not Started',
    measurement: 'Data Coverage ≥ 70%', measurementFa: 'پوشش داده ≥ ۷۰٪',
  },
  {
    id: 'a3', dimensionId: 'learning',
    gap: 'Learning Effectiveness', gapFa: 'اثربخشی یادگیری',
    recommendation: 'Launch a structured LMS platform for all functions',
    recommendationFa: 'راه‌اندازی پلتفرم LMS ساختاریافته برای تمام واحدها',
    action: 'Evaluate LMS vendors, sign contract, pilot with Engineering dept',
    actionFa: 'ارزیابی فروشندگان LMS، عقد قرارداد، پایلوت با واحد مهندسی',
    owner: 'HR', ownerFa: 'منابع انسانی',
    deadline: '2026-11-01', status: 'Not Started',
    measurement: 'Training Effectiveness ≥ 65%', measurementFa: 'اثربخشی آموزش ≥ ۶۵٪',
  },
  {
    id: 'a4', dimensionId: 'retention',
    gap: 'Employee Retention', gapFa: 'نگهداشت کارکنان',
    recommendation: 'Introduce formal stay interview program for senior staff',
    recommendationFa: 'راه‌اندازی برنامه رسمی مصاحبه‌های ماندن برای کارمندان ارشد',
    action: 'Design interview template, schedule quarterly sessions with managers',
    actionFa: 'طراحی قالب مصاحبه، برنامه‌ریزی جلسات فصلی با مدیران',
    owner: 'HR Manager', ownerFa: 'مدیر منابع انسانی',
    deadline: '2026-10-30', status: 'In Progress',
    measurement: 'Turnover < 12%', measurementFa: 'ترک < ۱۲٪',
  },
  {
    id: 'a5', dimensionId: 'recruitment',
    gap: 'Recruitment Process', gapFa: 'فرآیند جذب',
    recommendation: 'Document recruitment SOP and implement structured interviewing',
    recommendationFa: 'مستندسازی SOP جذب و پیاده‌سازی مصاحبه ساختاریافته',
    action: 'Create interview scorecards, train hiring managers on structured interviews',
    actionFa: 'ایجاد کارت‌های امتیاز مصاحبه، آموزش مدیران استخدام',
    owner: 'Talent Acquisition', ownerFa: 'جذب استعداد',
    deadline: '2026-10-15', status: 'Done',
    measurement: 'Quality of Hire ≥ 80%', measurementFa: 'کیفیت استخدام ≥ ۸۰٪',
  },
];

const INIT_PROCESSES: ProcessRecord[] = [
  { name: 'Recruitment', nameFa: 'جذب', policyExists: true, documented: false, executed: true, owner: 'TA Lead', frequency: 'On-demand', lastExecution: '2026-09-01', coverage: '100%', compliance: '64%', effectiveness: '62%' },
  { name: 'Onboarding', nameFa: 'ورود', policyExists: true, documented: true, executed: true, owner: 'HR Manager', frequency: 'Per hire', lastExecution: '2026-09-05', coverage: '100%', compliance: '92%', effectiveness: '88%' },
  { name: 'Performance', nameFa: 'عملکرد', policyExists: true, documented: false, executed: false, owner: 'Unassigned', frequency: 'Annual', lastExecution: '2025-12-15', coverage: '61%', compliance: '51%', effectiveness: '48%' },
  { name: 'Learning', nameFa: 'یادگیری', policyExists: false, documented: false, executed: true, owner: 'HR Generalist', frequency: 'Ad hoc', lastExecution: '2026-07-10', coverage: '43%', compliance: '38%', effectiveness: '42%' },
  { name: 'Career Dev.', nameFa: 'توسعه شغلی', policyExists: false, documented: false, executed: false, owner: 'Unassigned', frequency: 'None', lastExecution: '—', coverage: '0%', compliance: '0%', effectiveness: '0%' },
  { name: 'Compensation', nameFa: 'جبران خدمت', policyExists: true, documented: true, executed: true, owner: 'CFO', frequency: 'Annual', lastExecution: '2026-01-01', coverage: '100%', compliance: '85%', effectiveness: '70%' },
  { name: 'Engagement', nameFa: 'تعلق', policyExists: true, documented: false, executed: true, owner: 'HR Manager', frequency: 'Bi-annual', lastExecution: '2026-06-01', coverage: '78%', compliance: '61%', effectiveness: '58%' },
  { name: 'Retention', nameFa: 'نگهداشت', policyExists: true, documented: false, executed: false, owner: 'HR Manager', frequency: 'Ad hoc', lastExecution: '2026-03-01', coverage: '40%', compliance: '35%', effectiveness: '30%' },
  { name: 'Exit', nameFa: 'خروج', policyExists: true, documented: true, executed: true, owner: 'HR Admin', frequency: 'Per exit', lastExecution: '2026-08-20', coverage: '100%', compliance: '88%', effectiveness: '75%' },
];

const OVERALL_LEVEL = 7;
const TARGET_LEVEL = 8;
const AI_INSIGHT = {
  en: "The biggest bottleneck in your HR is Performance Management — not Recruitment. Fixing Performance first will unlock compounding gains in Retention and HR Analytics.",
  fa: "بزرگترین گلوگاه HR سازمان، Performance Management است؛ نه Recruitment. رفع این ضعف اثر مضاعف بر Retention و HR Analytics خواهد داشت.",
};

// ─── Helpers ─────────────────────────────────────────────────────────────────

function scoreColor(score: number): string {
  if (score >= 75) return '#22c55e';
  if (score >= 55) return '#f59e0b';
  return '#ef4444';
}

function scoreLabel(score: number): string {
  if (score >= 75) return 'Strong';
  if (score >= 55) return 'Developing';
  return 'Critical';
}

function scoreLabelFa(score: number): string {
  if (score >= 75) return 'قوی';
  if (score >= 55) return 'در حال توسعه';
  return 'بحرانی';
}

function levelFromScore(score: number): number {
  return Math.round((score / 100) * 10);
}

// ─── Small UI components ─────────────────────────────────────────────────────

function ScorePill({ score }: { score: number }) {
  const c = scoreColor(score);
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 4,
      background: `${c}18`, color: c,
      borderRadius: 6, padding: '2px 8px', fontSize: 12, fontWeight: 700, letterSpacing: 0.4,
    }}>
      {score}%
    </span>
  );
}

function StatusBadge({ status }: { status: ActionStatus }) {
  const map: Record<ActionStatus, { bg: string; color: string }> = {
    'Not Started': { bg: 'var(--soul-border)', color: 'var(--soul-text-muted)' },
    'In Progress': { bg: '#f59e0b18', color: '#f59e0b' },
    'Done': { bg: '#22c55e18', color: '#22c55e' },
  };
  const s = map[status];
  return (
    <span style={{
      background: s.bg, color: s.color,
      borderRadius: 6, padding: '3px 10px', fontSize: 11, fontWeight: 700, letterSpacing: 0.3,
      whiteSpace: 'nowrap',
    }}>{status}</span>
  );
}

function BoolChip({ value }: { value: boolean }) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: value ? '#22c55e' : '#ef4444', fontSize: 12, fontWeight: 600 }}>
      {value ? (
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
          <circle cx="7" cy="7" r="7" fill="#22c55e22"/>
          <path d="M4 7l2 2 4-4" stroke="#22c55e" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      ) : (
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
          <circle cx="7" cy="7" r="7" fill="#ef444422"/>
          <path d="M5 5l4 4M9 5l-4 4" stroke="#ef4444" strokeWidth="1.5" strokeLinecap="round"/>
        </svg>
      )}
      {value ? 'Yes' : 'No'}
    </span>
  );
}

function TrendIcon({ trend }: { trend: 'up' | 'down' | 'flat' }) {
  if (trend === 'up') return <span style={{ color: '#22c55e', fontSize: 13 }}>↑</span>;
  if (trend === 'down') return <span style={{ color: '#ef4444', fontSize: 13 }}>↓</span>;
  return <span style={{ color: 'var(--soul-text-muted)', fontSize: 13 }}>—</span>;
}

function ScoreBar({ score, height = 6 }: { score: number; height?: number }) {
  const c = scoreColor(score);
  return (
    <div style={{ width: '100%', height, borderRadius: height, background: 'var(--soul-border)', overflow: 'hidden', flexShrink: 0 }}>
      <div style={{ width: `${score}%`, height: '100%', borderRadius: height, background: c, transition: 'width 0.6s ease' }} />
    </div>
  );
}

// ─── Tab: Maturity Report ─────────────────────────────────────────────────────

function MaturityReport({
  dimensions, actions, onDimensionClick, language,
}: {
  dimensions: Dimension[];
  actions: Action[];
  onDimensionClick: (d: Dimension) => void;
  language: 'en' | 'fa';
}) {
  const overall = Math.round(dimensions.reduce((s, d) => s + d.score, 0) / dimensions.length);
  const topGaps = [...dimensions].sort((a, b) => a.score - b.score).slice(0, 3);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>

      {/* Overall Maturity Card */}
      <div style={{
        background: 'var(--soul-card)', border: '1px solid var(--soul-border)',
        borderRadius: 16, padding: '24px 28px',
        display: 'flex', alignItems: 'center', gap: 32, flexWrap: 'wrap',
      }}>
        <div style={{ position: 'relative', flexShrink: 0 }}>
          <svg width={100} height={100} viewBox="0 0 100 100">
            <circle cx="50" cy="50" r="42" fill="none" stroke="var(--soul-border)" strokeWidth="9"/>
            <circle cx="50" cy="50" r="42" fill="none"
              stroke="var(--soul-primary)" strokeWidth="9"
              strokeDasharray={`${2 * Math.PI * 42 * OVERALL_LEVEL / 10} ${2 * Math.PI * 42}`}
              strokeLinecap="round"
              transform="rotate(-90 50 50)"
            />
          </svg>
          <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
            <span style={{ fontSize: 26, fontWeight: 800, color: 'var(--soul-primary)', lineHeight: 1 }}>{OVERALL_LEVEL}</span>
            <span style={{ fontSize: 10, color: 'var(--soul-text-muted)', fontWeight: 600 }}>/ 10</span>
          </div>
        </div>

        <div style={{ flex: 1, minWidth: 200 }}>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, marginBottom: 8 }}>
            <span style={{ fontSize: 20, fontWeight: 800, color: 'var(--soul-text)' }}>
              {language === 'fa' ? 'بلوغ کلی سازمان' : 'Overall HR Maturity'}
            </span>
            <span style={{ fontSize: 12, fontWeight: 600, background: 'var(--soul-primary)', color: '#fff', borderRadius: 20, padding: '2px 12px' }}>
              {language === 'fa' ? `سطح ${OVERALL_LEVEL}` : `Level ${OVERALL_LEVEL}`}
            </span>
          </div>
          <ScoreBar score={overall} height={10} />
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 6 }}>
            <span style={{ fontSize: 12, color: 'var(--soul-text-muted)' }}>
              {language === 'fa' ? `میانگین: ${overall}٪` : `Average: ${overall}%`}
            </span>
            <span style={{ fontSize: 12, color: '#f59e0b', fontWeight: 600 }}>
              {language === 'fa'
                ? `هدف: سطح ${TARGET_LEVEL} — فاصله: ${TARGET_LEVEL - OVERALL_LEVEL} سطح`
                : `Target: Level ${TARGET_LEVEL} — Gap: ${TARGET_LEVEL - OVERALL_LEVEL} level`}
            </span>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 20 }}>
          {[
            { label: language === 'fa' ? 'قوی' : 'Strong', count: dimensions.filter(d => d.score >= 75).length, color: '#22c55e' },
            { label: language === 'fa' ? 'در توسعه' : 'Developing', count: dimensions.filter(d => d.score >= 55 && d.score < 75).length, color: '#f59e0b' },
            { label: language === 'fa' ? 'بحرانی' : 'Critical', count: dimensions.filter(d => d.score < 55).length, color: '#ef4444' },
          ].map(s => (
            <div key={s.label} style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 28, fontWeight: 800, color: s.color }}>{s.count}</div>
              <div style={{ fontSize: 11, color: 'var(--soul-text-muted)', fontWeight: 500 }}>{s.label}</div>
            </div>
          ))}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
        {/* Dimension Scores */}
        <div style={{ background: 'var(--soul-card)', border: '1px solid var(--soul-border)', borderRadius: 16, padding: '20px 24px' }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--soul-text-muted)', letterSpacing: 0.8, textTransform: 'uppercase', marginBottom: 18 }}>
            {language === 'fa' ? 'نمره ابعاد' : 'Dimension Scores'}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {[...dimensions].sort((a, b) => b.score - a.score).map(d => (
              <button
                key={d.id}
                onClick={() => onDimensionClick(d)}
                style={{
                  display: 'flex', alignItems: 'center', gap: 12,
                  background: 'none', border: 'none', cursor: 'pointer',
                  padding: '8px 10px', borderRadius: 10, textAlign: 'left',
                  transition: 'background 0.15s',
                }}
                onMouseEnter={e => (e.currentTarget.style.background = 'var(--soul-elevated)')}
                onMouseLeave={e => (e.currentTarget.style.background = 'none')}
              >
                <span style={{ width: 108, fontSize: 13, fontWeight: 600, color: 'var(--soul-text)', flexShrink: 0, textAlign: 'left' }}>
                  {language === 'fa' ? d.nameFa : d.name}
                </span>
                <div style={{ flex: 1 }}>
                  <ScoreBar score={d.score} height={6} />
                </div>
                <ScorePill score={d.score} />
                <svg width="12" height="12" fill="none" style={{ color: 'var(--soul-text-muted)', flexShrink: 0 }}>
                  <path d="M4.5 3L7.5 6L4.5 9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </button>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* Top Gaps */}
          <div style={{ background: 'var(--soul-card)', border: '1px solid var(--soul-border)', borderRadius: 16, padding: '20px 24px' }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--soul-text-muted)', letterSpacing: 0.8, textTransform: 'uppercase', marginBottom: 16 }}>
              {language === 'fa' ? 'شکاف‌های اصلی' : 'Top Gaps'}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {topGaps.map((d, i) => (
                <div key={d.id} style={{
                  display: 'flex', alignItems: 'center', gap: 12,
                  padding: '10px 14px', borderRadius: 10,
                  background: 'var(--soul-elevated)',
                  border: `1px solid ${scoreColor(d.score)}30`,
                }}>
                  <span style={{
                    width: 24, height: 24, borderRadius: '50%',
                    background: scoreColor(d.score), color: '#fff',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: 11, fontWeight: 800, flexShrink: 0,
                  }}>{i + 1}</span>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--soul-text)' }}>
                      {language === 'fa' ? d.nameFa : d.name}
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--soul-text-muted)' }}>
                      {language === 'fa' ? scoreLabelFa(d.score) : scoreLabel(d.score)} · {80 - d.score}pt {language === 'fa' ? 'تا L8' : 'to L8'}
                    </div>
                  </div>
                  <ScorePill score={d.score} />
                </div>
              ))}
            </div>
          </div>

          {/* KPIs */}
          <div style={{ background: 'var(--soul-card)', border: '1px solid var(--soul-border)', borderRadius: 16, padding: '20px 24px' }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--soul-text-muted)', letterSpacing: 0.8, textTransform: 'uppercase', marginBottom: 16 }}>
              {language === 'fa' ? 'شاخص‌های کلیدی' : 'Key KPIs'}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              {[
                { name: 'Review Completion', nameFa: 'تکمیل ارزیابی', value: '61%', color: '#f59e0b' },
                { name: 'Goal Achievement', nameFa: 'دستیابی اهداف', value: '54%', color: '#ef4444' },
                { name: 'Training Effectiveness', nameFa: 'اثربخشی آموزش', value: '42%', color: '#ef4444' },
                { name: 'Voluntary Turnover', nameFa: 'ترک داوطلبانه', value: '18%', color: '#f59e0b' },
                { name: 'Time to Productivity', nameFa: 'زمان تا بهره‌وری', value: '74d', color: '#f59e0b' },
                { name: 'Engagement Score', nameFa: 'نمره تعلق', value: '61%', color: '#f59e0b' },
              ].map(k => (
                <div key={k.name} style={{ padding: '10px 12px', borderRadius: 10, background: 'var(--soul-elevated)' }}>
                  <div style={{ fontSize: 18, fontWeight: 800, color: k.color }}>{k.value}</div>
                  <div style={{ fontSize: 11, color: 'var(--soul-text-muted)', marginTop: 2 }}>
                    {language === 'fa' ? k.nameFa : k.name}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* AI Insight */}
      <div style={{
        background: 'linear-gradient(135deg, var(--soul-primary)18, var(--soul-primary)08)',
        border: '1px solid var(--soul-primary)40',
        borderRadius: 16, padding: '20px 24px',
        display: 'flex', gap: 16, alignItems: 'flex-start',
      }}>
        <div style={{ width: 36, height: 36, borderRadius: 10, background: 'var(--soul-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
          <svg width="18" height="18" fill="none" viewBox="0 0 18 18">
            <path d="M9 2a5 5 0 00-3 9v2h6v-2a5 5 0 00-3-9z" stroke="#fff" strokeWidth="1.5" strokeLinejoin="round"/>
            <path d="M6 16h6" stroke="#fff" strokeWidth="1.5" strokeLinecap="round"/>
          </svg>
        </div>
        <div>
          <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--soul-primary)', letterSpacing: 0.8, textTransform: 'uppercase', marginBottom: 8 }}>
            SOUL AI Insight
          </div>
          <div style={{ fontSize: 14, color: 'var(--soul-text)', lineHeight: 1.7, direction: language === 'fa' ? 'rtl' : 'ltr' }}>
            {language === 'fa' ? AI_INSIGHT.fa : AI_INSIGHT.en}
          </div>
        </div>
      </div>

      {/* Actions table */}
      <div style={{ background: 'var(--soul-card)', border: '1px solid var(--soul-border)', borderRadius: 16, overflow: 'hidden' }}>
        <div style={{ padding: '16px 24px', borderBottom: '1px solid var(--soul-border)' }}>
          <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--soul-text-muted)', letterSpacing: 0.8, textTransform: 'uppercase' }}>
            {language === 'fa' ? 'اقدامات پیشنهادی' : 'Recommended Actions'}
          </span>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ background: 'var(--soul-elevated)' }}>
                {[
                  language === 'fa' ? 'شکاف' : 'Gap',
                  language === 'fa' ? 'توصیه' : 'Recommendation',
                  language === 'fa' ? 'مالک' : 'Owner',
                  language === 'fa' ? 'ددلاین' : 'Deadline',
                  language === 'fa' ? 'وضعیت' : 'Status',
                  language === 'fa' ? 'معیار سنجش' : 'Measurement',
                ].map((h, i) => (
                  <th key={i} style={{ padding: '10px 16px', textAlign: 'left', fontWeight: 700, color: 'var(--soul-text-muted)', fontSize: 11, letterSpacing: 0.4, whiteSpace: 'nowrap' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {actions.map((a, i) => (
                <tr key={a.id} style={{ borderTop: '1px solid var(--soul-border)', background: i % 2 === 0 ? 'transparent' : 'var(--soul-elevated)' }}>
                  <td style={{ padding: '12px 16px', fontWeight: 600, color: 'var(--soul-text)', whiteSpace: 'nowrap' }}>
                    {language === 'fa' ? a.gapFa : a.gap}
                  </td>
                  <td style={{ padding: '12px 16px', color: 'var(--soul-text-muted)', maxWidth: 260 }}>
                    {language === 'fa' ? a.recommendationFa : a.recommendation}
                  </td>
                  <td style={{ padding: '12px 16px', fontWeight: 600, color: 'var(--soul-text)', whiteSpace: 'nowrap' }}>
                    {language === 'fa' ? a.ownerFa : a.owner}
                  </td>
                  <td style={{ padding: '12px 16px', color: 'var(--soul-text-muted)', whiteSpace: 'nowrap', fontFamily: 'monospace', fontSize: 12 }}>
                    {a.deadline}
                  </td>
                  <td style={{ padding: '12px 16px' }}>
                    <StatusBadge status={a.status} />
                  </td>
                  <td style={{ padding: '12px 16px', color: 'var(--soul-text-muted)', fontSize: 12 }}>
                    {language === 'fa' ? a.measurementFa : a.measurement}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ─── Dimension Detail ─────────────────────────────────────────────────────────

function DimensionDetail({ dimension, actions, onBack, language }: {
  dimension: Dimension;
  actions: Action[];
  onBack: () => void;
  language: 'en' | 'fa';
}) {
  const related = actions.filter(a => a.dimensionId === dimension.id);
  const c = scoreColor(dimension.score);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
        <button onClick={onBack} style={{
          background: 'var(--soul-elevated)', border: '1px solid var(--soul-border)',
          borderRadius: 8, padding: '6px 12px', cursor: 'pointer', color: 'var(--soul-text)',
          display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 600,
        }}>
          <svg width="14" height="14" fill="none"><path d="M9 3L5 7l4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
          {language === 'fa' ? 'بازگشت' : 'Back'}
        </button>
        <div style={{
          flex: 1, background: 'var(--soul-card)', border: `1px solid ${c}40`,
          borderRadius: 14, padding: '16px 22px',
          display: 'flex', alignItems: 'center', gap: 18,
        }}>
          <div style={{ width: 52, height: 52, borderRadius: 12, background: `${c}18`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <span style={{ fontSize: 22, fontWeight: 800, color: c }}>{dimension.score}</span>
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 18, fontWeight: 800, color: 'var(--soul-text)', marginBottom: 4 }}>
              {language === 'fa' ? dimension.nameFa : dimension.name}
            </div>
            <div style={{ fontSize: 13, color: 'var(--soul-text-muted)' }}>
              {language === 'fa' ? dimension.descriptionFa : dimension.description}
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <ScorePill score={dimension.score} />
            <div style={{ fontSize: 11, color: 'var(--soul-text-muted)', marginTop: 4 }}>
              {language === 'fa' ? `سطح ${levelFromScore(dimension.score)}` : `Level ${levelFromScore(dimension.score)}`}
            </div>
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
        <div style={{ background: 'var(--soul-card)', border: '1px solid var(--soul-border)', borderRadius: 14, padding: '20px 22px' }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--soul-text-muted)', letterSpacing: 0.8, textTransform: 'uppercase', marginBottom: 16 }}>
            {language === 'fa' ? 'شواهد فرآیندی' : 'Process Evidence'}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {dimension.evidence.map((e, i) => (
              <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
                <span style={{ fontSize: 13, color: 'var(--soul-text-muted)' }}>{language === 'fa' ? e.labelFa : e.label}</span>
                {e.type === 'bool'
                  ? <BoolChip value={e.value as boolean} />
                  : <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--soul-text)' }}>{e.value as string}</span>}
              </div>
            ))}
          </div>
        </div>

        <div style={{ background: 'var(--soul-card)', border: '1px solid var(--soul-border)', borderRadius: 14, padding: '20px 22px' }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--soul-text-muted)', letterSpacing: 0.8, textTransform: 'uppercase', marginBottom: 16 }}>
            {language === 'fa' ? 'شاخص‌های کلیدی' : 'Key Metrics'}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {dimension.kpis.map((k, i) => (
              <div key={i} style={{
                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                padding: '12px 14px', borderRadius: 10, background: 'var(--soul-elevated)',
              }}>
                <span style={{ fontSize: 13, color: 'var(--soul-text)' }}>{language === 'fa' ? k.nameFa : k.name}</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontSize: 16, fontWeight: 800, color: 'var(--soul-primary)' }}>{k.value}</span>
                  <TrendIcon trend={k.trend} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div style={{ background: 'var(--soul-card)', border: '1px solid var(--soul-border)', borderRadius: 14, overflow: 'hidden' }}>
        <div style={{ padding: '14px 22px', borderBottom: '1px solid var(--soul-border)', fontSize: 11, fontWeight: 700, color: 'var(--soul-text-muted)', letterSpacing: 0.8, textTransform: 'uppercase' }}>
          {language === 'fa' ? 'اقدامات مرتبط' : 'Related Actions'}
        </div>
        {related.length === 0 ? (
          <div style={{ padding: '28px 22px', textAlign: 'center', color: 'var(--soul-text-muted)', fontSize: 13 }}>
            {language === 'fa' ? 'اقدامی برای این بعد تعریف نشده.' : 'No actions defined for this dimension yet.'}
          </div>
        ) : related.map((a, i) => (
          <div key={a.id} style={{
            display: 'flex', gap: 16, padding: '16px 22px', alignItems: 'flex-start',
            borderTop: i > 0 ? '1px solid var(--soul-border)' : 'none',
          }}>
            <div style={{ paddingTop: 2 }}><StatusBadge status={a.status} /></div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--soul-text)', marginBottom: 4 }}>
                {language === 'fa' ? a.actionFa : a.action}
              </div>
              <div style={{ fontSize: 12, color: 'var(--soul-text-muted)' }}>
                {language === 'fa' ? a.ownerFa : a.owner} · {a.deadline}
              </div>
            </div>
            <div style={{ fontSize: 12, color: 'var(--soul-text-muted)', textAlign: 'right', maxWidth: 180 }}>
              {language === 'fa' ? a.measurementFa : a.measurement}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Tab: Process Evidence ────────────────────────────────────────────────────

function ProcessEvidence({ processes, onUpdate, language }: {
  processes: ProcessRecord[];
  onUpdate: (index: number, field: keyof ProcessRecord, value: boolean | string) => void;
  language: 'en' | 'fa';
}) {
  const [selected, setSelected] = useState(0);
  const p = processes[selected];

  const completionScore = (proc: ProcessRecord): number => {
    const bools = [proc.policyExists, proc.documented, proc.executed].filter(Boolean).length;
    const hasOwner = proc.owner && proc.owner !== 'Unassigned' ? 1 : 0;
    return Math.round(((bools + hasOwner) / 4) * 100);
  };

  return (
    <div style={{ display: 'flex', gap: 20, alignItems: 'flex-start' }}>
      <div style={{ width: 196, background: 'var(--soul-card)', border: '1px solid var(--soul-border)', borderRadius: 14, overflow: 'hidden', flexShrink: 0 }}>
        {processes.map((proc, i) => {
          const pct = completionScore(proc);
          const active = i === selected;
          return (
            <button key={proc.name} onClick={() => setSelected(i)} style={{
              display: 'flex', alignItems: 'center', gap: 10, width: '100%', padding: '12px 16px',
              background: active ? 'var(--soul-primary)' : 'none', border: 'none',
              borderBottom: '1px solid var(--soul-border)', cursor: 'pointer', textAlign: 'left',
            }}>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 13, fontWeight: 600, color: active ? '#fff' : 'var(--soul-text)' }}>
                  {language === 'fa' ? proc.nameFa : proc.name}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 4 }}>
                  <div style={{ flex: 1, height: 3, borderRadius: 3, background: active ? '#ffffff40' : 'var(--soul-border)', overflow: 'hidden' }}>
                    <div style={{ width: `${pct}%`, height: '100%', background: active ? '#fff' : scoreColor(pct), borderRadius: 3 }} />
                  </div>
                  <span style={{ fontSize: 10, color: active ? '#ffffff99' : 'var(--soul-text-muted)', fontWeight: 600 }}>{pct}%</span>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      <div style={{ flex: 1, background: 'var(--soul-card)', border: '1px solid var(--soul-border)', borderRadius: 14, padding: '24px', display: 'flex', flexDirection: 'column', gap: 22 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ fontSize: 17, fontWeight: 800, color: 'var(--soul-text)' }}>
              {language === 'fa' ? p.nameFa : p.name}
            </div>
            <div style={{ fontSize: 12, color: 'var(--soul-text-muted)', marginTop: 2 }}>
              {language === 'fa' ? 'ارزیابی شواهد فرآیند HR' : 'HR Process Evidence Assessment'}
            </div>
          </div>
          <div style={{ fontSize: 22, fontWeight: 800, color: scoreColor(completionScore(p)), background: `${scoreColor(completionScore(p))}18`, borderRadius: 10, padding: '6px 14px' }}>
            {completionScore(p)}%
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
          {([
            { key: 'policyExists' as const, label: 'Policy Exists', labelFa: 'خط‌مشی موجود' },
            { key: 'documented' as const, label: 'Process Documented', labelFa: 'مستند شده' },
            { key: 'executed' as const, label: 'Being Executed', labelFa: 'اجرا می‌شود' },
          ]).map(field => (
            <button key={field.key} onClick={() => onUpdate(selected, field.key, !p[field.key])} style={{
              padding: '14px 16px', borderRadius: 12, cursor: 'pointer', textAlign: 'left',
              background: p[field.key] ? '#22c55e18' : 'var(--soul-elevated)',
              border: `1px solid ${p[field.key] ? '#22c55e40' : 'var(--soul-border)'}`,
              transition: 'all 0.15s',
            }}>
              <div style={{ marginBottom: 8 }}>
                {p[field.key] ? (
                  <svg width="20" height="20" fill="none"><circle cx="10" cy="10" r="10" fill="#22c55e"/><path d="M6 10l3 3 5-5" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>
                ) : (
                  <svg width="20" height="20" fill="none"><circle cx="10" cy="10" r="10" fill="var(--soul-border)"/><path d="M7 10h6" stroke="var(--soul-text-muted)" strokeWidth="1.8" strokeLinecap="round"/></svg>
                )}
              </div>
              <div style={{ fontSize: 13, fontWeight: 600, color: p[field.key] ? '#22c55e' : 'var(--soul-text)' }}>
                {language === 'fa' ? field.labelFa : field.label}
              </div>
            </button>
          ))}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
          {([
            { key: 'owner' as const, label: 'Process Owner', labelFa: 'مالک فرآیند' },
            { key: 'frequency' as const, label: 'Frequency', labelFa: 'دوره اجرا' },
            { key: 'lastExecution' as const, label: 'Last Execution', labelFa: 'آخرین اجرا' },
            { key: 'coverage' as const, label: 'Coverage', labelFa: 'پوشش' },
            { key: 'compliance' as const, label: 'Compliance', labelFa: 'انطباق' },
            { key: 'effectiveness' as const, label: 'Effectiveness', labelFa: 'اثربخشی' },
          ]).map(field => (
            <div key={field.key}>
              <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--soul-text-muted)', display: 'block', marginBottom: 6 }}>
                {language === 'fa' ? field.labelFa : field.label}
              </label>
              <input
                value={p[field.key] as string}
                onChange={e => onUpdate(selected, field.key, e.target.value)}
                style={{
                  width: '100%', padding: '8px 12px',
                  background: 'var(--soul-elevated)', border: '1px solid var(--soul-border)',
                  borderRadius: 8, color: 'var(--soul-text)', fontSize: 13, boxSizing: 'border-box',
                  outline: 'none',
                }}
                onFocus={e => (e.target.style.borderColor = 'var(--soul-primary)')}
                onBlur={e => (e.target.style.borderColor = 'var(--soul-border)')}
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Tab: Actions Kanban ──────────────────────────────────────────────────────

function ActionsKanban({ actions, onStatusChange, language }: {
  actions: Action[];
  onStatusChange: (id: string, status: ActionStatus) => void;
  language: 'en' | 'fa';
}) {
  const cols: ActionStatus[] = ['Not Started', 'In Progress', 'Done'];
  const colMeta: Record<ActionStatus, { en: string; fa: string; color: string }> = {
    'Not Started': { en: 'Not Started', fa: 'شروع نشده', color: 'var(--soul-text-muted)' },
    'In Progress': { en: 'In Progress', fa: 'در جریان', color: '#f59e0b' },
    'Done': { en: 'Done', fa: 'انجام شده', color: '#22c55e' },
  };

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16, alignItems: 'start' }}>
      {cols.map(col => {
        const cards = actions.filter(a => a.status === col);
        const meta = colMeta[col];
        return (
          <div key={col} style={{ background: 'var(--soul-elevated)', borderRadius: 14, overflow: 'hidden' }}>
            <div style={{ padding: '14px 18px', borderBottom: '1px solid var(--soul-border)', display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ width: 8, height: 8, borderRadius: '50%', background: meta.color, flexShrink: 0 }} />
              <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--soul-text)' }}>
                {language === 'fa' ? meta.fa : meta.en}
              </span>
              <span style={{ marginLeft: 'auto', fontSize: 11, fontWeight: 700, background: 'var(--soul-border)', borderRadius: 20, padding: '1px 8px', color: 'var(--soul-text-muted)' }}>
                {cards.length}
              </span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, padding: 12 }}>
              {cards.length === 0 && (
                <div style={{ padding: '24px 0', textAlign: 'center', color: 'var(--soul-text-muted)', fontSize: 12, border: '1.5px dashed var(--soul-border)', borderRadius: 10 }}>
                  {language === 'fa' ? 'آیتمی وجود ندارد' : 'No items'}
                </div>
              )}
              {cards.map(a => (
                <div key={a.id} style={{
                  background: 'var(--soul-card)', border: '1px solid var(--soul-border)',
                  borderRadius: 12, padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 10,
                }}>
                  <span style={{
                    background: `${scoreColor(40)}18`, color: scoreColor(40),
                    borderRadius: 6, padding: '2px 8px', fontSize: 11, fontWeight: 700, alignSelf: 'flex-start',
                  }}>
                    {language === 'fa' ? a.gapFa : a.gap}
                  </span>
                  <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--soul-text)', lineHeight: 1.4 }}>
                    {language === 'fa' ? a.actionFa : a.action}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--soul-text-muted)', lineHeight: 1.5 }}>
                    {language === 'fa' ? a.recommendationFa : a.recommendation}
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--soul-text-muted)' }}>
                    {language === 'fa' ? a.ownerFa : a.owner} · {a.deadline}
                  </div>
                  <div style={{ display: 'flex', gap: 6, marginTop: 2 }}>
                    {cols.filter(c => c !== col).map(nextCol => (
                      <button key={nextCol} onClick={() => onStatusChange(a.id, nextCol)} style={{
                        flex: 1, padding: '5px 0', fontSize: 11, fontWeight: 600,
                        background: 'var(--soul-elevated)', border: '1px solid var(--soul-border)',
                        borderRadius: 7, cursor: 'pointer', color: 'var(--soul-text-muted)',
                        transition: 'all 0.15s',
                      }}
                        onMouseEnter={e => {
                          e.currentTarget.style.background = colMeta[nextCol].color;
                          e.currentTarget.style.color = '#fff';
                          e.currentTarget.style.borderColor = colMeta[nextCol].color;
                        }}
                        onMouseLeave={e => {
                          e.currentTarget.style.background = 'var(--soul-elevated)';
                          e.currentTarget.style.color = 'var(--soul-text-muted)';
                          e.currentTarget.style.borderColor = 'var(--soul-border)';
                        }}
                      >
                        → {language === 'fa' ? colMeta[nextCol].fa : colMeta[nextCol].en}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ─── Main Workspace ───────────────────────────────────────────────────────────

export default function ReportsWorkspace() {
  const { language } = useApp();
  const lang = language as 'en' | 'fa';

  const [activeTab, setActiveTab] = useState<'report' | 'evidence' | 'actions'>('report');
  const [selectedDimension, setSelectedDimension] = useState<Dimension | null>(null);
  const [dimensions] = useState<Dimension[]>(INIT_DIMENSIONS);
  const [actions, setActions] = useState<Action[]>(INIT_ACTIONS);
  const [processes, setProcesses] = useState<ProcessRecord[]>(INIT_PROCESSES);

  const handleDimensionClick = useCallback((d: Dimension) => setSelectedDimension(d), []);
  const handleStatusChange = useCallback((id: string, status: ActionStatus) => {
    setActions(prev => prev.map(a => a.id === id ? { ...a, status } : a));
  }, []);
  const handleProcessUpdate = useCallback((index: number, field: keyof ProcessRecord, value: boolean | string) => {
    setProcesses(prev => prev.map((p, i) => i === index ? { ...p, [field]: value } : p));
  }, []);

  const tabs = [
    { id: 'report' as const, label: lang === 'fa' ? 'گزارش بلوغ' : 'Maturity Report' },
    { id: 'evidence' as const, label: lang === 'fa' ? 'شواهد فرآیندی' : 'Process Evidence' },
    { id: 'actions' as const, label: lang === 'fa' ? 'اقدامات' : 'Actions' },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', background: 'var(--soul-bg)' }}>
      {/* Header */}
      <div style={{ padding: '20px 28px 0', background: 'var(--soul-sidebar)', borderBottom: '1px solid var(--soul-border)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 18 }}>
          <div style={{ width: 32, height: 32, borderRadius: 9, background: 'var(--soul-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg width="17" height="17" fill="none" viewBox="0 0 17 17">
              <rect x="2" y="9" width="3" height="6" rx="1" fill="#fff"/>
              <rect x="7" y="5" width="3" height="10" rx="1" fill="#fff"/>
              <rect x="12" y="2" width="3" height="13" rx="1" fill="#fff"/>
            </svg>
          </div>
          <span style={{ fontSize: 18, fontWeight: 800, color: 'var(--soul-text)' }}>
            {lang === 'fa' ? 'ارزیابی بلوغ HR' : 'SOUL HR Maturity'}
          </span>
          <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: 1, background: 'var(--soul-primary)', color: '#fff', borderRadius: 4, padding: '2px 7px' }}>
            ISO 34000
          </span>
          {selectedDimension && activeTab === 'report' && (
            <>
              <span style={{ color: 'var(--soul-border)', fontSize: 16 }}>›</span>
              <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--soul-primary)' }}>
                {lang === 'fa' ? selectedDimension.nameFa : selectedDimension.name}
              </span>
            </>
          )}
        </div>

        <div style={{ display: 'flex', gap: 2 }}>
          {tabs.map(tab => (
            <button key={tab.id} onClick={() => { setActiveTab(tab.id); setSelectedDimension(null); }} style={{
              padding: '9px 20px', fontSize: 13, fontWeight: 600,
              background: 'none', border: 'none', cursor: 'pointer',
              color: activeTab === tab.id ? 'var(--soul-primary)' : 'var(--soul-text-muted)',
              borderBottom: `2px solid ${activeTab === tab.id ? 'var(--soul-primary)' : 'transparent'}`,
              transition: 'all 0.15s', borderRadius: '8px 8px 0 0',
            }}>
              {tab.label}
              {tab.id === 'actions' && (
                <span style={{
                  marginLeft: 6, fontSize: 10, fontWeight: 800,
                  background: activeTab === 'actions' ? 'var(--soul-primary)' : 'var(--soul-border)',
                  color: activeTab === 'actions' ? '#fff' : 'var(--soul-text-muted)',
                  borderRadius: 10, padding: '1px 6px',
                }}>{actions.length}</span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '24px 28px' }}>
        {activeTab === 'report' && (
          selectedDimension
            ? <DimensionDetail dimension={selectedDimension} actions={actions} onBack={() => setSelectedDimension(null)} language={lang} />
            : <MaturityReport dimensions={dimensions} actions={actions} onDimensionClick={handleDimensionClick} language={lang} />
        )}
        {activeTab === 'evidence' && (
          <ProcessEvidence processes={processes} onUpdate={handleProcessUpdate} language={lang} />
        )}
        {activeTab === 'actions' && (
          <ActionsKanban actions={actions} onStatusChange={handleStatusChange} language={lang} />
        )}
      </div>
    </div>
  );
}
