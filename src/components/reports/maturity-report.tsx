"use client";
import { ValidatedForm } from "@/components/ui/validated-form";

import { useState, useTransition } from "react";
import type { ActionRow, EvidenceRow, MaturityBoard } from "@/server/queries/maturity";
import { useLocale } from "@/i18n/client";
import { Badge, Button, EmptyState, Field, Input, Modal, SectionTitle, Textarea } from "@/components/ui/kit";
import { SoulSelect } from "@/components/ui/soul-select";
import { PlusIcon, SparkIcon } from "@/components/shell/icons";
import { formatDate } from "@/lib/utils";
import { DIMENSIONS, dimensionName, processName, type Dimension } from "@/lib/maturity";
import {
  createMaturityAction,
  deleteMaturityAction,
  saveProcessEvidence,
  setActionStatus,
  takeAssessment,
} from "@/server/actions/maturity";

const ERRORS: Record<string, { fa: string; en: string }> = {
  FORBIDDEN: { fa: "دسترسی ندارید.", en: "You do not have access." },
  MISSING_FIELDS: { fa: "فیلدهای الزامی را کامل کنید.", en: "Fill in the required fields." },
  OWNER_AND_DEADLINE_REQUIRED: { fa: "هر اقدام باید مسئول و ددلاین داشته باشد.", en: "Every action needs an owner and a deadline." },
  UNKNOWN_PROCESS: { fa: "فرآیند نامعتبر است.", en: "Unknown process." },
  UNKNOWN_DIMENSION: { fa: "بعد نامعتبر است.", en: "Unknown dimension." },
};

export type MaturityView = "report" | "evidence" | "actions";

export function MaturityReport({ board, view }: { board: MaturityBoard; view: MaturityView }) {
  const { locale } = useLocale();
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const run = (fn: () => Promise<{ ok: boolean; error?: string }>, after?: () => void) =>
    startTransition(async () => {
      const res = await fn();
      if (res.ok) {
        setError(null);
        after?.();
      } else {
        const e = res.error ? ERRORS[res.error] : null;
        setError(e ? (locale === "fa" ? e.fa : e.en) : (res.error ?? "error"));
      }
    });

  return (
    <div className="flex flex-col gap-4">
      <DraftBanner />
      {error ? (
        <p role="alert" className="soul-save-error" onClick={() => setError(null)}>
          {error}
        </p>
      ) : null}

      {view === "report" ? <ReportView board={board} pending={pending} run={run} /> : null}
      {view === "evidence" ? <EvidenceView board={board} pending={pending} run={run} /> : null}
      {view === "actions" ? <ActionsView board={board} pending={pending} run={run} /> : null}
    </div>
  );
}

/** Rule-01: no number here is an official rating, and the page has to say so. */
function DraftBanner() {
  const { t } = useLocale();
  return (
    <div
      className="flex items-start gap-2 px-3 py-2.5 rounded-xl"
      style={{ background: "rgba(217,119,6,0.08)", border: "1px solid rgba(217,119,6,0.25)" }}
    >
      <Badge tone="PENDING">{t("mat.draft")}</Badge>
      <p className="text-[11.5px] leading-6 flex-1" style={{ color: "#d97706" }}>
        {t("mat.draftNote")}
      </p>
    </div>
  );
}

/* ═══════════════ Epics 02–05 — the report itself ═══════════════ */

type RunFn = (fn: () => Promise<{ ok: boolean; error?: string }>, after?: () => void) => void;

