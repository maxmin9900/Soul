"use client";
import {DateField} from "./date-field";

import { UserRound as ProfileIcon } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";
import { useFieldError, formatNumericInput } from "./validated-form";
import { amountNames, formatAmount } from "@/lib/validation";
import { cn } from "@/lib/utils";
import { XIcon } from "@/components/shell/icons";

/* ─────────────── Button ─────────────── */

export function Button({
  variant = "ghost",
  size = "md",
  className,
  children,
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "ghost" | "danger" | "quiet";
  size?: "sm" | "md";
}) {
  return (
    <button
      {...rest}
      className={cn(
        "soul-btn",
        variant === "primary" && "soul-btn-primary",
        variant === "ghost" && "soul-btn-ghost",
        variant === "danger" && "soul-btn-danger",
        size === "sm" && "h-7 px-2.5 text-[11.5px]",
        className,
      )}
      style={
        variant === "quiet"
          ? { background: "transparent", color: "var(--soul-text-secondary)", ...rest.style }
          : rest.style
      }
    >
      {children}
    </button>
  );
}

/* ─────────────── Badge ─────────────── */

const BADGE_CLASS: Record<string, string> = {
  FILLED: "badge-filled",
  HIRING: "badge-hiring",
  VACANT: "badge-vacant",
  APPROVED: "badge-approved",
  PENDING: "badge-pending",
  REJECTED: "badge-rejected",
  DRAFT: "badge-draft",
  ACTIVE: "badge-active",
  AI: "badge-ai",
};

export function Badge({
  tone = "DRAFT",
  children,
  className,
  dot,
}: {
  tone?: keyof typeof BADGE_CLASS | string;
  children: ReactNode;
  className?: string;
  dot?: boolean;
}) {
  return (
    <span className={cn("soul-badge", BADGE_CLASS[tone] ?? "badge-draft", className)}>
      {dot ? <span className="status-dot" style={{ background: "currentColor" }} /> : null}
      {children}
    </span>
  );
}

/* ─────────────── Avatar ─────────────── */

export function Avatar({
  name,
  size = 28,
  color,
}: {
  name: string;
  size?: number;
  color?: string;
}) {
  return (
    <span
      className="inline-flex items-center justify-center rounded-full text-white font-semibold shrink-0"
      style={{
        width: size,
        height: size,
        fontSize: Math.max(9, Math.round(size * 0.36)),
        background: color ?? "var(--soul-primary)",
      }}
    >
      <ProfileIcon aria-label={name} size={Math.round(size * 0.58)}/>
    </span>
  );
}

/* ─────────────── Form fields ─────────────── */

export function Field({
  label,
  hint,
  children,
  className,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={cn("block", className)}>
      <span className="soul-label">
        {label}
        {hint ? <span style={{ color: "var(--soul-text-muted)" }}> · {hint}</span> : null}
      </span>
      {children}
    </label>
  );
}

export function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  const { name = "", type, defaultValue, value } = props;
  const { attrs, hint } = useFieldError(name);
  if(type==="date")return <><DateField {...props} {...attrs} className={cn("soul-input",props.className)}/>{hint}</>;
  const amount = amountNames.has(name);
  const numeric = amount || type === "number";
  const positive = ["salary", "salaryMin", "salaryMax", "contractMonths", "ageMin", "ageMax"].includes(name);
  const max = ["ageMin", "ageMax", "experienceYears"].includes(name) ? 120 : undefined;
  const display = (v: typeof value) => amount && v != null ? formatAmount(String(v)) : v;
  return <>
    <input {...props} {...attrs} className={cn("soul-input", props.className)}
      type={numeric ? "text" : name === "phone" ? "tel" : name === "meetingLink" ? "url" : type}
      data-integer={numeric || undefined} dir={numeric ? "ltr" : props.dir}
      min={props.min ?? (numeric ? Number(positive) : undefined)} max={props.max ?? max}
      inputMode={numeric ? "numeric" : props.inputMode}
      defaultValue={display(defaultValue)} value={display(value)}
      onInput={e => {
        if (numeric || name === "salaryRange" || name === "phone") formatNumericInput(e.currentTarget);
        props.onInput?.(e);
      }}
    />
    {hint}
  </>;
}

export function Textarea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const { attrs, hint } = useFieldError(props.name);
  return <><textarea {...props} {...attrs} className={cn("soul-textarea", props.className)} />{hint}</>;
}

/* ─────────────── Modal ─────────────── */

export function Modal({
  open,
  title,
  onClose,
  children,
  footer,
  width = 520,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  width?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !e.defaultPrevented && !document.querySelector("[data-soul-menu]")) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4"
      style={{ background: "rgba(0,0,0,0.55)" }}
      onMouseDown={(e) => {
        if (!ref.current?.contains(e.target as Node)) onClose();
      }}
    >
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="w-full rounded-xl overflow-hidden animate-fade-in flex flex-col max-h-[92dvh]"
        style={{ maxWidth: width, background: "var(--soul-card)", border: "1px solid var(--soul-border-strong)", boxShadow: "var(--soul-shadow)" }}
      >
        <div className="flex items-center justify-between px-4 py-3 shrink-0" style={{ borderBottom: "1px solid var(--soul-border)" }}>
          <h2 className="text-[13.5px] font-semibold">{title}</h2>
          <button type="button" onClick={onClose} className="p-1 rounded hover:bg-white/5" style={{ color: "var(--soul-text-muted)" }}>
            <XIcon />
          </button>
        </div>
        <div className="px-4 py-4 soul-scroll flex-1">{children}</div>
        {footer ? (
          <div className="flex flex-wrap items-center justify-end gap-2 px-4 py-3 shrink-0" style={{ borderTop: "1px solid var(--soul-border)" }}>
            {footer}
          </div>
        ) : null}
      </div>
    </div>
  );
}

