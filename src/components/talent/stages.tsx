"use client";
import { ValidatedForm, readForm } from "@/components/ui/validated-form";

import {calendar,ready,instant,type Change} from "@/lib/interview";
import {tehranDay} from "@/lib/jalali";
import type {InterviewRow} from "@/server/queries/talent";
import Link from "next/link";
import { useState } from "react";
import type { CandidateRow, RequestRow, TalentBoard } from "@/server/queries/talent";
import { useLocale } from "@/i18n/client";
import { Badge, Button, Field, Input, Modal, ProgressBar, SectionTitle, Textarea, Avatar, EmptyState } from "@/components/ui/kit";
import { EnumSelect, FormEnumSelect, FormSelect, SoulSelect } from "@/components/ui/soul-select";
import type { EnumName } from "@/i18n/enums";
import { CheckIcon, PlusIcon, SparkIcon, XIcon } from "@/components/shell/icons";
import { formatDate, isoDate } from "@/lib/utils";
import { priorityLabel } from "./request-card";
import type { TKey } from "@/i18n/locale";

export type Run = (fn: () => Promise<{ ok: boolean; error?: string }>, after?: () => void) => void;

export interface StageProps {
  request: RequestRow;
  board: TalentBoard;
  run: Run;
  pending: boolean;
  canApproveJd: boolean;
  canDecideCandidate: boolean;
  canManageInterview: boolean;
  canRecordInterview: boolean;
  canManageOffer: boolean;
  canEditJd: boolean;
  myRole: string;
  actions: TalentActions;
}

export interface TalentActions {
  editPendingRequest: (id: string, salaryRange: string, priority: string) => Promise<{ ok: boolean; error?: string }>;
  decideApproval: (requestId: string, approvalId: string, decision: "APPROVE" | "REJECT", note?: string) => Promise<{ ok: boolean; error?: string }>;
  cancelRequest: (requestId: string, reason: string) => Promise<{ ok: boolean; error?: string }>;
  saveJobDescription: (requestId: string, values: Record<string, string>) => Promise<{ ok: boolean; error?: string }>;
  draftJobDescriptionWithAI: (requestId: string) => Promise<{ ok: boolean; error?: string; data?: Record<string, unknown> }>;
  publishJob: (requestId: string, channels: string[]) => Promise<{ ok: boolean; error?: string }>;
  setPublishingStatus: (requestId: string, status: "PAUSED" | "PUBLISHED" | "CLOSED") => Promise<{ ok: boolean; error?: string }>;
  addCandidate: (input: { candidateId?: string; requestId: string; name: string; nameEn: string; email: string; phone?: string; source?: string; resumeText: string }) => Promise<{ ok: boolean; error?: string }>;
  decideCandidate: (candidateId: string, decision: "SELECT" | "REJECT" | "RESTORE") => Promise<{ ok: boolean; error?: string }>;
  advanceToInterviews: (requestId: string) => Promise<{ ok: boolean; error?: string }>;
  scheduleInterview: (input: Parameters<typeof scheduleStub>[0]) => Promise<{ ok: boolean; error?: string }>;
  recordInterviewResult: (input: { interviewId: string; result: "PASS" | "FAIL"; score: number; strengths?: string; weaknesses?: string; notes?: string }) => Promise<{ ok: boolean; error?: string }>;
  changeInterview: (requestId:string,candidateId:string,mode:Change,reason:string,iv?:string) => Promise<{ ok: boolean; error?: string }>;
  addCandidateTask: (candidateId: string, title: string) => Promise<{ ok: boolean; error?: string }>;
  toggleCandidateTask: (taskId: string) => Promise<{ ok: boolean; error?: string }>;
  selectFinalCandidate: (requestId: string, candidateId: string) => Promise<{ ok: boolean; error?: string }>;
  saveOffer: (input: { requestId: string; candidateId: string; salary: number; probationSalary: number; probationMonths: number; benefits: string; startDate: string; contractMonths: number; contractType: string }) => Promise<{ ok: boolean; error?: string }>;
  finalizeContract: (requestId: string) => Promise<{ ok: boolean; error?: string }>;
  setHiringOwner: (requestId: string, employeeId: string) => Promise<{ ok: boolean; error?: string }>;
}

declare function scheduleStub(input: {
  replaceId?:string;
  requestId: string;
  candidateId: string;
  stageName: string;
  type: "PHONE" | "ONLINE" | "IN_PERSON";
  interviewer: string;
  date: string;
  startTime: string;
  endTime?: string;
  location?: string;
  meetingLink?: string;
}): void;

function Panel({ title, action, children }: { title: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="soul-card p-4">
      <SectionTitle action={action}>{title}</SectionTitle>
      {children}
    </section>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-baseline gap-2 text-[12.5px] py-1">
      <span style={{ color: "var(--soul-text-muted)" }}>{label}:</span>
      <span className="font-medium min-w-0">{children}</span>
    </div>
  );
}

/* ═══════════════ Stage 01 ═══════════════ */