function ReportView({ board, pending, run }: { board: MaturityBoard; pending: boolean; run: RunFn }) {
  const { t, num, locale } = useLocale();
  const [open, setOpen] = useState<Dimension | null>(null);
  const [actionFor, setActionFor] = useState<Dimension | null>(null);

  const detail = board.dimensions.find((d) => d.dimension === open) ?? null;

  return (
    <div className="flex flex-col gap-4">
      <header className="flex items-center gap-2 flex-wrap">
        <h2 className="text-[15px] font-bold">{t("mat.title")}</h2>
        <div className="flex-1" />
        {board.lastAssessment ? (
          <span className="text-[11px]" style={{ color: "var(--soul-text-muted)" }}>
            {t("mat.lastAssessment")}: {formatDate(board.lastAssessment.takenAt, locale)}
          </span>
        ) : null}
        {board.canManage ? (
          <Button disabled={pending} onClick={() => run(() => takeAssessment())}>
            {t("mat.takeSnapshot")}
          </Button>
        ) : null}
      </header>

      {/* Overall maturity */}
      <section className="soul-card p-4 flex flex-col gap-3">
        <SectionTitle>{t("mat.overall")}</SectionTitle>
        <div className="flex items-center gap-4 flex-wrap">
          <span className="text-[30px] font-bold tabular leading-none">{num(board.overall.score)}٪</span>
          <span
            className="px-3 py-1.5 rounded-xl text-[12.5px] font-semibold"
            style={{ background: "var(--soul-primary-subtle)", color: "var(--soul-primary-hover)" }}
          >
            {t("mat.level")} {num(board.overall.level)}
          </span>
          <div className="flex-1 min-w-40">
            <LevelBar level={board.overall.level} />
          </div>
        </div>
      </section>

      {/* Dimension scores — click one to drill into its KPIs and evidence */}
      <section className="soul-card p-4 flex flex-col gap-2.5">
        <SectionTitle>{t("mat.dimensions")}</SectionTitle>
        {board.dimensions.map((d) => {
          const before = board.previousScores?.[d.dimension];
          const delta = typeof before === "number" ? d.score - before : null;
          return (
            <button
              key={d.dimension}
              type="button"
              onClick={() => setOpen(d.dimension)}
              className="flex items-center gap-3 text-start"
            >
              <span className="text-[12px] w-36 shrink-0 truncate-1">{dimensionName(d.dimension, locale)}</span>
              <span className="flex-1 h-2 rounded-full overflow-hidden" style={{ background: "var(--soul-surface)" }}>
                <span
                  className="block h-full rounded-full"
                  style={{ width: `${d.score}%`, background: scoreColor(d.score) }}
                />
              </span>
              <span className="text-[12px] tabular w-12 text-end">{num(d.score)}٪</span>
              {delta !== null && delta !== 0 ? (
                <span className="text-[10.5px] tabular w-10 text-end" style={{ color: delta > 0 ? "var(--soul-filled)" : "#f87171" }}>
                  {delta > 0 ? "+" : "−"}
                  {num(Math.abs(delta))}
                </span>
              ) : (
                <span className="w-10" />
              )}
            </button>
          );
        })}
      </section>

      {/* Gap analysis */}
      <section className="soul-card p-4 flex flex-col gap-3">
        <SectionTitle>{t("mat.gap")}</SectionTitle>
        <div className="flex items-center gap-2 flex-wrap text-[12.5px]">
          <span style={{ color: "var(--soul-text-muted)" }}>{t("mat.currentLevel")}</span>
          <strong className="tabular">{num(board.overall.level)}</strong>
          <span style={{ color: "var(--soul-text-muted)" }}>→</span>
          <span style={{ color: "var(--soul-text-muted)" }}>{t("mat.targetLevel")}</span>
          <strong className="tabular">{num(board.overall.targetLevel)}</strong>
          <span className="flex-1" />
          <span className="text-[11.5px]" style={{ color: "var(--soul-text-muted)" }}>
            {t("mat.pointsToTarget")}: {num(board.overall.pointsToTarget)}
          </span>
        </div>

        <p className="text-[10.5px] font-semibold uppercase tracking-wider" style={{ color: "var(--soul-text-secondary)" }}>
          {t("mat.topGaps")}
        </p>
        {board.gaps.length === 0 ? (
          <p className="text-[12px]" style={{ color: "var(--soul-text-muted)" }}>
            {t("mat.noGaps")}
          </p>
        ) : (
          <ol className="flex flex-col gap-1.5">
            {board.gaps.map((g, i) => (
              <li
                key={g.dimension}
                className="flex items-center gap-2.5 px-3 py-2 rounded-xl"
                style={{ background: "var(--soul-surface)", border: "1px solid var(--soul-border)" }}
              >
                <span className="text-[11px] tabular w-4" style={{ color: "var(--soul-text-muted)" }}>
                  {num(i + 1)}.
                </span>
                <span className="text-[12.5px] font-medium flex-1">{dimensionName(g.dimension, locale)}</span>
                <span className="text-[11px]" style={{ color: "#f87171" }}>
                  {num(g.behind)} {t("mat.behind")}
                </span>
                {board.canManage ? (
                  <Button size="sm" onClick={() => setActionFor(g.dimension)}>
                    <PlusIcon /> {t("mat.newAction")}
                  </Button>
                ) : null}
              </li>
            ))}
          </ol>
        )}
      </section>

      {/* AI insight — a sentence, not another number */}
      {board.insightFa || board.insightEn ? (
        <section
          className="soul-card p-4 flex items-start gap-2.5"
          style={{ borderColor: "color-mix(in srgb, var(--soul-primary) 30%, var(--soul-border))" }}
        >
          <span style={{ color: "var(--soul-primary-hover)" }}>
            <SparkIcon />
          </span>
          <div className="min-w-0">
            <p className="text-[10.5px] font-semibold uppercase tracking-wider mb-1" style={{ color: "var(--soul-text-secondary)" }}>
              {t("mat.insight")}
            </p>
            <p className="text-[12.5px] leading-7">{locale === "fa" ? board.insightFa : board.insightEn}</p>
          </div>
        </section>
      ) : null}

      {detail ? (
        <DimensionDetail board={board} detail={detail} onClose={() => setOpen(null)} onRaise={() => {
          setActionFor(detail.dimension);
          setOpen(null);
        }} />
      ) : null}

      {actionFor ? (
        <ActionDialog
          dimension={actionFor}
          board={board}
          pending={pending}
          run={run}
          onClose={() => setActionFor(null)}
        />
      ) : null}
    </div>
  );
}

