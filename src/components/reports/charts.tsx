"use client";

import { useLocale } from "@/i18n/client";

/* Lightweight inline charts — no library, so they inherit theme tokens and
   stay legible in both light and dark. */

export function Sparkline({ points, color = "var(--soul-primary)" }: { points: number[]; color?: string }) {
  if (points.length < 2) return null;
  const max = Math.max(...points, 1);
  const min = Math.min(...points, 0);
  const span = max - min || 1;
  const d = points
    .map((p, i) => `${(i / (points.length - 1)) * 100},${28 - ((p - min) / span) * 24}`)
    .join(" ");
  return (
    <svg viewBox="0 0 100 30" preserveAspectRatio="none" className="w-24 h-7" aria-hidden>
      <polyline points={d} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

export function KpiCard({
  value,
  label,
  hint,
  trend,
  color,
}: {
  value: string;
  label: string;
  hint?: string;
  trend?: number[];
  color?: string;
}) {
  return (
    <div className="soul-card p-4 flex items-start gap-3">
      <div className="min-w-0 flex-1">
        <p className="text-[11px]" style={{ color: "var(--soul-text-secondary)" }}>
          {label}
        </p>
        <p className="text-[22px] font-bold tabular leading-tight mt-1" style={{ color: color ?? "var(--soul-text)" }}>
          {value}
        </p>
        {hint ? (
          <p className="text-[10.5px] mt-0.5" style={{ color: "var(--soul-text-muted)" }}>
            {hint}
          </p>
        ) : null}
      </div>
      {trend?.length ? <Sparkline points={trend} color={color} /> : null}
    </div>
  );
}

export function BarRow({
  label,
  value,
  max,
  display,
  color = "var(--soul-primary)",
}: {
  label: string;
  value: number;
  max: number;
  display?: string;
  color?: string;
}) {
  const { num } = useLocale();
  return (
    <div className="py-1.5">
      <div className="flex items-baseline gap-2 mb-1">
        <span className="text-[12px] flex-1 truncate" style={{ color: "var(--soul-text-secondary)" }}>
          {label}
        </span>
        <span className="text-[12px] tabular font-semibold">{display ?? num(value)}</span>
      </div>
      <div className="h-2 rounded-full overflow-hidden" style={{ background: "var(--soul-surface)" }}>
        <div className="h-full rounded-full" style={{ width: `${max ? Math.max(2, (value / max) * 100) : 0}%`, background: color }} />
      </div>
    </div>
  );
}

export function ColumnChart({ data, color = "var(--soul-primary)" }: { data: { label: string; value: number }[]; color?: string }) {
  const { num } = useLocale();
  const max = Math.max(...data.map((d) => d.value), 1);
  return (
    <div className="flex items-end gap-2 h-40 pt-6" dir="ltr">
      {data.map((d) => (
        <div key={d.label} className="flex-1 flex flex-col items-center justify-end h-full gap-1.5 min-w-0">
          <span className="text-[11px] tabular font-semibold">{num(d.value)}</span>
          <div
            className="w-full rounded-t"
            style={{
              height: `${Math.max(3, (d.value / max) * 100)}%`,
              background: d.value ? color : "var(--soul-surface)",
              minHeight: 4,
            }}
          />
          <span className="text-[10px] truncate w-full text-center" style={{ color: "var(--soul-text-muted)" }}>
            {d.label}
          </span>
        </div>
      ))}
    </div>
  );
}

export function Donut({ segments, total }: { segments: { label: string; value: number; color: string }[]; total: number }) {
  const { num } = useLocale();
  const size = 108;
  const stroke = 14;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  // Pre-compute each arc's start offset so nothing mutates during render.
  const arcs = segments.reduce<{ seg: (typeof segments)[number]; len: number; offset: number }[]>((acc, seg) => {
    const len = total ? (seg.value / total) * c : 0;
    const offset = acc.length ? acc[acc.length - 1].offset + acc[acc.length - 1].len : 0;
    acc.push({ seg, len, offset });
    return acc;
  }, []);

  return (
    <div className="flex items-center gap-5 flex-wrap">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--soul-surface)" strokeWidth={stroke} />
        {arcs.map(({ seg, len, offset }) => (
          <circle
            key={seg.label}
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={seg.color}
            strokeWidth={stroke}
            strokeDasharray={`${len} ${c - len}`}
            strokeDashoffset={-offset}
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
          />
        ))}
        <text x="50%" y="50%" textAnchor="middle" dominantBaseline="central" fill="var(--soul-text)" fontSize="20" fontWeight="700">
          {num(total)}
        </text>
      </svg>
      <div className="flex flex-col gap-1.5">
        {segments.map((s) => (
          <span key={s.label} className="flex items-center gap-2 text-[12px]">
            <span className="status-dot" style={{ background: s.color }} />
            <span className="flex-1" style={{ color: "var(--soul-text-secondary)" }}>
              {s.label}
            </span>
            <b className="tabular">{num(s.value)}</b>
          </span>
        ))}
      </div>
    </div>
  );
}

export function Panel({ title, action, children }: { title: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="soul-card p-4 min-w-0">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-[13px] font-semibold">{title}</h3>
        {action}
      </div>
      {children}
    </section>
  );
}
