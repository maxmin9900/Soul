"use client";

import type { RequestRow } from "@/server/queries/talent";
import { useLocale } from "@/i18n/client";
import { Badge } from "@/components/ui/kit";
import { cn } from "@/lib/utils";
import type { TKey } from "@/i18n/locale";

export const STAGE_KEYS: TKey[] = ["ta.stage1", "ta.stage2", "ta.stage3", "ta.stage4", "ta.stage5"];

const PRIORITY_TONE: Record<string, string> = { HIGH: "REJECTED", MEDIUM: "PENDING", LOW: "DRAFT" };
const PRIORITY_LABEL: Record<string, { fa: string; en: string }> = {
  HIGH: { fa: "زیاد", en: "High" },
  MEDIUM: { fa: "متوسط", en: "Medium" },
  LOW: { fa: "کم", en: "Low" },
};
const STATUS_TONE: Record<string, string> = {
  PENDING: "PENDING", APPROVED: "ACTIVE", REJECTED: "REJECTED",
  CANCELLED: "DRAFT", LOCKED: "DRAFT", CLOSED: "APPROVED",
};
const STATUS_LABEL: Record<string, { fa: string; en: string }> = {
  PENDING: { fa: "در انتظار", en: "Pending" },
  APPROVED: { fa: "فعال", en: "Active" },
  REJECTED: { fa: "رد شده", en: "Rejected" },
  CANCELLED: { fa: "لغو شده", en: "Cancelled" },
  LOCKED: { fa: "قفل شده", en: "Locked" },
  CLOSED: { fa: "بسته شده", en: "Closed" },
};

export function priorityLabel(priority: string, locale: string) {
  const p = PRIORITY_LABEL[priority] ?? PRIORITY_LABEL.MEDIUM;
  return locale === "fa" ? p.fa : p.en;
}
export function priorityTone(priority: string) {
  return PRIORITY_TONE[priority] ?? "DRAFT";
}
export function statusLabel(status: string, locale: string) {
  const s = STATUS_LABEL[status] ?? STATUS_LABEL.PENDING;
  return locale === "fa" ? s.fa : s.en;
}
export function statusTone(status: string) {
  return STATUS_TONE[status] ?? "DRAFT";
}

/** Five-segment progress: completed stages fill, the current one is highlighted. */
export function StageBar({ stage, closed }: { stage: number; closed?: boolean }) {
  return (
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((s) => (
        <span
          key={s}
          className="h-1 flex-1 rounded-full"
          style={{
            background:
              closed || s < stage
                ? "var(--soul-filled)"
                : s === stage
                  ? "var(--soul-primary)"
                  : "var(--soul-surface)",
          }}
        />
      ))}
    </div>
  );
}

export function RequestCard({
  request,
  active,
  onSelect,
}: {
  request: RequestRow;
  active: boolean;
  onSelect: () => void;
}) {
  const { t, pick, num, locale } = useLocale();
  const closed = request.status === "CLOSED";

  return (
    <button
      type="button"
      onClick={onSelect}
      className={cn("request-tile w-full text-start rounded-xl p-3 flex flex-col gap-2.5 transition-colors")}
      style={{
        background: active ? "var(--soul-primary-subtle)" : "var(--soul-card)",
        border: `1px solid ${active ? "var(--soul-primary)" : "var(--soul-border)"}`,
      }}
    >
      <div className="flex items-start gap-2">
        <span className="flex flex-col min-w-0 flex-1">
          <span className="text-[13px] font-semibold truncate-1">{pick(request.positionTitle, request.positionTitleEn)}</span>
          <span className="text-[11px] truncate-1" style={{ color: "var(--soul-text-muted)" }}>
            {pick(request.departmentName, request.departmentNameEn)} · {request.code}
          </span>
        </span>
        <Badge tone={priorityTone(request.priority)}>{priorityLabel(request.priority, locale)}</Badge>
      </div>

      <StageBar stage={request.stage} closed={closed} />

      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5">
          <span
            className="inline-flex items-center justify-center rounded-full text-[9px] font-bold w-4 h-4"
            style={{ background: "var(--soul-primary)", color: "#fff" }}
          >
            {num(request.stage)}
          </span>
          <span className="text-[11px]" style={{ color: "var(--soul-text-secondary)" }}>
            {t(STAGE_KEYS[request.stage - 1])}
          </span>
        </span>
        <Badge tone={statusTone(request.status)}>{statusLabel(request.status, locale)}</Badge>
      </div>

      <span className="text-[10.5px]" style={{ color: "var(--soul-text-muted)" }}>
        {request.reason === "REPLACEMENT" ? t("org.reasonReplacement") : t("org.reasonNew")} ·{" "}
        {num(request.requestDate.slice(0, 10))}
      </span>
    </button>
  );
}