/* ─────────────── Misc ─────────────── */

export function StatTile({ value, label, tone }: { value: ReactNode; label: string; tone?: string }) {
  return (
    <div className="soul-card px-4 py-3.5 flex flex-col items-center justify-center gap-1 text-center">
      <span className="text-[22px] font-bold tabular leading-none" style={{ color: tone ?? "var(--soul-text)" }}>
        {value}
      </span>
      <span className="text-[11px]" style={{ color: "var(--soul-text-secondary)" }}>
        {label}
      </span>
    </div>
  );
}

export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex items-center justify-between mb-2.5">
      <h3 className="text-[10.5px] font-semibold uppercase tracking-wider" style={{ color: "var(--soul-text-secondary)" }}>
        {children}
      </h3>
      {action}
    </div>
  );
}

export function EmptyState({ title, hint, action }: { title: string; hint?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 py-14 text-center">
      <p className="text-[13px]" style={{ color: "var(--soul-text-secondary)" }}>{title}</p>
      {hint ? <p className="text-xs max-w-sm" style={{ color: "var(--soul-text-muted)" }}>{hint}</p> : null}
      {action}
    </div>
  );
}

export function Tabs<T extends string>({
  tabs,
  value,
  onChange,
}: {
  tabs: { id: T; label: string; badge?: ReactNode }[];
  value: T;
  onChange: (id: T) => void;
}) {
  return (
    <div className="soul-tabs flex items-center gap-1 overflow-x-auto shrink-0" style={{ borderBottom: "1px solid var(--soul-border)" }} role="tablist">
      {tabs.map((tab) => {
        const active = tab.id === value;
        return (
          <button
            key={tab.id}
            role="tab"
            tabIndex={active ? 0 : -1}
            onKeyDown={event=>{
              const keys=["ArrowLeft","ArrowRight","Home","End"];
              if (!keys.includes(event.key)) return;
              event.preventDefault();
              const list=event.currentTarget.parentElement!;
              const rtl=getComputedStyle(list).direction==="rtl";
              const step=(event.key==="ArrowRight")!==rtl ? 1 : -1;
              const next=event.key==="Home"?0:event.key==="End"?tabs.length-1:
                (tabs.indexOf(tab)+step+tabs.length)%tabs.length;
              (list.children[next] as HTMLButtonElement).focus();
              onChange(tabs[next].id);
            }}
            aria-selected={active}
            type="button"
            onClick={() => onChange(tab.id)}
            className="px-3.5 py-2.5 text-[12px] font-medium whitespace-nowrap transition-colors relative"
            style={{ color: active ? "var(--soul-primary-hover)" : "var(--soul-text-secondary)" }}
          >
            <span className="tracking-normal">{tab.label}</span>
            {tab.badge}
            {active ? (
              <span className="absolute inset-x-2 -bottom-px h-0.5 rounded-full" style={{ background: "var(--soul-primary)" }} />
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

export function Pills<T extends string>({
  items,
  value,
  onChange,
}: {
  items: { id: T; label: string }[];
  value: T;
  onChange: (id: T) => void;
}) {
  return (
    <div className="flex items-center gap-1.5 flex-wrap">
      {items.map((item) => {
        const active = item.id === value;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onChange(item.id)}
            className="px-3 h-7 rounded-lg text-[12px] font-medium transition-colors"
            style={{
              background: active ? "var(--soul-primary)" : "var(--soul-surface)",
              color: active ? "#fff" : "var(--soul-text-secondary)",
              border: `1px solid ${active ? "var(--soul-primary)" : "var(--soul-border)"}`,
            }}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}

export function ProgressBar({ value, tone }: { value: number; tone?: string }) {
  return (
    <div className="h-1.5 rounded-full overflow-hidden w-full" style={{ background: "var(--soul-surface)" }}>
      <div
        className="h-full rounded-full transition-[width] duration-500"
        style={{ width: `${Math.min(100, Math.max(0, value))}%`, background: tone ?? "var(--soul-primary)" }}
      />
    </div>
  );
}

export function WorkspaceHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}) {
  return (
    <div
      className="workspace-heading flex items-center gap-3 px-5 py-3 shrink-0 flex-wrap"
      style={{ borderBottom: "1px solid var(--soul-border)", background: "var(--soul-elevated)" }}
    >
      <div className="min-w-0">
        <h1 className="text-[15px] font-semibold leading-tight truncate">{title}</h1>
        {subtitle ? (
          <p className="text-[11.5px] mt-0.5 truncate" style={{ color: "var(--soul-text-secondary)" }}>
            {subtitle}
          </p>
        ) : null}
      </div>
      <div className="flex-1" />
      {actions ? <div className="flex items-center gap-2 flex-wrap">{actions}</div> : null}
    </div>
  );
}