/** Ten segments, so the level reads as a position on a track, not a bare number. */
function LevelBar({ level }: { level: number }) {
  return (
    <span className="flex gap-1">
      {Array.from({ length: 10 }, (_, i) => (
        <span
          key={i}
          className="flex-1 h-2.5 rounded-sm"
          style={{ background: i < level ? "var(--soul-primary)" : "var(--soul-surface)" }}
        />
      ))}
    </span>
  );
}

/** Epic 04 drill-down: the KPIs and evidence behind one dimension's score. */
function DimensionDetail({
  board,
  detail,
  onClose,
  onRaise,
}: {
  board: MaturityBoard;
  detail: MaturityBoard["dimensions"][number];
  onClose: () => void;
  onRaise: () => void;
}) {
  const { t, num, pick, locale } = useLocale();
  const rows = board.evidence.filter((e) => detail.processes.includes(e.process));

  return (
    <Modal
      open
      title={`${dimensionName(detail.dimension, locale)} — ${num(detail.score)}٪`}
      onClose={onClose}
      width={520}
      footer={
        <>
          <Button onClick={onClose}>{t("close")}</Button>
          {board.canManage ? (
            <Button variant="primary" onClick={onRaise}>
              <PlusIcon /> {t("mat.newAction")}
            </Button>
          ) : null}
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <section>
          <SectionTitle>{t("mat.kpis")}</SectionTitle>
          {detail.kpis.length === 0 ? (
            <p className="text-[12px]" style={{ color: "var(--soul-text-muted)" }}>
              {t("mat.noKpi")}
            </p>
          ) : (
            <div className="flex flex-col gap-1.5">
              {detail.kpis.map((k) => (
                <div
                  key={k.key}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-lg"
                  style={{ background: "var(--soul-surface)" }}
                >
                  <span className="text-[12px] flex-1">{pick(k.label, k.labelEn)}</span>
                  <span className="text-[12px] tabular" dir="ltr">
                    {k.display}
                  </span>
                  <span className="text-[11px] tabular w-10 text-end" style={{ color: scoreColor(k.score) }}>
                    {num(Math.round(k.score))}٪
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        {rows.length > 0 ? (
          <section>
            <SectionTitle>{t("mat.evidenceOf")}</SectionTitle>
            <div className="flex flex-col gap-1.5">
              {rows.map((e) => (
                <div
                  key={e.process}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-lg"
                  style={{ background: "var(--soul-surface)" }}
                >
                  <span className="text-[12px] flex-1">{processName(e.process, locale)}</span>
                  {e.recorded ? (
                    <span className="text-[11px] tabular" style={{ color: scoreColor(e.score) }}>
                      {num(e.score)}٪
                    </span>
                  ) : (
                    <Badge tone="DRAFT">{t("mat.notRecorded")}</Badge>
                  )}
                </div>
              ))}
            </div>
          </section>
        ) : null}
      </div>
    </Modal>
  );
}

/* ═══════════════ Epic 01 — process evidence ═══════════════ */

function EvidenceView({ board, pending, run }: { board: MaturityBoard; pending: boolean; run: RunFn }) {
  const { t, num, locale } = useLocale();
  const [editing, setEditing] = useState<string | null>(null);

  const row = board.evidence.find((e) => e.process === editing) ?? null;

  return (
    <div className="flex flex-col gap-3">
      <header className="flex items-start gap-2 flex-wrap">
        <div className="min-w-0">
          <h2 className="text-[15px] font-bold">{t("mat.evidenceTitle")}</h2>
          <p className="text-[11.5px] mt-1" style={{ color: "var(--soul-text-muted)" }}>
            {t("mat.evidenceLead")}
          </p>
        </div>
        <div className="flex-1" />
        <Badge tone={board.evidenceCoverage.recorded === board.evidenceCoverage.total ? "APPROVED" : "PENDING"}>
          {num(board.evidenceCoverage.recorded)}/{num(board.evidenceCoverage.total)} {t("mat.evidenceCoverage")}
        </Badge>
      </header>

      <div className="flex flex-col gap-2">
        {board.evidence.map((e) => (
          <button
            key={e.process}
            type="button"
            disabled={!board.canManage}
            onClick={() => setEditing(e.process)}
            className="soul-card soul-card-hover flex items-center gap-3 px-3.5 py-2.5 text-start"
          >
            <span className="min-w-0 flex-1">
              <span className="block text-[12.5px] font-medium">{processName(e.process, locale)}</span>
              <span className="block text-[11px] mt-0.5" style={{ color: "var(--soul-text-muted)" }}>
                {e.recorded
                  ? [
                      e.policyExists ? t("mat.policyExists") : null,
                      e.documented ? t("mat.documented") : null,
                      e.executed ? t("mat.executed") : null,
                    ]
                      .filter(Boolean)
                      .join(" · ") || "—"
                  : t("mat.evidenceLead")}
              </span>
            </span>
            {e.ownerName ? (
              <span className="hidden sm:block text-[11.5px]" style={{ color: "var(--soul-text-secondary)" }}>
                {e.ownerName}
              </span>
            ) : null}
            {e.recorded ? (
              <span className="text-[12px] tabular" style={{ color: scoreColor(e.score) }}>
                {num(e.score)}٪
              </span>
            ) : (
              <Badge tone="DRAFT">{t("mat.notRecorded")}</Badge>
            )}
          </button>
        ))}
      </div>

      {row ? <EvidenceDialog row={row} pending={pending} run={run} onClose={() => setEditing(null)} /> : null}
    </div>
  );
}

function EvidenceDialog({
  row,
  pending,
  run,
  onClose,
}: {
  row: EvidenceRow;
  pending: boolean;
  run: RunFn;
  onClose: () => void;
}) {
  const { t, locale } = useLocale();
  const [policyExists, setPolicy] = useState(row.policyExists);
  const [documented, setDocumented] = useState(row.documented);
  const [executed, setExecuted] = useState(row.executed);
  const [ownerName, setOwner] = useState(row.ownerName ?? "");
  const [frequency, setFrequency] = useState(row.frequency ?? "");
  const [lastExecution, setLast] = useState(row.lastExecution ? row.lastExecution.slice(0, 10) : "");
  const [coverage, setCoverage] = useState(row.coverage);
  const [compliance, setCompliance] = useState(row.compliance);
  const [effectiveness, setEffectiveness] = useState(row.effectiveness);

  const frequencies = [
    { value: "ONGOING", fa: "پیوسته", en: "Ongoing" },
    { value: "MONTHLY", fa: "ماهانه", en: "Monthly" },
    { value: "QUARTERLY", fa: "فصلی", en: "Quarterly" },
    { value: "BIANNUAL", fa: "شش‌ماهه", en: "Twice a year" },
    { value: "ANNUAL", fa: "سالانه", en: "Annual" },
    { value: "AD_HOC", fa: "موردی", en: "Ad hoc" },
  ];

  return (
    <Modal
      open
      title={processName(row.process, locale)}
      onClose={onClose}
      width={520}
      footer={
        <>
          <Button onClick={onClose}>{t("cancel")}</Button>
          <Button
            variant="primary"
            disabled={pending}
            onClick={() =>
              run(
                () =>
                  saveProcessEvidence({
                    process: row.process,
                    policyExists,
                    documented,
                    executed,
                    ownerName,
                    frequency,
                    lastExecution,
                    coverage,
                    compliance,
                    effectiveness,
                  }),
                onClose,
              )
            }
          >
            {t("mat.saveEvidence")}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-3">
        <Check label={t("mat.policyExists")} checked={policyExists} onChange={setPolicy} />
        <Check label={t("mat.documented")} checked={documented} onChange={setDocumented} />
        <Check label={t("mat.executed")} checked={executed} onChange={setExecuted} />

        <Field label={t("mat.owner")}>
          <Input value={ownerName} onChange={(e) => setOwner(e.target.value)} />
        </Field>
        <div className="grid grid-cols-2 gap-2.5">
          <Field label={t("mat.frequency")}>
            <SoulSelect
              value={frequency}
              onChange={setFrequency}
              placeholder="—"
              ariaLabel={t("mat.frequency")}
              options={frequencies.map((f) => ({ value: f.value, label: locale === "fa" ? f.fa : f.en }))}
            />
          </Field>
          <Field label={t("mat.lastExecution")}>
            <Input type="date" value={lastExecution} onChange={(e) => setLast(e.target.value)} />
          </Field>
        </div>

        <Slider label={t("mat.coverage")} value={coverage} onChange={setCoverage} />
        <Slider label={t("mat.compliance")} value={compliance} onChange={setCompliance} />
        <Slider label={t("mat.effectiveness")} value={effectiveness} onChange={setEffectiveness} />
      </div>
    </Modal>
  );
}

function Check({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex items-center gap-2.5 cursor-pointer">
      <span
        className="w-4 h-4 rounded flex items-center justify-center text-[10px] font-bold shrink-0"
        style={{
          background: checked ? "var(--soul-primary)" : "var(--soul-surface)",
          border: `1.5px solid ${checked ? "var(--soul-primary)" : "var(--soul-border-strong)"}`,
          color: "#fff",
        }}
      >
        {checked ? "✓" : ""}
      </span>
      <input type="checkbox" className="hidden" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="text-[12.5px]">{label}</span>
    </label>
  );
}

function Slider({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  const { num } = useLocale();
  return (
    <label className="block">
      <span className="flex items-center gap-2 mb-1.5">
        <span className="text-[11px]" style={{ color: "var(--soul-text-muted)" }}>
          {label}
        </span>
        <span className="flex-1" />
        <span className="text-[11.5px] tabular">{num(value)}٪</span>
      </span>
      <input
        type="range"
        min={0}
        max={100}
        step={5}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full"
        style={{ accentColor: "var(--soul-primary)" }}
      />
    </label>
  );
}

/* ═══════════════ Epic 05 — actions ═══════════════ */

const STATUSES = ["NOT_STARTED", "IN_PROGRESS", "DONE"] as const;

function ActionsView({ board, pending, run }: { board: MaturityBoard; pending: boolean; run: RunFn }) {
  const { t, num } = useLocale();
  const [adding, setAdding] = useState(false);

  const statusLabel = (s: string) =>
    s === "DONE" ? t("mat.done") : s === "IN_PROGRESS" ? t("mat.inProgress") : t("mat.notStarted");

  return (
    <div className="flex flex-col gap-3">
      <header className="flex items-center gap-2 flex-wrap">
        <h2 className="text-[15px] font-bold">{t("mat.actionsTitle")}</h2>
        <div className="flex-1" />
        {board.canManage ? (
          <Button variant="primary" onClick={() => setAdding(true)}>
            <PlusIcon /> {t("mat.newAction")}
          </Button>
        ) : null}
      </header>

      {board.actions.length === 0 ? (
        <EmptyState title={t("mat.noActions")} />
      ) : (
        <div className="grid gap-3 lg:grid-cols-3 items-start">
          {STATUSES.map((status) => {
            const rows = board.actions.filter((a) => a.status === status);
            return (
              <section key={status} className="soul-card p-3.5 flex flex-col gap-2">
                <div className="flex items-center gap-2">
                  <SectionTitle>{statusLabel(status)}</SectionTitle>
                  <div className="flex-1" />
                  <span className="text-[11px] tabular" style={{ color: "var(--soul-text-muted)" }}>
                    {num(rows.length)}
                  </span>
                </div>
                {rows.map((a) => (
                  <div id={`action-${a.id}`} key={a.id}><ActionCard action={a} canManage={board.canManage} pending={pending} run={run} /></div>
                ))}
              </section>
            );
          })}
        </div>
      )}

      {adding ? (
        <ActionDialog dimension={board.gaps[0]?.dimension ?? DIMENSIONS[0]} board={board} pending={pending} run={run} onClose={() => setAdding(false)} />
      ) : null}
    </div>
  );
}

function ActionCard({
  action,
  canManage,
  pending,
  run,
}: {
  action: ActionRow;
  canManage: boolean;
  pending: boolean;
  run: RunFn;
}) {
  const { t, num, locale } = useLocale();
  const overdue = action.status !== "DONE" && new Date(action.deadline) < new Date();

  return (
    <article className="px-3 py-2.5 rounded-xl flex flex-col gap-2" style={{ background: "var(--soul-surface)", border: "1px solid var(--soul-border)" }}>
      <div className="flex items-start gap-2">
        <Badge tone="DRAFT">{dimensionName(action.dimension, locale)}</Badge>
        <div className="flex-1" />
        <span className="text-[10.5px]" style={{ color: overdue ? "#f87171" : "var(--soul-text-muted)" }}>
          {formatDate(action.deadline, locale)}
        </span>
      </div>

      <p className="text-[12.5px] font-medium leading-6">{action.action}</p>
      <p className="text-[11px] leading-6" style={{ color: "var(--soul-text-muted)" }}>
        {t("mat.recommendation")}: {action.recommendation}
      </p>

      <div className="flex items-center gap-2 text-[11px]" style={{ color: "var(--soul-text-secondary)" }}>
        <span>{action.ownerName}</span>
        <span className="flex-1" />
        <span title={t("mat.baseline")}>{num(action.baselineScore)}٪</span>
        <span>→</span>
        <span title={t("mat.current")}>{num(action.currentScore)}٪</span>
        {action.movement !== 0 ? (
          <span style={{ color: action.movement > 0 ? "var(--soul-filled)" : "#f87171" }}>
            ({action.movement > 0 ? "+" : "−"}
            {num(Math.abs(action.movement))})
          </span>
        ) : null}
      </div>

      {canManage ? (
        <div className="flex items-center gap-1.5 flex-wrap">
          {STATUSES.filter((s) => s !== action.status).map((s) => (
            <Button key={s} size="sm" disabled={pending} onClick={() => run(() => setActionStatus(action.id, s))}>
              {s === "DONE" ? t("mat.done") : s === "IN_PROGRESS" ? t("mat.inProgress") : t("mat.notStarted")}
            </Button>
          ))}
          <div className="flex-1" />
          <Button size="sm" variant="danger" disabled={pending} onClick={() => run(() => deleteMaturityAction(action.id))}>
            {t("delete")}
          </Button>
        </div>
      ) : null}
    </article>
  );
}

function ActionDialog({
  dimension,
  board,
  pending,
  run,
  onClose,
}: {
  dimension: Dimension;
  board: MaturityBoard;
  pending: boolean;
  run: RunFn;
  onClose: () => void;
}) {
  const { t, locale } = useLocale();
  const [dim, setDim] = useState<string>(dimension);
  const [recommendation, setRecommendation] = useState("");
  const [action, setAction] = useState("");
  const [ownerName, setOwner] = useState("");
  const [deadline, setDeadline] = useState("");

  const gap = board.gaps.find((g) => g.dimension === dim);

  return (
    <Modal
      open
      title={t("mat.newAction")}
      onClose={onClose}
      width={480}
      footer={
        <>
          <Button onClick={onClose}>{t("cancel")}</Button>
          <Button
            variant="primary"
            disabled={pending}
            type="submit" form="maturity-action"
          >
            {t("create")}
          </Button>
        </>
      }
    >
      <ValidatedForm id="maturity-action" className="flex flex-col gap-3" onSubmit={event => {
        event.preventDefault();
        run(() => createMaturityAction({ dimension: dim, recommendation, action, ownerName, deadline }), onClose);
      }}>
        <Field label={t("mat.dimension")}>
          <SoulSelect
            name="dimension" required value={dim}
            onChange={setDim}
            ariaLabel={t("mat.dimension")}
            options={DIMENSIONS.map((d) => ({ value: d, label: dimensionName(d, locale) }))}
          />
        </Field>
        {gap ? (
          <p className="text-[11px]" style={{ color: "var(--soul-text-muted)" }}>
            {t("mat.fromGap")} {dimensionName(gap.dimension, locale)}
          </p>
        ) : null}
        <Field label={t("mat.recommendation")}>
          <Textarea rows={2} name="recommendation" required value={recommendation} onChange={(e) => setRecommendation(e.target.value)} />
        </Field>
        <Field label={t("mat.action")}>
          <Textarea rows={2} name="action" required value={action} onChange={(e) => setAction(e.target.value)} />
        </Field>
        <div className="grid grid-cols-2 gap-2.5">
          <Field label={t("mat.owner")}>
            <Input name="ownerName" value={ownerName} onChange={(e) => setOwner(e.target.value)} required />
          </Field>
          <Field label={t("mat.deadline")}>
            <Input type="date" name="deadline" value={deadline} onChange={(e) => setDeadline(e.target.value)} required />
          </Field>
        </div>
      </ValidatedForm>
    </Modal>
  );
}

function scoreColor(score: number) {
  if (score >= 75) return "var(--soul-filled)";
  if (score >= 50) return "var(--soul-primary)";
  if (score >= 30) return "#d97706";
  return "#f87171";
}