/** The process timeline: ✓ completed · ● current · ○ upcoming. */
export function StageStepper({ stage, closed }: { stage: number; closed: boolean }) {
  const { t, num } = useLocale();
  return (
    <div className="flex items-start w-full">
      {STAGE_KEYS.map((key, i) => {
        const n = i + 1;
        const done = closed || n < stage;
        const current = !closed && n === stage;
        return (
          <div key={key} className="flex-1 flex flex-col items-center relative min-w-0">
            {i > 0 ? (
              <span
                className="absolute top-[11px] h-px"
                style={{
                  insetInlineEnd: "50%",
                  width: "100%",
                  background: done || current ? "var(--soul-primary)" : "var(--soul-border-strong)",
                }}
              />
            ) : null}
            <span
              className="relative z-10 inline-flex items-center justify-center rounded-full text-[10px] font-bold"
              style={{
                width: 22,
                height: 22,
                background: done ? "var(--soul-filled)" : current ? "var(--soul-primary)" : "var(--soul-surface)",
                color: done || current ? "#fff" : "var(--soul-text-muted)",
                border: done || current ? "none" : "1px solid var(--soul-border-strong)",
              }}
            >
              {done ? "✓" : num(n)}
            </span>
            <span
              className="text-[10px] mt-1.5 text-center px-1 truncate-1 w-full"
              style={{ color: current ? "var(--soul-primary-hover)" : "var(--soul-text-muted)" }}
            >
              {t(key)}
            </span>
          </div>
        );
      })}
    </div>
  );
}

/* ═══════════════ Figma list primitives ═══════════════ */

const STAGE_TONE = [
  "",
  "rgb(251 191 36)", // 1 Approval  — amber
  "rgb(96 165 250)", // 2 JD        — blue
  "rgb(167 139 250)", // 3 Candidates — violet
  "rgb(56 189 248)", // 4 Interviews — sky
  "rgb(52 211 153)", // 5 Offer     — emerald
];

/** "S3 Candidates" — the stage pill used in lists, coloured per stage. */
export function StageBadge({ stage }: { stage: number }) {
  const { t, num } = useLocale();
  const tone = STAGE_TONE[stage] ?? "var(--soul-text-muted)";
  return (
    <span
      className="inline-flex items-center gap-1 rounded-full font-medium text-[10px] px-2 py-0.5"
      style={{
        color: tone,
        background: `color-mix(in srgb, ${tone} 12%, transparent)`,
        border: `1px solid color-mix(in srgb, ${tone} 25%, transparent)`,
      }}
    >
      <span style={{ opacity: 0.7 }}>S{num(stage)}</span> {t(STAGE_KEYS[stage - 1])}
    </span>
  );
}

/**
 * The vertical five-segment strip down the side of a request row: filled for
 * stages already passed, highlighted on the one in play.
 */
export function StageStrip({ stage, status }: { stage: number; status: string }) {
  const done = status === "CLOSED";
  const dead = status === "CANCELLED" || status === "REJECTED";
  return (
    <span className="flex flex-col gap-1 shrink-0" style={{ width: 6 }}>
      {[1, 2, 3, 4, 5].map((s) => (
        <span
          key={s}
          className="rounded-full"
          style={{
            height: 16,
            width: 6,
            background: done
              ? "var(--soul-filled)"
              : dead
                ? "rgba(239,68,68,0.4)"
                : s < stage
                  ? "var(--soul-filled)"
                  : s === stage
                    ? "var(--soul-primary)"
                    : "var(--soul-surface)",
          }}
        />
      ))}
    </span>
  );
}