export function Stage1({ request, board, run, pending, myRole, actions, canCancel }: StageProps & { canCancel: boolean }) {
  const { t, pick, locale, num } = useLocale();
  const [editRequest, setEditRequest] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [ownerOpen, setOwnerOpen] = useState(false);
  const [ownerId, setOwnerId] = useState(request.hiringOwnerId ?? "");

  return (
    <div className="flex flex-col gap-4">
      <Modal open={editRequest} title={t("ta.requestDetails")} onClose={() => setEditRequest(false)}>
        <ValidatedForm className="flex flex-col gap-3" onSubmit={e => {
          e.preventDefault();
          const f = readForm(e.currentTarget);
          run(() => actions.editPendingRequest(request.id, String(f.get("salaryRange") ?? "").trim(), String(f.get("priority"))),
            () => setEditRequest(false));
        }}>
          <Field label={t("org.salaryRange")}><Input name="salaryRange" defaultValue={request.salaryRange ?? ""} /></Field>
          <Field label={t("ta.priority")}><FormEnumSelect name="priority" enumName="priority" required defaultValue={request.priority} /></Field>
          <p className="text-xs">{locale === "fa" ? "تغییر مبلغ یا اولویت، تأییدهای قبلی را برای بررسی مجدد برمی‌گرداند." : "Changing budget or priority requires fresh approvals."}</p>
          <Button type="submit" variant="primary" disabled={pending}>{t("save")}</Button>
        </ValidatedForm>
      </Modal>
      <Panel title={t("ta.requestDetails")} action={canCancel && request.stage === 1 && request.status === "PENDING"
        ? <Button size="sm" onClick={() => setEditRequest(true)}>{t("edit")}</Button> : null}>
        <div className="grid gap-x-8 gap-y-0 sm:grid-cols-2">
          <Row label={t("ta.position")}>{pick(request.positionTitle, request.positionTitleEn)}</Row>
          <Row label={t("ta.department")}>{pick(request.departmentName, request.departmentNameEn)}</Row>
          <Row label={t("ta.salary")}>{request.salaryRange || "—"}</Row>
          <Row label={t("ta.reason")}>{request.reason === "REPLACEMENT" ? t("org.reasonReplacement") : t("org.reasonNew")}</Row>
          <Row label={t("ta.priority")}>{priorityLabel(request.priority, locale)}</Row>
          <Row label={t("ta.requestedBy")}>{pick(request.requestedByName, request.requestedByNameEn)}</Row>
        </div>
      </Panel>

      <Panel
        title={t("ta.hiringOwner")}
        action={
          canCancel ? (
            <Button size="sm" onClick={() => setOwnerOpen(true)}>
              {t("ta.changeOwner")}
            </Button>
          ) : null
        }
      >
        {request.hiringOwnerName ? (
          <div className="flex items-center gap-3 px-3 py-2.5 rounded-lg" style={{ background: "var(--soul-surface)" }}>
            <Avatar name={pick(request.hiringOwnerName, request.hiringOwnerNameEn)} size={28} />
            <span className="flex flex-col min-w-0 flex-1">
              <span className="text-[12.5px] font-medium truncate-1">
                {pick(request.hiringOwnerName, request.hiringOwnerNameEn)}
              </span>
            </span>
            <Badge tone="ACTIVE">{t("ta.hiringOwner")}</Badge>
          </div>
        ) : (
          <p className="text-[12px]" style={{ color: "var(--soul-hiring)" }}>
            ⚠ {t("ta.noHiringOwner")}
          </p>
        )}
      </Panel>

      {request.status === "PENDING" && <p className="text-xs">
        {locale === "fa" ? "برای رفتن به مرحله بعد، منتظر تأیید این نقش‌ها هستیم — " : "Waiting for approval from "}
        {request.approvals.filter(a => a.status === "PENDING").map(a => t(`role.${a.role}` as TKey)).join("، ")}
      </p>}
      {myRole === "FINANCE_MANAGER" && request.status === "APPROVED" && <p className="text-xs">
        {locale === "fa" ? "تأیید مالی ثبت شده است. ادامهٔ فرایند با منابع انسانی است." : "Finance approval recorded. HR handles the next steps."}
      </p>}
      <Panel title={t("ta.approvalChain")}>
        <div className="flex flex-col gap-2">
          {request.approvals.map((a) => {
            const mine = a.role === myRole && a.status === "PENDING" && request.status === "PENDING";
            return (
              <div key={a.id} className="flex flex-wrap items-center gap-3 px-3 py-2.5 rounded-lg" style={{ background: "var(--soul-surface)" }}>
                <Avatar name={a.actorName ?? a.role} size={28} />
                <span className="flex flex-col min-w-0 flex-1">
                  <span className="text-[12.5px] font-medium truncate-1">{a.actorName ?? t(`role.${a.role}` as TKey)}</span>
                  <span className="text-[10.5px]" style={{ color: "var(--soul-text-muted)" }}>
                    {t(`role.${a.role}` as TKey)}
                    {a.decidedAt ? ` · ${formatDate(a.decidedAt, locale)}` : ""}
                  </span>
                </span>
                {mine ? (
                  <span className="flex max-sm:w-full items-center gap-1.5">
                    <Button size="sm" variant="primary" disabled={pending} onClick={() => run(() => actions.decideApproval(request.id, a.id, "APPROVE"))}>
                      <CheckIcon /> {t("ta.approve")}
                    </Button>
                    <Button size="sm" variant="danger" disabled={pending} onClick={() => run(() => actions.decideApproval(request.id, a.id, "REJECT"))}>
                      <XIcon /> {t("ta.reject")}
                    </Button>
                  </span>
                ) : (
                  <Badge tone={a.status}>{a.status === "APPROVED" ? t("ta.approve") : a.status === "REJECTED" ? t("ta.reject") : t("pending")}</Badge>
                )}
              </div>
            );
          })}
        </div>
      </Panel>

      {canCancel && ["PENDING", "APPROVED"].includes(request.status) ? (
        <div>
          <Button onClick={() => setCancelOpen(true)}>{t("ta.cancelRequest")}</Button>
        </div>
      ) : null}

      <Modal
        open={ownerOpen}
        title={t("ta.hiringOwner")}
        onClose={() => setOwnerOpen(false)}
        width={420}
        footer={
          <>
            <Button onClick={() => setOwnerOpen(false)}>{t("cancel")}</Button>
            <Button
              variant="primary"
              disabled={pending}
              onClick={() => {
                run(() => actions.setHiringOwner(request.id, ownerId), () => setOwnerOpen(false));
              }}
            >
              {t("save")}
            </Button>
          </>
        }
      >
        <Field label={t("ta.hiringOwner")}>
          <SoulSelect
            value={ownerId}
            onChange={setOwnerId}
            searchable
            placeholder="—"
            ariaLabel={t("ta.hiringOwner")}
            options={board.interviewers.map((x) => ({ value: x.id, label: pick(x.name, x.nameEn) }))}
          />
        </Field>
      </Modal>

      <Modal
        open={cancelOpen}
        title={t("ta.cancelRequest")}
        onClose={() => setCancelOpen(false)}
        footer={
          <>
            <Button onClick={() => setCancelOpen(false)}>{t("cancel")}</Button>
            <Button variant="danger" type="submit" form="ta-cancel" disabled={pending}>
              {t("confirm")}
            </Button>
          </>
        }
      >
        <ValidatedForm
          id="ta-cancel"
          onSubmit={(e) => {
            e.preventDefault();
            const f = readForm(e.currentTarget);
            run(() => actions.cancelRequest(request.id, String(f.get("reason") ?? "")), () => setCancelOpen(false));
          }}
        >
          <Field label={t("org.cancelReason")}>
            <Textarea name="reason" required />
          </Field>
        </ValidatedForm>
      </Modal>

      <p className="text-[11px]" style={{ color: "var(--soul-text-muted)" }}>
        {t("ta.timeline")}: {num(request.activities.length)}
      </p>
    </div>
  );
}

/* ═══════════════ Stage 02 ═══════════════ */

type JdField = {
  key: string;
  fa: string;
  en: string;
  type?: "number" | "date" | "textarea" | "enum";
  enumName?: EnumName;
  required?: boolean;
};

// Labels are per-language, and every choice field names an internal enum so
// the option list is localized rather than showing raw values.
const JD_FIELDS: JdField[] = [
  { key: "jobTitle", fa: "عنوان شغلی", en: "Job title", required: true },
  { key: "employmentType", fa: "نوع همکاری", en: "Employment type", type: "enum", enumName: "employmentType", required: true },
  { key: "gender", fa: "جنسیت", en: "Gender", type: "enum", enumName: "gender" },
  { key: "ageMin", fa: "حداقل سن", en: "Min age", type: "number" },
  { key: "ageMax", fa: "حداکثر سن", en: "Max age", type: "number" },
  { key: "city", fa: "شهر", en: "City", required: true },
  { key: "address", fa: "آدرس", en: "Address" },
  { key: "salaryMin", fa: "حداقل حقوق", en: "Salary min", type: "number", required: true },
  { key: "salaryMax", fa: "حداکثر حقوق", en: "Salary max", type: "number", required: true },
  { key: "workLevel", fa: "سطح کاری", en: "Work level", type: "enum", enumName: "workLevel", required: true },
  { key: "experienceYears", fa: "سابقه (سال)", en: "Experience (years)", type: "number", required: true },
  { key: "fieldOfStudy", fa: "رشته تحصیلی", en: "Field of study", required: true },
  { key: "minDegree", fa: "حداقل مدرک", en: "Minimum degree", type: "enum", enumName: "degree", required: true },
  { key: "workDays", fa: "روزهای کاری", en: "Work days", required: true },
  { key: "workHours", fa: "ساعت کاری", en: "Work hours", required: true },
  { key: "startDeadline", fa: "ددلاین شروع", en: "Start deadline", type: "date" },
  { key: "militaryStatus", fa: "وضعیت نظام وظیفه", en: "Military status", type: "enum", enumName: "military" },
  { key: "skills", fa: "مهارت‌ها (با ویرگول)", en: "Skills (comma separated)" },
  { key: "description", fa: "شرح شغلی", en: "Description", type: "textarea", required: true },
];

