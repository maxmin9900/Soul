"use client";
import {instant} from "@/lib/interview";
import {tehranDay} from "@/lib/jalali";

import { useMemo, useState } from "react";
import type { RequestRow as Request, TalentBoard } from "@/server/queries/talent";
import { useLocale } from "@/i18n/client";
import { Avatar, Badge, EmptyState } from "@/components/ui/kit";
import { SoulSelect } from "@/components/ui/soul-select";
import { enumLabel } from "@/i18n/enums";
import { SearchIcon, SettingsIcon } from "@/components/shell/icons";
import { formatDate } from "@/lib/utils";
import { StageBadge, StageStrip, priorityLabel, priorityTone, statusLabel, statusTone, STAGE_KEYS } from "./request-card";

/* ═══════════════ Requests ═══════════════ */

/**
 * The requests list: a filter bar, the chips for whatever is narrowing the
 * list, a count, and one row per request. Clicking a row opens the request's
 * own full-page view rather than a side panel.
 */
export function RequestsView({ requests, onSelect }: { requests: Request[]; onSelect: (id: string) => void }) {
  const { t, pick, num, locale } = useLocale();
  const [search, setSearch] = useState("");
  const [stage, setStage] = useState("ALL");
  const [status, setStatus] = useState("ALL");
  const [dept, setDept] = useState("ALL");
  const [priority, setPriority] = useState("ALL");
  const [reason, setReason] = useState("ALL");
  const [moreOpen, setMoreOpen] = useState(false);

  const departments = useMemo(() => {
    const seen = new Map<string, string>();
    for (const r of requests) if (r.departmentName) seen.set(r.departmentName, pick(r.departmentName, r.departmentNameEn));
    return [...seen.entries()].map(([value, label]) => ({ value, label }));
  }, [requests, pick]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return requests.filter((r) => {
      if (stage !== "ALL" && String(r.stage) !== stage) return false;
      if (status !== "ALL" && r.status !== status) return false;
      if (dept !== "ALL" && r.departmentName !== dept) return false;
      if (priority !== "ALL" && r.priority !== priority) return false;
      if (reason !== "ALL" && r.reason !== reason) return false;
      if (!q) return true;
      return `${r.positionTitle} ${r.positionTitleEn} ${r.code} ${r.departmentName} ${r.departmentNameEn}`.toLowerCase().includes(q);
    });
  }, [requests, search, stage, status, dept, priority, reason]);

  const chips: { label: string; clear: () => void }[] = [];
  if (stage !== "ALL") chips.push({ label: `${t("ta.stage")} ${num(stage)}`, clear: () => setStage("ALL") });
  if (status !== "ALL") chips.push({ label: statusLabel(status, locale), clear: () => setStatus("ALL") });
  if (dept !== "ALL") chips.push({ label: dept, clear: () => setDept("ALL") });
  if (priority !== "ALL") chips.push({ label: priorityLabel(priority, locale), clear: () => setPriority("ALL") });
  if (reason !== "ALL") chips.push({ label: enumLabel("hiringReason", reason, locale), clear: () => setReason("ALL") });

  const extraCount = [dept, priority, reason].filter((x) => x !== "ALL").length;

  return (
    <div className="flex flex-col h-full min-h-0">
      <div className="shrink-0 px-5 py-3 flex flex-col gap-2" style={{ borderBottom: "1px solid var(--soul-border)" }}>
        <div className="flex items-center gap-2">
          <div
            className="filter-search min-w-0 flex-1 flex items-center gap-2 px-2.5 h-9 rounded-lg"
            style={{ background: "var(--soul-surface)", border: "1px solid var(--soul-border)" }}
          >
            <SearchIcon />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t("ta.searchRequests")}
              className="bg-transparent border-0 outline-none text-[13px] w-full"
              style={{ color: "var(--soul-text)" }}
            />
          </div>
          <div className="w-36 shrink-0">
            <SoulSelect
              value={stage}
              onChange={setStage}
              size="sm"
              ariaLabel={t("ta.allStages")}
              options={[
                { value: "ALL", label: t("ta.allStages") },
                ...STAGE_KEYS.map((k, i) => ({ value: String(i + 1), label: `${t("ta.stage")} ${num(i + 1)}` })),
              ]}
            />
          </div>
          <div className="w-32 shrink-0">
            <SoulSelect
              value={status}
              onChange={setStatus}
              size="sm"
              ariaLabel={t("ta.allStatuses")}
              options={[
                { value: "ALL", label: t("ta.allStatuses") },
                ...["PENDING", "APPROVED", "CLOSED", "CANCELLED", "LOCKED"].map((x) => ({ value: x, label: statusLabel(x, locale) })),
              ]}
            />
          </div>

          <div className="relative shrink-0">
            <button
              type="button"
              onClick={() => setMoreOpen((v) => !v)}
              className="flex items-center gap-1.5 text-[12px] px-3 h-9 rounded-lg"
              style={{
                background: extraCount ? "color-mix(in srgb, var(--soul-primary) 10%, transparent)" : "var(--soul-surface)",
                border: `1px solid ${extraCount ? "color-mix(in srgb, var(--soul-primary) 30%, transparent)" : "var(--soul-border)"}`,
                color: extraCount ? "var(--soul-primary-hover)" : "var(--soul-text-muted)",
              }}
            >
              <SettingsIcon size={13} /> {t("ta.filters")}
              {extraCount ? ` (${num(extraCount)})` : ""}
            </button>
            {moreOpen ? (
              <>
                <div className="fixed inset-0 z-20" onClick={() => setMoreOpen(false)} />
                <div
                  className="absolute z-30 mt-2 w-60 p-4 rounded-xl flex flex-col gap-3"
                  style={{
                    insetInlineEnd: 0,
                    top: "100%",
                    background: "var(--soul-elevated)",
                    border: "1px solid var(--soul-border)",
                    boxShadow: "var(--soul-shadow)",
                  }}
                >
                  <p className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: "var(--soul-text-muted)" }}>
                    {t("ta.moreFilters")}
                  </p>
                  <LabeledSelect label={t("ta.department")} value={dept} onChange={setDept} options={[{ value: "ALL", label: t("ta.allDepts") }, ...departments]} />
                  <LabeledSelect
                    label={t("ta.priority")}
                    value={priority}
                    onChange={setPriority}
                    options={[{ value: "ALL", label: t("ta.allPriorities") }, ...["HIGH", "MEDIUM", "LOW"].map((x) => ({ value: x, label: priorityLabel(x, locale) }))]}
                  />
                  <LabeledSelect
                    label={t("ta.reason")}
                    value={reason}
                    onChange={setReason}
                    options={[
                      { value: "ALL", label: t("ta.allReasons") },
                      { value: "NEW_POSITION", label: enumLabel("hiringReason", "NEW_POSITION", locale) },
                      { value: "REPLACEMENT", label: enumLabel("hiringReason", "REPLACEMENT", locale) },
                    ]}
                  />
                  <button
                    type="button"
                    className="text-[10.5px] text-start"
                    style={{ color: "var(--soul-text-muted)" }}
                    onClick={() => {
                      setDept("ALL");
                      setPriority("ALL");
                      setReason("ALL");
                      setMoreOpen(false);
                    }}
                  >
                    {t("ta.clearFilters")}
                  </button>
                </div>
              </>
            ) : null}
          </div>
        </div>

        {chips.length > 0 ? (
          <div className="flex items-center gap-1.5 flex-wrap">
            {chips.map((c) => (
              <span
                key={c.label}
                className="inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-full"
                style={{
                  background: "color-mix(in srgb, var(--soul-primary) 10%, transparent)",
                  color: "var(--soul-primary-hover)",
                  border: "1px solid color-mix(in srgb, var(--soul-primary) 20%, transparent)",
                }}
              >
                {c.label}
                <button type="button" onClick={c.clear} style={{ opacity: 0.7 }}>
                  ×
                </button>
              </span>
            ))}
            <button
              type="button"
              className="text-[10px]"
              style={{ color: "var(--soul-text-muted)" }}
              onClick={() => {
                setSearch("");
                setStage("ALL");
                setStatus("ALL");
                setDept("ALL");
                setPriority("ALL");
                setReason("ALL");
              }}
            >
              {t("ta.clearAll")}
            </button>
          </div>
        ) : null}
      </div>

      <div className="shrink-0 px-5 py-2" style={{ borderBottom: "1px solid var(--soul-border)" }}>
        <p className="text-[11.5px]" style={{ color: "var(--soul-text-muted)" }}>
          {num(filtered.length)} {t("ta.countRequests")}
        </p>
      </div>

      <div className="flex-1 soul-scroll px-5 py-4 flex flex-col gap-2">
        {filtered.length === 0 ? (
          <EmptyState title={t("ta.noRequestsMatch")} />
        ) : (
          filtered.map((r) => <RequestListRow key={r.id} request={r} onClick={() => onSelect(r.id)} />)
        )}
      </div>
    </div>
  );
}

function LabeledSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <div>
      <span className="block text-[10px] mb-1" style={{ color: "var(--soul-text-muted)" }}>
        {label}
      </span>
      <SoulSelect value={value} onChange={onChange} size="sm" ariaLabel={label} options={options} />
    </div>
  );
}

/** One request in the list: stage strip, identity, owner, and where it stands. */
function RequestListRow({ request: r, onClick }: { request: Request; onClick: () => void }) {
  const { t, pick, locale } = useLocale();
  return (
    <button
      type="button"
      onClick={onClick}
      className="request-row soul-card soul-card-hover w-full text-start px-4 py-3.5 flex items-center gap-4 animate-fade-in"
    >
      <StageStrip stage={r.stage} status={r.status} />

      <span className="flex-1 min-w-0">
        <span className="flex items-center gap-2 flex-wrap mb-1">
          <span className="font-semibold text-[13px] truncate">{pick(r.positionTitle, r.positionTitleEn)}</span>
          <Badge tone={priorityTone(r.priority)}>{priorityLabel(r.priority, locale)}</Badge>
        </span>
        <span className="flex items-center gap-2 flex-wrap">
          <span className="text-[11px]" style={{ color: "var(--soul-text-muted)" }}>
            {pick(r.departmentName, r.departmentNameEn)}
            {r.teamName ? ` · ${pick(r.teamName, r.teamNameEn)}` : ""}
          </span>
          <span className="text-[10px] px-1.5 py-0.5 rounded" style={{ color: "var(--soul-text-muted)", border: "1px solid var(--soul-border)" }}>
            {r.code}
          </span>
          <span className="text-[11px]" style={{ color: "var(--soul-text-muted)" }}>
            {enumLabel("hiringReason", r.reason, locale)}
          </span>
        </span>
        <span className="flex items-center gap-1.5 mt-1.5">
          {r.hiringOwnerName ? (
            <span
              className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full font-medium"
              style={{ background: "rgba(99,102,241,0.12)", color: "#a5b4fc", border: "1px solid rgba(99,102,241,0.2)" }}
            >
              {pick(r.hiringOwnerName, r.hiringOwnerNameEn)}
            </span>
          ) : r.stage === 1 && r.status !== "CLOSED" && r.status !== "CANCELLED" ? (
            <span
              className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full font-medium"
              style={{ border: "1px dashed rgba(245,158,11,0.4)", color: "var(--soul-hiring)" }}
            >
              ⚠ {t("ta.noHiringOwner")}
            </span>
          ) : null}
        </span>
      </span>

      <span className="flex flex-col items-end gap-1.5 shrink-0">
        <span className="flex items-center gap-1.5">
          <StageBadge stage={r.stage} />
          <Badge tone={statusTone(r.status)}>{statusLabel(r.status, locale)}</Badge>
        </span>
        <span className="text-[10px]" style={{ color: "var(--soul-text-muted)" }}>
          {formatDate(r.requestDate, locale)}
        </span>
      </span>
    </button>
  );
}