export function Stage2({ request, board, run, pending, canEditJd, canApproveJd, actions }: StageProps) {
  const { t, num, locale } = useLocale();
  const [editing, setEditing] = useState(false);
  const [aiBusy, setAiBusy] = useState(false);
  const [draftError, setDraftError] = useState(false);
  const [draftVersion, setDraftVersion] = useState(0);
  const [draft, setDraft] = useState<Record<string, string> | null>(null);
  const jd = request.jd;

  const published = jd?.status === "PUBLISHED";
  const channels = jd?.channels ?? [];
  const active = request.status === "APPROVED" && request.stage === 2;
  const connected = board.connectors.filter(c => c.status === "CONNECTED").map(c => c.key);
  const [picked, setPicked] = useState<string[] | null>(null);
  const chosen = (picked ?? (channels.length ? channels : connected.slice(0, 3))).filter(key => connected.includes(key));
  const missing = JD_FIELDS.filter(f => f.required && (!jd || jd.missing.includes(f.key)));
  const closeEditor = () => { setEditing(false); setDraft(null); setDraftError(false); };

  return (
    <div className="flex flex-col gap-4">
      <Panel
        title={t("ta.jdCompletion")}
        action={
          canEditJd && request.status === "APPROVED" ? (
            <Button size="sm" onClick={() => setEditing(true)}>
              {t("ta.editJD")}
            </Button>
          ) : null
        }
      >
        <div className="flex items-center gap-3">
          <ProgressBar value={jd?.completion ?? 0} tone={jd?.completion === 100 ? "var(--soul-filled)" : undefined} />
          <span className="text-[12px] tabular font-semibold shrink-0">{num(jd?.completion ?? 0)}%</span>
        </div>
        {missing.length > 0 ? (
          <p className="text-[11.5px] mt-2" style={{ color: "var(--soul-hiring)" }}>
            {num(missing.length)} {t("ta.fieldsRemaining")} — {missing.map(f => locale === "fa" ? f.fa : f.en).join(locale === "fa" ? "، " : ", ")}
          </p>
        ) : null}
        {jd?.description ? (
          <p className="text-[12px] leading-7 mt-3" style={{ color: "var(--soul-text-secondary)" }}>
            {jd.description}
          </p>
        ) : null}
        {jd?.skills.length ? (
          <div className="flex flex-wrap gap-1.5 mt-3">
            {jd.skills.map((s) => (
              <Badge key={s} tone="DRAFT">
                {s}
              </Badge>
            ))}
          </div>
        ) : null}
      </Panel>

      <Panel title={t("ta.publishChannels")}>
        {active && <p className="text-xs mb-3 leading-6">
          {locale === "fa"
            ? "برای ورود به مرحلهٔ ۳، شرح شغل را کامل و ذخیره کنید. سپس مدیر منابع انسانی باید آگهی را در حداقل یک کانال متصل منتشر کند."
            : "Complete and save the job description. HR must publish it on a connected channel to enter stage 3."}
        </p>}
        <div className="flex flex-col gap-2">
          {board.connectors.map((c) => {
            const on = (active ? chosen : channels).includes(c.key);
            const connected = c.status === "CONNECTED";
            return (
              <div key={c.key} className="flex items-center gap-2.5 px-3 py-2 rounded-lg" style={{ background: "var(--soul-surface)" }}>
                {active && connected && canApproveJd && <input type="checkbox" checked={on}
                  aria-label={locale === "fa" ? c.name : c.nameEn}
                  onChange={() => setPicked(on ? chosen.filter(k => k !== c.key) : [...chosen, c.key])} />}
                <span className="status-dot" style={{ background: connected ? "var(--soul-filled)" : "var(--soul-vacant)" }} />
                <span className="text-[12.5px] flex-1 truncate-1">{locale === "fa" ? c.name : c.nameEn}</span>
                {!connected ? (
                  <a href="/settings?tab=connectors" className="text-[11px]" style={{ color: "var(--soul-primary-hover)" }}>
                    {t("ta.connectInSettings")}
                  </a>
                ) : on ? (
                  <Badge tone="APPROVED">{t("set.conn.CONNECTED")}</Badge>
                ) : (
                  <span className="text-[11px]" style={{ color: "var(--soul-text-muted)" }}>
                    —
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {active && canApproveJd && !chosen.length && <p className="soul-field-error" role="alert">
          {locale === "fa" ? "یک کانال متصل را انتخاب کنید یا از تنظیمات به آن متصل شوید." : "Select a connected channel or connect one in Settings."}
        </p>}
        {canApproveJd && request.status === "APPROVED" && (active || request.stage === 3) ? (
          <div className="flex items-center gap-2 mt-3 flex-wrap">
            {active ? (
              <Button
                variant="primary"
                disabled={pending || missing.length > 0 || !chosen.length}
                onClick={() => run(() => actions.publishJob(request.id, chosen))}
              >
                {t("ta.publish")} · {locale === "fa" ? "ورود به مرحلهٔ ۳" : "Go to stage 3"}
              </Button>
            ) : published ? (
              <>
                <Button disabled={pending} onClick={() => run(() => actions.setPublishingStatus(request.id, "PAUSED"))}>
                  {t("ta.pausePublishing")}
                </Button>
                <Button disabled={pending} onClick={() => run(() => actions.setPublishingStatus(request.id, "CLOSED"))}>
                  {t("ta.closeJob")}
                </Button>
              </>
            ) : null}
            {jd?.status === "PAUSED" ? (
              <Button variant="primary" disabled={pending} onClick={() => run(() => actions.setPublishingStatus(request.id, "PUBLISHED"))}>
                {t("ta.publish")}
              </Button>
            ) : null}
          </div>
        ) : null}
      </Panel>

      <Modal
        open={editing}
        title={t("ta.editJD")}
        width={720}
        onClose={closeEditor}
        footer={
          <>
            <Button
              disabled={aiBusy}
              onClick={async () => {
                const form = document.getElementById("jd-form");
                if (!(form instanceof HTMLFormElement)) return;
                setAiBusy(true);
                setDraftError(false);
                const res = await actions.draftJobDescriptionWithAI(request.id).catch(() => null);
                setAiBusy(false);
                if (!form.isConnected) return;
                if (res?.ok && res.data) {
                  const d = res.data;
                  const fields = readForm(form);
                  setDraftVersion(v => v + 1);
                  setDraft({
                    ...Object.fromEntries(Array.from(fields, ([k,v]) => [k, String(v)])),
                    description: String(d.description ?? ""),
                    skills: Array.isArray(d.skills) ? (d.skills as string[]).join("، ") : "",
                    experienceYears: String(d.experienceYears ?? ""),
                    minDegree: String(d.minDegree ?? ""),
                    fieldOfStudy: String(d.fieldOfStudy ?? ""),
                    workDays: String(d.workDays ?? ""),
                    workHours: String(d.workHours ?? ""),
                  });
                } else setDraftError(true);
              }}
            >
              <SparkIcon /> {aiBusy ? t("loading") : t("ta.aiDraft")}
            </Button>
            <div className="flex-1" />
            <Button onClick={closeEditor}>{t("cancel")}</Button>
            <Button variant="primary" type="submit" form="jd-form" disabled={pending || aiBusy}>
              {t("save")}
            </Button>
          </>
        }
      >
        <ValidatedForm
          id="jd-form" key={draftVersion}
          className="grid gap-3 sm:grid-cols-2"
          onSubmit={(e) => {
            e.preventDefault();
            const f = readForm(e.currentTarget);
            const values: Record<string, string> = {};
            f.forEach((v, k) => {
              values[k] = String(v);
            });
            run(() => actions.saveJobDescription(request.id, values), closeEditor);
          }}
        >
          {draftError && <p className="soul-field-error sm:col-span-2" role="alert">
            {locale === "fa" ? "پیش‌نویس آماده نشد. دوباره تلاش کنید یا فرم را دستی تکمیل کنید." : "Draft unavailable. Retry or complete the form manually."}
          </p>}
          {JD_FIELDS.map((field) => {
            const current =
              draft?.[field.key] ??
              (jd ? String((jd as unknown as Record<string, unknown>)[field.key] ?? "") : "");
            const value =
              field.key === "skills" && !draft?.skills ? (jd?.skills ?? []).join("، ") : field.type === "date" ? isoDate(current) : current === "null" ? "" : current;
            return (
              <Field key={field.key} label={locale === "fa" ? field.fa : field.en} className={field.type === "textarea" ? "sm:col-span-2" : undefined}>
                {field.type === "textarea" ? (
                  <Textarea name={field.key} defaultValue={value} required={field.required} />
                ) : field.type === "enum" ? (
                  <FormEnumSelect
                    name={field.key}
                    defaultValue={value}
                    enumName={field.enumName!}
                    required={field.required}
                    placeholder="—"
                  />
                ) : (
                  <Input name={field.key} type={field.type ?? "text"} defaultValue={value} required={field.required} />
                )}
              </Field>
            );
          })}
          <input type="hidden" name="departmentName" value={request.departmentName} />
        </ValidatedForm>
      </Modal>
    </div>
  );
}

/* ═══════════════ Stage 03 — Candidate Hub ═══════════════ */

export function Stage3({ request, board, run, pending, myRole, canDecideCandidate, actions }: StageProps) {
  const { t, pick, num, locale } = useLocale();
  const [filter, setFilter] = useState<"ALL" | "RECOMMENDED" | "SELECTED" | "REJECTED">("ALL");
  const [detail, setDetail] = useState<CandidateRow | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [editing, setEditing] = useState<CandidateRow | null>(null);
  const closeCandidate = () => { setEditing(null); setAddOpen(false); };

  const visible = request.candidates.filter((c) => {
    if (filter === "REJECTED") return c.status === "REJECTED";
    if (c.hidden) return false;
    if (filter === "RECOMMENDED") return c.aiScore >= 80;
    if (filter === "SELECTED") return ["SELECTED", "IN_INTERVIEW", "FINAL", "HIRED"].includes(c.status);
    return true;
  });

  const counts = {
    total: request.candidates.filter((c) => !c.hidden).length,
    matched: request.candidates.filter((c) => !c.hidden && c.aiScore >= 80).length,
    selected: request.candidates.filter((c) => ["SELECTED", "IN_INTERVIEW", "FINAL", "HIRED"].includes(c.status)).length,
    rejected: request.candidates.filter((c) => c.status === "REJECTED").length,
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <p className="col-span-full text-xs">{pick("در تحلیل جدید درصد، میزان ذکر مهارت‌ها در رزومه است. صفر می‌تواند به معنی نبود معیار باشد. انتخاب و رد با شماست.","New scores show skill mentions. Zero may indicate missing criteria. A human makes every selection decision.")}</p>
        <MiniStat value={num(counts.total)} label={t("ta.candidatesTotal")} />
        <MiniStat value={num(counts.matched)} label={t("ta.aiMatched")} tone="var(--soul-ai)" />
        <MiniStat value={num(counts.selected)} label={t("ta.selected")} tone="var(--soul-filled)" />
        <MiniStat value={num(counts.rejected)} label={t("ta.rejected")} tone="var(--soul-error)" />
      </div>

      <div className="flex items-center gap-2 flex-wrap">
        {(["ALL", "RECOMMENDED", "SELECTED", "REJECTED"] as const).map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            className="px-3 h-7 rounded-lg text-[11.5px] font-medium transition-colors"
            style={{
              background: filter === f ? "var(--soul-primary)" : "var(--soul-surface)",
              color: filter === f ? "#fff" : "var(--soul-text-secondary)",
              border: `1px solid ${filter === f ? "var(--soul-primary)" : "var(--soul-border)"}`,
            }}
          >
            {f === "ALL" ? t("all") : f === "RECOMMENDED" ? t("ta.recommended") : f === "SELECTED" ? t("ta.selected") : t("ta.rejected")}
          </button>
        ))}
        <div className="flex-1" />
        {["CEO","HR_MANAGER"].includes(myRole) && request.jd?.status==="PUBLISHED" && <a className="text-sm font-bold text-primary" href={"/resumes?job="+encodeURIComponent(request.id)}>{pick("انتخاب از بانک یا بارگذاری رزومه","Import or choose resume")}</a>}
        {canDecideCandidate && request.jd?.status === "PUBLISHED" && <Button size="sm" onClick={() => setAddOpen(true)}>
          <PlusIcon /> {t("add")}
        </Button>}
      </div>

      {visible.length === 0 ? (
        <EmptyState title={t("empty")} />
      ) : (
        <div className="flex flex-col gap-2">
          {visible.map((c) => (
            <div key={c.id} className="soul-card p-3 flex items-start gap-3">
              <Avatar name={pick(c.name, c.nameEn)} size={34} />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[13px] font-semibold">{pick(c.name, c.nameEn)}</span>
                  <Badge tone={c.aiScore >= 85 ? "APPROVED" : c.aiScore >= 70 ? "PENDING" : "REJECTED"}>
                    {t("ta.aiScore")} {num(c.aiScore)}
                  </Badge>
                  {c.status === "SELECTED" || c.status === "IN_INTERVIEW" ? <Badge tone="ACTIVE">{t("ta.selected")}</Badge> : null}
                  {c.status === "REJECTED" ? <Badge tone="REJECTED">{t("ta.rejected")}</Badge> : null}
                </div>
                <p className="text-[11.5px] mt-1 leading-6" style={{ color: "var(--soul-text-secondary)" }}>
                  {pick(c.resumeSummary, c.resumeSummaryEn)}
                </p>
                <div className="flex items-center gap-1.5 flex-wrap mt-1.5">
                  {c.skills.slice(0, 5).map((s) => (
                    <span key={s} className="text-[10px] px-1.5 py-0.5 rounded" style={{ background: "var(--soul-surface)", color: "var(--soul-text-muted)" }}>
                      {s}
                    </span>
                  ))}
                  {c.experience ? (
                    <span className="text-[10px]" style={{ color: "var(--soul-text-muted)" }}>
                      · {c.experience}
                    </span>
                  ) : null}
                </div>
              </div>
              <div className="flex flex-col gap-1.5 shrink-0">
                <Button size="sm" onClick={() => setDetail(c)}>
                  {t("ta.viewResume")}
                </Button>
                {canDecideCandidate && request.jd?.status === "PUBLISHED" && !c.hidden && (
                  <Button size="sm" onClick={() => { setEditing(c); setAddOpen(true); }}>{t("edit")}</Button>
                )}
                {canDecideCandidate && c.status !== "REJECTED" && !["FINAL", "HIRED"].includes(c.status) ? (
                  <div className="flex gap-1.5">
                    <Button size="sm" variant="primary" disabled={pending} onClick={() => run(() => actions.decideCandidate(c.id, "SELECT"))}>
                      {t("ta.select")}
                    </Button>
                    <Button size="sm" variant="danger" disabled={pending} onClick={() => run(() => actions.decideCandidate(c.id, "REJECT"))}>
                      {t("ta.reject")}
                    </Button>
                  </div>
                ) : null}
                {canDecideCandidate && c.status === "REJECTED" ? (
                  <Button size="sm" disabled={pending} onClick={() => run(() => actions.decideCandidate(c.id, "RESTORE"))}>
                    {t("back")}
                  </Button>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      )}

      {canDecideCandidate && !counts.selected && <p className="text-xs">
        {locale === "fa" ? "برای ورود به مرحلهٔ مصاحبه، حداقل یک متقاضی را انتخاب کنید." : "Select a candidate to proceed to interviews."}
      </p>}
      {canDecideCandidate && counts.selected > 0 ? (
        <div>
          <Button variant="primary" disabled={pending} onClick={() => run(() => actions.advanceToInterviews(request.id))}>
            {t("ta.nextStage")} →
          </Button>
        </div>
      ) : null}

      {detail ? <CandidateDetail candidate={detail} onClose={() => setDetail(null)} /> : null}

      <Modal
        open={addOpen}
        title={editing ? t("edit") : t("add")}
        onClose={closeCandidate}
        footer={
          <>
            <Button onClick={closeCandidate}>{t("cancel")}</Button>
            <Button variant="primary" type="submit" form="cand-form" disabled={pending}>
              {t("save")}
            </Button>
          </>
        }
      >
        <ValidatedForm
          id="cand-form"
          className="flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            const f = readForm(e.currentTarget);
            run(() =>
              actions.addCandidate({
                candidateId: editing?.id,
                requestId: request.id,
                name: String(f.get("name") ?? ""),
                nameEn: String(f.get("nameEn") ?? ""),
                email: String(f.get("email") ?? ""),
                phone: String(f.get("phone") ?? ""),
                source: String(f.get("source") ?? "internal"),
                resumeText: String(f.get("resumeText") ?? ""),
              }),
              closeCandidate,
            );
          }}
        >
          <Field label="نام | Name">
            <Input name="name" defaultValue={editing?.name ?? ""} required />
          </Field>
          <Field label="Name (Latin)">
            <Input name="nameEn" defaultValue={editing?.nameEn ?? ""} dir="ltr" />
          </Field>
          <Field label="Email">
            <Input name="email" defaultValue={editing?.email ?? ""} type="email" dir="ltr" required />
          </Field>
          <Field label={t("hr.phone")}>
            <Input name="phone" required defaultValue={editing?.phone ?? ""} dir="ltr" />
          </Field>
          <Field label={t("ta.source")}>
            <FormSelect
              name="source"
              defaultValue={editing?.source ?? board.connectors[0]?.key ?? "internal"}
              options={board.connectors.map((c) => ({ value: c.key, label: locale === "fa" ? c.name : c.nameEn }))}
            />
          </Field>
          <Field label="Résumé text" hint={locale === "fa" ? "متن رزومه — با هوش مصنوعی تحلیل می‌شود" : "analysed by AI on save"}>
            <Textarea name="resumeText" defaultValue={editing?.resumeText ?? ""} required={!editing || !!editing.resumeText} />
          </Field>
        </ValidatedForm>
      </Modal>
    </div>
  );
}

function MiniStat({ value, label, tone }: { value: string; label: string; tone?: string }) {
  return (
    <div className="soul-card px-3 py-2.5">
      <p className="text-[18px] font-bold tabular leading-none" style={{ color: tone ?? "var(--soul-text)" }}>
        {value}
      </p>
      <p className="text-[10.5px] mt-1" style={{ color: "var(--soul-text-secondary)" }}>
        {label}
      </p>
    </div>
  );
}

function CandidateDetail({ candidate, onClose }: { candidate: CandidateRow; onClose: () => void }) {
  const { t, pick, num, locale } = useLocale();
  return (
    <div className="fixed inset-0 z-[80] flex" style={{ background: "rgba(0,0,0,0.45)" }} onClick={onClose}>
      <div
        className="ms-auto h-full w-full max-w-md flex flex-col animate-slide-in"
        style={{ background: "var(--soul-elevated)", borderInlineStart: "1px solid var(--soul-border-strong)" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between px-4 py-3.5" style={{ borderBottom: "1px solid var(--soul-border)" }}>
          <div className="flex items-center gap-2.5 min-w-0">
            <Avatar name={pick(candidate.name, candidate.nameEn)} size={34} />
            <div className="min-w-0">
              <h2 className="text-[14px] font-semibold truncate">{pick(candidate.name, candidate.nameEn)}</h2>
              <p className="text-[11px] truncate" dir="ltr" style={{ color: "var(--soul-text-muted)" }}>
                {candidate.email}
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="p-1 rounded hover:bg-white/5" style={{ color: "var(--soul-text-muted)" }}>
            ×
          </button>
        </div>

        <div className="flex-1 soul-scroll px-4 py-4 flex flex-col gap-4">
          <div className="flex items-center gap-2 flex-wrap">
            <Badge tone={candidate.aiScore >= 85 ? "APPROVED" : "PENDING"}>
              {t("ta.aiScore")} {num(candidate.aiScore)}
            </Badge>
            {candidate.experience ? <Badge tone="DRAFT">{candidate.experience}</Badge> : null}
            {candidate.education ? <Badge tone="DRAFT">{candidate.education}</Badge> : null}
            <Badge tone="DRAFT">{candidate.source}</Badge>
          </div>

          <Block label={t("details")}>
            <p className="text-[12px] leading-7" style={{ color: "var(--soul-text-secondary)" }}>
              {pick(candidate.resumeSummary, candidate.resumeSummaryEn) || "—"}
            </p>
          </Block>

          {candidate.strengths.length ? (
            <Block label={t("ta.strengths")}>
              <ul className="text-[12px] leading-7 list-disc ps-4" style={{ color: "var(--soul-filled)" }}>
                {candidate.strengths.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
            </Block>
          ) : null}

          {candidate.risks.length ? (
            <Block label={t("ta.weaknesses")}>
              <ul className="text-[12px] leading-7 list-disc ps-4" style={{ color: "var(--soul-hiring)" }}>
                {candidate.risks.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
            </Block>
          ) : null}

          {candidate.skills.length ? (
            <Block label="Skills">
              <div className="flex flex-wrap gap-1.5">
                {candidate.skills.map((s) => (
                  <Badge key={s} tone="DRAFT">
                    {s}
                  </Badge>
                ))}
              </div>
            </Block>
          ) : null}

          <Block label={t("ta.candidateTimeline")}>
            <ol className="flex flex-col gap-2.5">
              {candidate.events.map((e) => (
                <li key={e.id} className="flex gap-2.5">
                  <span className="status-dot mt-1.5" style={{ background: "var(--soul-primary)" }} />
                  <span className="flex flex-col">
                    <span className="text-[12px]">{pick(e.title, e.titleEn)}</span>
                    <span className="text-[10px]" style={{ color: "var(--soul-text-muted)" }}>
                      {formatDate(e.createdAt, locale)}
                      {e.actor ? ` · ${e.actor}` : ""}
                    </span>
                  </span>
                </li>
              ))}
              {candidate.events.length === 0 ? <li className="text-[12px]" style={{ color: "var(--soul-text-muted)" }}>—</li> : null}
            </ol>
          </Block>

          {candidate.resumeText ? (
            <Block label="Résumé">
              <p className="text-[11.5px] leading-7 whitespace-pre-wrap" style={{ color: "var(--soul-text-secondary)" }}>
                {candidate.resumeText}
              </p>
            </Block>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function Block({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="uppercase tracking-wider mb-1.5" style={{ fontSize: 9, color: "var(--soul-text-muted)" }}>
        {label}
      </p>
      {children}
    </div>
  );
}

/* ═══════════════ Stage 04 — Interviews ═══════════════ */

export function Stage4({
  request,
  board,
  run,
  pending,
  canManageInterview,
  canRecordInterview,
  canManageOffer,
  actions,
}: StageProps) {
  const { t, pick, num, locale } = useLocale();
  const [scheduleFor, setScheduleFor] = useState<CandidateRow | null>(null);
  const [resultFor, setResultFor] = useState<string | null>(null);
  const [type, setType] = useState<"PHONE" | "ONLINE" | "IN_PERSON">("ONLINE");

  const [previous, replace] = useState<InterviewRow>();
  const [filter, choose] = useState("all");
  const [change, confirmChange] = useState<{
    c: CandidateRow;
    mode: Change | "FINAL";
    iv?: string;
  }>();
  const labels = {
    CANCEL: pick("لغو جلسه", "Cancel session"),
    ABSENT: pick("ثبت عدم حضور", "Mark absent"),
    PROMOTE: pick("دعوت به مصاحبه", "Invite to interviews"),
    DROP: pick("توقف فرایند این فرد", "Withdraw applicant"),
    REOPEN: pick("بازگشت به غربالگری", "Reopen screening"),
    FINAL: t("ta.selectFinal"),
  };
  const lane = (c: CandidateRow) => {
    const sessions = request.interviews.filter((i) => i.candidateId === c.id);
    if (
      sessions.some(
        (i) =>
          i.status === "SCHEDULED" &&
          instant(i.date, i.startTime) <= Date.now(),
      )
    )
      return "due";
    if (sessions.some((i) => i.status === "SCHEDULED")) return "booked";
    if (ready(sessions, c.tasks)) return "ready";
    if (sessions.some((i) => i.result === "PASS")) return "tasks";
    return "open";
  };
  const groups = [
    ["all", pick("همه فعال‌ها", "Active")],
    ["open", pick("نیازمند زمان", "To schedule")],
    ["booked", pick("رزرو شده", "Scheduled")],
    ["due", pick("منتظر نتیجه", "Feedback due")],
    ["tasks", pick("کار باز", "Open tasks")],
    ["ready", pick("آماده تصمیم", "Decision ready")],
  ];
  const reserve = request.candidates.filter(
    (c) => ["NEW", "RANKED"].includes(c.status) && !c.hidden,
  );
  const inFlight = request.candidates.filter((c) =>
    ["IN_INTERVIEW", "SELECTED", "FINAL"].includes(c.status),
  );
  const upcoming = request.interviews
    .filter(
      (i) =>
        i.status === "SCHEDULED" && instant(i.date, i.startTime) > Date.now(),
    )
    .sort(
      (a, b) => instant(a.date, a.startTime) - instant(b.date, b.startTime),
    )[0];
  const completed = request.interviews.filter(
    (i) => i.status === "COMPLETED",
  ).length;

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
        <MiniStat value={num(inFlight.length)} label={t("ta.inInterview")} />
        <MiniStat
          value={
            upcoming
              ? `${formatDate(upcoming.date, locale)} · ${upcoming.startTime}`
              : "—"
          }
          label={t("ta.nextInterview")}
          tone="var(--soul-primary-hover)"
        />
        <MiniStat
          value={`${num(completed)}/${num(request.interviews.length)}`}
          label={t("ta.interviewProgress")}
          tone="var(--soul-filled)"
        />
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-2">
        {groups.map(([k, label]) => (
          <button
            key={k}
            aria-pressed={filter === k}
            className="soul-card p-3 text-start text-xs"
            style={{ border: filter === k ? "2px solid #9265fc" : undefined }}
            onClick={() => choose(k)}
          >
            {label}
            <b className="block text-lg">
              {num(inFlight.filter((c) => k === "all" || lane(c) === k).length)}
            </b>
          </button>
        ))}
      </div>
      {canManageInterview && reserve.length > 0 && (
        <details className="soul-card p-3 text-xs">
          <summary className="cursor-pointer">
            {pick("فهرست ذخیره", "Reserve list")} · {num(reserve.length)}
          </summary>
          {reserve.map((c) => (
            <div key={c.id} className="flex items-center justify-between mt-2">
              {pick(c.name, c.nameEn)}
              <Button
                size="sm"
                onClick={() => confirmChange({ c, mode: "PROMOTE" })}
              >
                {labels.PROMOTE}
              </Button>
            </div>
          ))}
        </details>
      )}
      {canManageInterview && !inFlight.length && request.candidates[0] && (
        <Button
          onClick={() =>
            confirmChange({ c: request.candidates[0], mode: "REOPEN" })
          }
        >
          {labels.REOPEN}
        </Button>
      )}
      {request.candidates.some((c) => c.hidden) && (
        <details className="soul-card p-3 text-xs">
          <summary>{pick("پرونده‌های بسته", "Closed applications")}</summary>
          {request.candidates
            .filter((c) => c.hidden)
            .map((c) => (
              <details id={"candidate-" + c.id} key={c.id} className="my-2">
                <summary>{pick(c.name, c.nameEn)}</summary>
                {c.events.map((e) => (
                  <p key={e.id}>
                    {pick(e.title, e.titleEn)} · {e.actor} {e.detail}
                  </p>
                ))}
                {request.interviews
                  .filter((i) => i.candidateId === c.id)
                  .map((i) => (
                    <p key={i.id}>
                      {i.stageName} · {i.score} · {i.notes} {i.strengths}{" "}
                      {i.weaknesses}
                    </p>
                  ))}
              </details>
            ))}
        </details>
      )}
      {inFlight
        .filter((c) => filter === "all" || lane(c) === filter)
        .map((c) => {
          const ivs = request.interviews.filter((i) => i.candidateId === c.id);
          return (
            <section
              key={c.id}
              id={`candidate-${c.id}`}
              className="interview-card soul-card p-4 flex flex-col gap-3"
            >
              <div className="flex flex-wrap items-center gap-2.5">
                <Avatar name={pick(c.name, c.nameEn)} size={32} />
                <span className="flex flex-col min-w-0 flex-1">
                  <span className="text-[13px] font-semibold truncate-1">
                    {pick(c.name, c.nameEn)}
                  </span>
                  <span
                    className="text-[11px]"
                    style={{ color: "var(--soul-text-muted)" }}
                  >
                    {t("ta.aiScore")} {num(c.aiScore)} · {c.experience ?? "—"}
                  </span>
                </span>
                {canManageInterview ? (
                  <Button
                    size="sm"
                    onClick={() => {
                      replace(undefined);
                      setScheduleFor(c);
                    }}
                  >
                    <PlusIcon /> {t("ta.scheduleInterview")}
                  </Button>
                ) : null}
                {canManageInterview && (
                  <Button
                    size="sm"
                    disabled={pending}
                    onClick={() => confirmChange({ c, mode: "DROP" })}
                  >
                    {labels.DROP}
                  </Button>
                )}
                {canManageOffer &&
                c.status !== "FINAL" &&
                ready(ivs, c.tasks) ? (
                  <Button
                    size="sm"
                    variant="primary"
                    disabled={pending}
                    onClick={() => confirmChange({ c, mode: "FINAL" })}
                  >
                    {t("ta.selectFinal")}
                  </Button>
                ) : null}
              </div>

              <div className="text-xs flex gap-2 flex-wrap">
                <b>{groups.find(([k]) => k === lane(c))?.[1]}</b>
                <span>
                  {pick("جلسات برگزارشده", "Completed rounds")} ·{" "}
                  {num(ivs.filter((i) => i.status === "COMPLETED").length)}
                </span>
              </div>
              <details className="text-xs">
                <summary className="cursor-pointer">
                  {pick("سوابق و اطلاعات تماس", "History and contact")}
                </summary>
                <p dir="ltr">
                  {c.email} · {c.phone}
                </p>
                {c.events.map((e) => (
                  <p className="my-2" key={e.id}>
                    {formatDate(e.createdAt, locale)} ·{" "}
                    {pick(e.title, e.titleEn)} · {e.actor} {e.detail}
                  </p>
                ))}
              </details>
              {ivs.length === 0 ? (
                <p
                  className="text-[11.5px]"
                  style={{ color: "var(--soul-text-muted)" }}
                >
                  {t("empty")}
                </p>
              ) : (
                <div className="flex flex-col gap-2">
                  {ivs.map((iv) => (
                    <div
                      key={iv.id}
                      className="flex items-center gap-2.5 px-3 py-2 rounded-lg flex-wrap"
                      style={{ background: "var(--soul-surface)" }}
                    >
                      <span className="flex flex-col min-w-0 flex-1">
                        <span className="text-[12px] font-medium truncate-1">
                          {iv.stageName}
                        </span>
                        <span
                          className="text-[10.5px]"
                          style={{ color: "var(--soul-text-muted)" }}
                        >
                          {t(`ta.type.${iv.type}` as TKey)} · {iv.interviewer} ·{" "}
                          {formatDate(iv.date, locale)} {iv.startTime} –{" "}
                          {iv.endTime || "…"}
                        </span>
                      </span>
                      {iv.result === "NO_SHOW" ? (
                        <Badge tone="DRAFT">{labels.ABSENT}</Badge>
                      ) : iv.result ? (
                        <Badge
                          tone={iv.result === "PASS" ? "APPROVED" : "REJECTED"}
                        >
                          {iv.result === "PASS" ? t("ta.pass") : t("ta.fail")}{" "}
                          {iv.score != null
                            ? `· ${num(iv.score)}/${num(10)}`
                            : ""}
                        </Badge>
                      ) : (
                        <Badge
                          tone={iv.status === "CANCELLED" ? "DRAFT" : "PENDING"}
                        >
                          {iv.status === "CANCELLED"
                            ? t("cancel")
                            : t("pending")}
                        </Badge>
                      )}
                      {iv.status === "SCHEDULED" && (
                        <>
                          <a
                            className="text-xs underline"
                            download="soul-interview.ics"
                            href={
                              "data:text/calendar;charset=utf-8," +
                              encodeURIComponent(calendar(iv))
                            }
                          >
                            {pick("دانلود تقویم", "Calendar file")}
                          </a>
                          {iv.location && (
                            <span className="text-xs break-all">
                              {iv.location}
                            </span>
                          )}
                          {iv.meetingLink &&
                            /^https?:\/\//i.test(iv.meetingLink) && (
                              <a
                                className="text-xs underline"
                                target="_blank"
                                rel="noreferrer"
                                href={iv.meetingLink}
                              >
                                {pick("ورود به جلسه", "Join")}
                              </a>
                            )}
                        </>
                      )}
                      {(iv.notes || iv.strengths || iv.weaknesses) && (
                        <details className="w-full text-xs break-words">
                          <summary>{t("notes")}</summary>
                          <p>{iv.notes}</p>
                          <p>{iv.strengths}</p>
                          <p>{iv.weaknesses}</p>
                        </details>
                      )}
                      {canRecordInterview && iv.status === "SCHEDULED" ? (
                        <Button size="sm" onClick={() => setResultFor(iv.id)}>
                          {t("ta.recordResult")}
                        </Button>
                      ) : null}
                      {canManageInterview && iv.status === "SCHEDULED" ? (
                        <>
                          <Button
                            size="sm"
                            onClick={() => {
                              replace(iv);
                              setType(iv.type as typeof type);
                              setScheduleFor(c);
                            }}
                          >
                            {pick("تغییر زمان یا جزئیات", "Reschedule or edit")}
                          </Button>
                          <Button
                            size="sm"
                            disabled={pending}
                            onClick={() =>
                              confirmChange({ c, mode: "ABSENT", iv: iv.id })
                            }
                          >
                            {labels.ABSENT}
                          </Button>
                          <Button
                            size="sm"
                            variant="danger"
                            disabled={pending}
                            onClick={() =>
                              confirmChange({ c, mode: "CANCEL", iv: iv.id })
                            }
                          >
                            {labels.CANCEL}
                          </Button>
                        </>
                      ) : null}
                    </div>
                  ))}
                </div>
              )}

              <div>
                <SectionTitle>{t("ta.tasks")}</SectionTitle>
                <div className="flex flex-col gap-1.5">
                  {c.tasks.map((task) => (
                    <label
                      key={task.id}
                      className="flex items-center gap-2 text-[12px] cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={task.done}
                        disabled={pending || !canManageInterview}
                        onChange={() =>
                          run(() => actions.toggleCandidateTask(task.id))
                        }
                      />
                      <span
                        style={{
                          textDecoration: task.done
                            ? "line-through"
                            : undefined,
                          color: task.done
                            ? "var(--soul-text-muted)"
                            : undefined,
                        }}
                      >
                        {task.title}
                      </span>
                    </label>
                  ))}
                  {canManageInterview ? (
                    <ValidatedForm
                      className="flex items-center gap-1.5 mt-1"
                      onSubmit={(e) => {
                        e.preventDefault();
                        const input = e.currentTarget.elements.namedItem(
                          "task",
                        ) as HTMLInputElement;
                        run(
                          () => actions.addCandidateTask(c.id, input.value),
                          () => {
                            input.value = "";
                          },
                        );
                      }}
                    >
                      <Input
                        name="task"
                        required
                        placeholder={t("ta.addTask")}
                        className="h-7 text-[11.5px]"
                      />
                      <Button size="sm" type="submit" disabled={pending}>
                        <PlusIcon />
                      </Button>
                    </ValidatedForm>
                  ) : null}
                </div>
              </div>
            </section>
          );
        })}

      <Modal
        open={!!change}
        title={change ? labels[change.mode] : ""}
        onClose={() => confirmChange(undefined)}
      >
        {change && (
          <ValidatedForm
            className="flex flex-col gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              const reason = String(
                readForm(e.currentTarget).get("reason") || "",
              );
              run(
                () =>
                  change.mode === "FINAL"
                    ? actions.selectFinalCandidate(request.id, change.c.id)
                    : actions.changeInterview(
                        request.id,
                        change.c.id,
                        change.mode,
                        reason,
                        change.iv,
                      ),
                () => {
                  choose("all");
                  confirmChange(undefined);
                },
              );
            }}
          >
            {change.mode !== "REOPEN" && (
              <strong>{pick(change.c.name, change.c.nameEn)}</strong>
            )}
            {change.mode === "FINAL" ? (
              <p>
                {pick(
                  "سایر متقاضیان این موقعیت رد و جلسات باز لغو می‌شوند. برای این فرد وارد مرحله پیشنهاد می‌شوید.",
                  "All other applicants for this job will be rejected and open meetings cancelled. Continue to offer?",
                )}
              </p>
            ) : (
              <Field label={pick("علت", "Reason")}>
                <Textarea name="reason" required maxLength={400} />
              </Field>
            )}
            <Button disabled={pending} type="submit" variant="primary">
              {pick("تأیید", "Confirm")}
            </Button>
          </ValidatedForm>
        )}
      </Modal>
      <Modal
        open={Boolean(scheduleFor)}
        title={
          previous
            ? pick("تغییر جلسه", "Reschedule")
            : t("ta.scheduleInterview")
        }
        onClose={() => setScheduleFor(null)}
        footer={
          <>
            <Button onClick={() => setScheduleFor(null)}>{t("cancel")}</Button>
            <Button
              variant="primary"
              type="submit"
              form="iv-form"
              disabled={pending}
            >
              {t("save")}
            </Button>
          </>
        }
      >
        {scheduleFor ? (
          <ValidatedForm
            id="iv-form"
            className="flex flex-col gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              const f = readForm(e.currentTarget);
              run(
                () =>
                  actions.scheduleInterview({
                    requestId: request.id,
                    candidateId: scheduleFor.id,
                    replaceId: previous?.id,
                    stageName: String(f.get("stageName") ?? ""),
                    type,
                    interviewer: String(f.get("interviewer") ?? ""),
                    date: String(f.get("date") ?? ""),
                    startTime: String(f.get("startTime") ?? ""),
                    endTime: String(f.get("endTime") ?? ""),
                    location: String(f.get("location") ?? ""),
                    meetingLink: String(f.get("meetingLink") ?? ""),
                  }),
                () => setScheduleFor(null),
              );
            }}
          >
            <Field label={t("ta.interviewStage")}>
              <Input
                maxLength={100}
                defaultValue={previous?.stageName}
                name="stageName"
                required
                placeholder={
                  locale === "fa"
                    ? "مصاحبه اول — مدیر فنی"
                    : "Interview 01 — CTO"
                }
              />
            </Field>
            <Field label={t("ta.interviewType")}>
              <EnumSelect
                enumName="interviewType"
                value={type}
                onChange={(v) => setType(v as typeof type)}
              />
            </Field>
            <Field label={t("ta.interviewer")}>
              <FormSelect
                name="interviewer"
                placeholder={pick("انتخاب مصاحبه‌کننده", "Select interviewer")}
                required
                searchable
                defaultValue={
                  previous
                    ? (previous.interviewerId ??
                      board.interviewers.find(
                        (e) => e.name === previous.interviewer,
                      )?.id ??
                      "")
                    : ""
                }
                options={board.interviewers.map((i) => ({
                  value: i.id,
                  label: locale === "fa" ? i.name : i.nameEn,
                }))}
              />
            </Field>
            <p className="text-xs">
              {pick(
                "ساعت‌ها به وقت تهران هستند. اعلان داخل سامانه برای مصاحبه‌کننده است. دعوت متقاضی را جداگانه ارسال کنید.",
                "Tehran time. In-app interviewer alert only. Invite the applicant separately.",
              )}
            </p>
            <div className="grid sm:grid-cols-3 gap-2">
              <Field label={t("date")}>
                <Input
                  name="date"
                  defaultValue={previous?.date.slice(0, 10)}
                  min={tehranDay().toISOString().slice(0, 10)}
                  type="date"
                  required
                />
              </Field>
              <Field label={t("time")}>
                <Input
                  name="startTime"
                  defaultValue={previous?.startTime}
                  type="time"
                  required
                />
              </Field>
              <Field label={pick("پایان", "End")}>
                <Input
                  name="endTime"
                  required
                  defaultValue={previous?.endTime || ""}
                  type="time"
                />
              </Field>
            </div>
            {type === "ONLINE" ? (
              <Field label={t("ta.meetingLink")}>
                <Input
                  name="meetingLink"
                  defaultValue={previous?.meetingLink || ""}
                  dir="ltr"
                  required
                  placeholder="https://meet.soul.ir/…"
                />
              </Field>
            ) : null}
            {type === "IN_PERSON" ? (
              <Field label={t("ta.location")}>
                <Input
                  name="location"
                  defaultValue={previous?.location || ""}
                  required
                />
              </Field>
            ) : null}
          </ValidatedForm>
        ) : null}
      </Modal>

      {/* Result dialog */}
      <Modal
        open={Boolean(resultFor)}
        title={t("ta.recordResult")}
        onClose={() => setResultFor(null)}
        footer={
          <>
            <Button onClick={() => setResultFor(null)}>{t("cancel")}</Button>
            <Button
              variant="primary"
              type="submit"
              form="res-form"
              disabled={pending}
            >
              {t("save")}
            </Button>
          </>
        }
      >
        <ValidatedForm
          id="res-form"
          className="flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            const f = readForm(e.currentTarget);
            run(
              () =>
                actions.recordInterviewResult({
                  interviewId: resultFor!,
                  result: String(f.get("result")) as "PASS" | "FAIL",
                  score: Number(f.get("score") ?? 0),
                  strengths: String(f.get("strengths") ?? ""),
                  weaknesses: String(f.get("weaknesses") ?? ""),
                  notes: String(f.get("notes") ?? ""),
                }),
              () => setResultFor(null),
            );
          }}
        >
          <p className="text-xs">
            {pick(
              "نتیجه رد، پرونده را می‌بندد و سایر جلسات این فرد را لغو می‌کند.",
              "Fail closes this application and cancels its remaining interviews.",
            )}
          </p>
          <Field label={t("ta.result")}>
            <FormEnumSelect
              name="result"
              placeholder={pick("انتخاب نتیجه", "Select decision")}
              required
              enumName="interviewResult"
              only={["PASS", "FAIL"]}
            />
          </Field>
          <Field label={`${t("ta.score")} (${num(0)}–${num(10)})`}>
            <Input name="score" type="number" min={0} max={10} required />
          </Field>
          <Field label={t("ta.strengths")}>
            <Textarea name="strengths" className="min-h-16" />
          </Field>
          <Field label={t("ta.weaknesses")}>
            <Textarea name="weaknesses" className="min-h-16" />
          </Field>
          <Field label={t("notes")}>
            <Textarea
              name="notes"
              placeholder={pick(
                "دلیل نتیجه را بنویسید",
                "Explain your decision",
              )}
              required
              maxLength={2000}
              className="min-h-16"
            />
          </Field>
        </ValidatedForm>
      </Modal>
    </div>
  );
}

/* ═══════════════ Stage 05 — Offer & Contract ═══════════════ */

export function Stage5({ request, run, pending, canManageOffer, myRole, actions }: StageProps) {
  const { t, pick, locale, money } = useLocale();
  const final = request.candidates.find((c) => ["FINAL", "HIRED"].includes(c.status));
  const offer = request.offer;
  const [dirty, setDirty] = useState(false);
  const closed = request.status !== "APPROVED" || !canManageOffer;

  if (!final) return <EmptyState title={t("empty")} hint={t("ta.selectFinal")} />;

  return (
    <div className="flex flex-col gap-4">
      <Panel title={t("ta.finalCandidate")}>
        <div className="flex items-center gap-3">
          <Avatar name={pick(final.name, final.nameEn)} size={38} />
          <span className="flex flex-col min-w-0">
            <span className="text-[13.5px] font-semibold">{pick(final.name, final.nameEn)}</span>
            <span className="text-[11px]" dir="ltr" style={{ color: "var(--soul-text-muted)" }}>
              {final.email}
            </span>
          </span>
          <div className="flex-1" />
          <Badge tone={closed ? "APPROVED" : "ACTIVE"}>{closed ? t("ta.completed") : t("ta.finalCandidate")}</Badge>
        </div>
      </Panel>

      <Panel title={t("ta.createOffer")}>
        <ValidatedForm
          className="grid gap-3 sm:grid-cols-2"
          onInput={() => setDirty(true)}
          onSubmit={(e) => {
            e.preventDefault();
            const f = readForm(e.currentTarget);
            run(() =>
              actions.saveOffer({
                requestId: request.id,
                candidateId: final.id,
                salary: Number(f.get("salary") ?? 0),
                probationSalary: Number(f.get("probationSalary") ?? 0),
                probationMonths: Number(f.get("probationMonths") ?? 0),
                benefits: String(f.get("benefits") ?? ""),
                startDate: String(f.get("startDate") ?? ""),
                contractMonths: Number(f.get("contractMonths") ?? 12),
                contractType: String(f.get("contractType") ?? "FULL_TIME"),
              }),
              () => setDirty(false),
            );
          }}
        >
          <Field label={t("ta.salary")}>
            <Input name="salary" type="number" defaultValue={offer?.salary ?? ""} required disabled={closed} />
          </Field>
          <Field label={t("ta.probationSalary")}>
            <Input name="probationSalary" type="number" defaultValue={offer?.probationSalary ?? 0} disabled={closed} />
          </Field>
          <Field label={t("ta.probationMonths")}>
            <Input name="probationMonths" type="number" defaultValue={offer?.probationMonths ?? 3} disabled={closed} />
          </Field>
          <Field label={t("ta.startDate")}>
            <Input name="startDate" type="date" defaultValue={isoDate(offer?.startDate)} required disabled={closed} />
          </Field>
          <Field label={t("ta.contractMonths")}>
            <Input name="contractMonths" required type="number" defaultValue={offer?.contractMonths ?? 12} disabled={closed} />
          </Field>
          <Field label={t("ta.contractType")}>
            <FormEnumSelect
              name="contractType"
              onValueChange={() => setDirty(true)}
              defaultValue={offer?.contractType ?? "FULL_TIME"}
              enumName="employmentType"
              only={["FULL_TIME", "PART_TIME", "CONTRACT"]}
              disabled={closed}
            />
          </Field>
          <Field label={t("ta.benefits")} className="sm:col-span-2">
            <Textarea name="benefits" defaultValue={offer?.benefits ?? ""} className="min-h-16" disabled={closed} />
          </Field>
          {canManageOffer && !closed ? (
            <div className="sm:col-span-2 flex flex-wrap items-center gap-2">
              <Button variant="primary" type="submit" disabled={pending}>
                {t("save")}
              </Button>
              {offer && dirty && <p role="status" className="text-xs">
                {locale === "fa" ? "برای نهایی کردن قرارداد ابتدا تغییرات پیشنهاد را ذخیره کنید." : "Save the changed offer before finalizing the contract."}
              </p>}
              {offer ? (
                <Button
                  variant="primary"
                  type="button"
                  disabled={pending || dirty}
                  onClick={() => run(() => actions.finalizeContract(request.id))}
                  style={{ background: "var(--soul-filled)" }}
                >
                  {t("ta.finalizeContract")}
                </Button>
              ) : null}
            </div>
          ) : null}
        </ValidatedForm>
      </Panel>

      {offer ? (
        <Panel title={t("ta.contractStatus")}>
          {offer.status==="SIGNED" && ["CEO","HR_MANAGER"].includes(myRole) && <Link className="underline" href={"/onboarding?candidate="+encodeURIComponent(final.id)}>{pick("پیگیری ورود به سازمان","Track onboarding")}</Link>}
          <Row label={t("ta.offerStatus")}>{offer.status === "SIGNED" ? t("ta.completed") : t("pending")}</Row>
          <Row label={t("ta.startDate")}>{formatDate(offer.startDate, locale)}</Row>
          <Row label={t("ta.salary")}>{money(offer.salary)}</Row>
        </Panel>
      ) : null}
    </div>
  );
}