/* ═══════════════ Candidates, across every request ═══════════════ */

export function CandidatesView({ requests }: { requests: Request[] }) {
  const { t, pick, num, locale } = useLocale();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("ALL");

  const rows = useMemo(
    () => requests.flatMap((r) => r.candidates.filter((c) => !c.hidden).map((c) => ({ c, r }))),
    [requests],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter(({ c }) => {
      if (status !== "ALL" && c.status !== status) return false;
      if (!q) return true;
      return `${c.name} ${c.nameEn} ${c.email}`.toLowerCase().includes(q);
    });
  }, [rows, search, status]);

  return (
    <div className="flex flex-col h-full min-h-0">
      <div className="shrink-0 px-5 py-3 flex items-center gap-2" style={{ borderBottom: "1px solid var(--soul-border)" }}>
        <div
          className="filter-search min-w-0 flex-1 flex items-center gap-2 px-2.5 h-9 rounded-lg"
          style={{ background: "var(--soul-surface)", border: "1px solid var(--soul-border)" }}
        >
          <SearchIcon />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t("ta.searchCandidates")}
            className="bg-transparent border-0 outline-none text-[13px] w-full"
            style={{ color: "var(--soul-text)" }}
          />
        </div>
        <div className="w-36 shrink-0">
          <SoulSelect
            value={status}
            onChange={setStatus}
            size="sm"
            ariaLabel={t("status")}
            options={[
              { value: "ALL", label: t("all") },
              ...["NEW", "RANKED", "IN_INTERVIEW", "FINAL", "HIRED", "REJECTED"].map((x) => ({
                value: x,
                label: enumLabel("candidateStatus", x, locale),
              })),
            ]}
          />
        </div>
      </div>

      <div className="shrink-0 px-5 py-2" style={{ borderBottom: "1px solid var(--soul-border)" }}>
        <p className="text-[11.5px]" style={{ color: "var(--soul-text-muted)" }}>
          {num(filtered.length)} {t("ta.countCandidates")}
        </p>
      </div>

      <div className="flex-1 soul-scroll px-5 py-4 flex flex-col gap-3">
        {filtered.length === 0 ? <EmptyState title={t("ta.noCandidatesMatch")} /> : null}
        {filtered.map(({ c, r }) => (
          <div key={`${r.id}-${c.id}`} className="soul-card px-3.5 py-3 flex items-center gap-3">
            <Avatar name={pick(c.name, c.nameEn)} size={36} />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-semibold text-[13px]">{pick(c.name, c.nameEn)}</span>
                <Badge tone={candidateTone(c.status)}>{enumLabel("candidateStatus", c.status, locale)}</Badge>
                <AiScore score={c.aiScore} />
              </div>
              <div className="flex items-center gap-2 mt-0.5">
                <span className="text-[11px]" style={{ color: "var(--soul-text-muted)" }}>
                  {pick(r.positionTitle, r.positionTitleEn)}
                </span>
                <span className="text-[10px] px-1.5 py-0.5 rounded" style={{ color: "var(--soul-text-muted)", border: "1px solid var(--soul-border)" }}>
                  {r.code}
                </span>
              </div>
            </div>
            <span className="text-[10.5px] shrink-0" style={{ color: "var(--soul-text-muted)" }}>
              {c.resumeText ? `📄 ${t("ta.resume")}` : t("ta.noResume")}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function AiScore({ score }: { score: number }) {
  const { num } = useLocale();
  if (!score) return null;
  const tone = score >= 80 ? "var(--soul-filled)" : score >= 60 ? "var(--soul-primary-hover)" : "var(--soul-hiring)";
  return (
    <span
      className="text-[10px] font-medium px-2 py-0.5 rounded-full"
      style={{ color: tone, background: `color-mix(in srgb, ${tone} 12%, transparent)`, border: `1px solid color-mix(in srgb, ${tone} 25%, transparent)` }}
    >
      AI {num(score)}%
    </span>
  );
}

function candidateTone(status: string) {
  if (status === "FINAL" || status === "HIRED") return "APPROVED";
  if (status === "REJECTED") return "REJECTED";
  if (status === "IN_INTERVIEW") return "ACTIVE";
  return "PENDING";
}

/* ═══════════════ Interviews, across every request ═══════════════ */

export function InterviewsView({ requests }: { requests: Request[] }) {
  const { t, pick, num, locale } = useLocale();

  const [query, search] = useState(""),
    [scope, filter] = useState("all");
  const rows = requests
    .flatMap((r) => r.interviews.map((iv) => ({ iv, r })))
    .filter(
      ({ iv, r }) =>
        (scope === "all" ||
          (scope === "today"
            ? iv.date.slice(0, 10) === tehranDay().toISOString().slice(0, 10) &&
              iv.status === "SCHEDULED"
            : scope === "due"
              ? iv.status === "SCHEDULED" &&
                instant(iv.date, iv.startTime) <= Date.now()
              : iv.status === scope)) &&
        [
          iv.interviewer,
          iv.stageName,
          iv.candidateName,
          iv.candidateNameEn,
          r.positionTitle,
          r.positionTitleEn,
          r.code,
        ]
          .join(" ")
          .toLowerCase()
          .includes(query.trim().toLowerCase()),
    )
    .sort(
      (a, b) =>
        instant(a.iv.date, a.iv.startTime) - instant(b.iv.date, b.iv.startTime),
    );
  return (
    <div className="flex flex-col h-full min-h-0">
      <div
        className="shrink-0 px-5 py-2"
        style={{ borderBottom: "1px solid var(--soul-border)" }}
      >
        <div className="flex flex-wrap gap-2 text-xs">
          <input
            className="soul-input"
            style={{ maxWidth: 360 }}
            placeholder={pick(
              "جست‌وجوی فرد، شغل یا مصاحبه‌کننده",
              "Applicant, role or interviewer",
            )}
            value={query}
            onChange={(e) => search(e.target.value)}
          />
          {[
            ["all", "همه", "All"],
            ["today", "امروز", "Today"],
            ["due", "منتظر ثبت نتیجه", "Awaiting feedback"],
            ["SCHEDULED", "برنامه‌ریزی شده", "Scheduled"],
            ["COMPLETED", "برگزار شده", "Completed"],
            ["CANCELLED", "لغو و غیبت", "Cancelled / absent"],
          ].map(([k, fa, en]) => (
            <button
              key={k}
              className="px-3 py-1 rounded-xl"
              style={{
                background: scope === k ? "#633bd2" : "var(--soul-surface)",
                color: scope === k ? "white" : "inherit",
              }}
              onClick={() => filter(k)}
            >
              {pick(fa, en)}
            </button>
          ))}
        </div>
        <p
          className="text-[11.5px]"
          style={{ color: "var(--soul-text-muted)" }}
        >
          {num(rows.length)} {t("ta.countInterviews")}
        </p>
      </div>
      <div className="flex-1 soul-scroll px-5 py-4 flex flex-col gap-3">
        {rows.length === 0 ? (
          <EmptyState title={t("ta.noInterviewsYet")} />
        ) : null}
        {rows.map(({ iv, r }) => (
          <div
            key={iv.id}
            className="soul-card px-3.5 py-3 flex items-start gap-3"
          >
            <span className="text-[18px] mt-0.5">
              {iv.type === "PHONE" ? "📞" : iv.type === "ONLINE" ? "💻" : "🏢"}
            </span>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-semibold text-[13px]">
                  <a
                    href={
                      "/talent?request=" + r.id + "#candidate-" + iv.candidateId
                    }
                  >
                    {pick(iv.candidateName, iv.candidateNameEn)} ·{" "}
                    {iv.stageName} ↗
                  </a>
                </span>
                <Badge
                  tone={
                    iv.status === "COMPLETED"
                      ? "APPROVED"
                      : iv.status === "CANCELLED"
                        ? "REJECTED"
                        : "PENDING"
                  }
                >
                  {iv.result === "NO_SHOW"
                    ? pick("عدم حضور", "Absent")
                    : iv.status === "SCHEDULED"
                      ? pick("برنامه‌ریزی شده", "Scheduled")
                      : iv.status === "COMPLETED"
                        ? pick("برگزار شده", "Completed")
                        : pick("لغو شده", "Cancelled")}
                </Badge>
              </div>
              <p
                className="text-[11.5px] mt-0.5"
                style={{ color: "var(--soul-text-muted)" }}
              >
                {pick(r.positionTitle, r.positionTitleEn)}
                {iv.interviewer ? ` · ${iv.interviewer}` : ""}
              </p>
            </div>
            <div className="text-end shrink-0">
              <p className="text-[11.5px] font-medium">
                {formatDate(iv.date, locale)}
              </p>
              <p
                className="text-[10px]"
                style={{ color: "var(--soul-text-muted)" }}
              >
                {iv.startTime}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ═══════════════ Offers ═══════════════ */

export function OffersView({ requests }: { requests: Request[] }) {
  const { t, pick, num, money, locale } = useLocale();

  const rows = useMemo(
    () => requests.filter((r) => r.stage === 5 || r.offer !== null),
    [requests],
  );

  return (
    <div className="flex flex-col h-full min-h-0">
      <div className="shrink-0 px-5 py-2" style={{ borderBottom: "1px solid var(--soul-border)" }}>
        <p className="text-[11.5px]" style={{ color: "var(--soul-text-muted)" }}>
          {num(rows.length)} {t("ta.countOffers")}
        </p>
      </div>
      <div className="flex-1 soul-scroll px-5 py-4 flex flex-col gap-3">
        {rows.length === 0 ? <EmptyState title={t("ta.noOffersYet")} /> : null}
        {rows.map((r) => (
          <div key={r.id} className="soul-card p-4 flex flex-col gap-3">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="font-semibold text-[13px] truncate">{pick(r.positionTitle, r.positionTitleEn)}</p>
                <p className="text-[11.5px] mt-0.5" style={{ color: "var(--soul-text-muted)" }}>
                  {pick(r.departmentName, r.departmentNameEn)} · {r.code}
                </p>
              </div>
              <StageBadge stage={r.stage} />
            </div>

            {r.offer ? (
              <div
                className="flex items-center gap-3 px-2.5 py-2.5 rounded-lg"
                style={{ background: "var(--soul-elevated)", border: "1px solid var(--soul-border)" }}
              >
                <Avatar name={pick(r.offer.candidateName, r.offer.candidateNameEn)} size={30} />
                <div className="flex-1 min-w-0">
                  <p className="text-[12.5px] font-medium truncate">{pick(r.offer.candidateName, r.offer.candidateNameEn)}</p>
                  <p className="text-[11px]" style={{ color: "var(--soul-text-muted)" }}>
                    {money(r.offer.salary)}
                  </p>
                </div>
                <Badge tone={r.offer.status === "SIGNED" ? "APPROVED" : "ACTIVE"}>
                  {enumLabel("requestStatus", r.offer.status, locale) || r.offer.status}
                </Badge>
              </div>
            ) : (
              r.candidates
                .filter((c) => c.status === "FINAL" || c.status === "HIRED")
                .map((c) => (
                  <div
                    key={c.id}
                    className="flex items-center gap-3 px-2.5 py-2.5 rounded-lg"
                    style={{ background: "var(--soul-elevated)", border: "1px solid var(--soul-border)" }}
                  >
                    <Avatar name={pick(c.name, c.nameEn)} size={30} />
                    <div className="flex-1 min-w-0">
                      <p className="text-[12.5px] font-medium truncate">{pick(c.name, c.nameEn)}</p>
                      <p className="text-[11px]" dir="ltr" style={{ color: "var(--soul-text-muted)" }}>
                        {c.email}
                      </p>
                    </div>
                    <Badge tone={candidateTone(c.status)}>{enumLabel("candidateStatus", c.status, locale)}</Badge>
                  </div>
                ))
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

/* ═══════════════ The five-step process navigator ═══════════════ */

/**
 * Stages already reached can be revisited; the ones ahead stay shut. The stage
 * being viewed is highlighted independently of the stage the request is on, so
 * looking back at an earlier step never moves the request.
 */
export function ProcessNav({
  stage,
  status,
  viewStage,
  onView,
}: {
  stage: number;
  status: string;
  viewStage: number;
  onView: (n: number) => void;
}) {
  const { t, num } = useLocale();
  const closed = status === "CLOSED";
  const cancelled = status === "CANCELLED" || status === "REJECTED";

  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map((n) => {
        const done = closed || n < stage;
        const current = n === stage && !closed && !cancelled;
        const viewing = n === viewStage;
        const reachable = n <= stage || closed;
        return (
          <button
            key={n}
            type="button"
            disabled={!reachable}
            onClick={() => reachable && onView(n)}
            className="flex-1 flex flex-col items-center gap-1.5 px-2 py-2.5 rounded-xl"
            style={{
              background: viewing ? "color-mix(in srgb, var(--soul-primary) 12%, transparent)" : "transparent",
              border: `1px solid ${viewing ? "color-mix(in srgb, var(--soul-primary) 30%, transparent)" : "transparent"}`,
              opacity: reachable ? 1 : 0.35,
              cursor: reachable ? "pointer" : "not-allowed",
            }}
          >
            <span
              className="w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold"
              style={{
                background: cancelled
                  ? "rgba(239,68,68,0.2)"
                  : done
                    ? "var(--soul-filled)"
                    : current
                      ? "var(--soul-primary)"
                      : "var(--soul-surface)",
                color: cancelled ? "#f87171" : done || current ? "#fff" : "var(--soul-text-muted)",
                border: done || current || cancelled ? "none" : "1px solid var(--soul-border)",
                boxShadow: current ? "0 0 0 3px color-mix(in srgb, var(--soul-primary) 25%, transparent)" : "none",
              }}
            >
              {done && !cancelled ? "✓" : num(n)}
            </span>
            <span
              className="text-[9px] font-medium leading-tight text-center hidden sm:block"
              style={{
                color: viewing
                  ? "var(--soul-primary-hover)"
                  : done
                    ? "var(--soul-filled)"
                    : current
                      ? "var(--soul-primary-hover)"
                      : "var(--soul-text-muted)",
              }}
            >
              {t(STAGE_KEYS[n - 1])}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/** One line saying what this stage is waiting on. */
export function ContextualLine({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div
      className="flex items-center gap-3 px-4 py-2.5 rounded-xl"
      style={{ background: "var(--soul-surface)", border: "1px solid var(--soul-border)" }}
    >
      <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: "var(--soul-primary)" }} />
      <p className="text-[12px] flex-1" style={{ color: "var(--soul-text-secondary)" }}>
        {message}
      </p>
    </div>
  );
}

export type { TalentBoard };
