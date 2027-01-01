"use client";
import { ValidatedForm, readForm } from "@/components/ui/validated-form";

import { useSearchParams } from "next/navigation";

import { useState, useTransition } from "react";
import type { RequestRow, TalentBoard } from "@/server/queries/talent";
import { useLocale } from "@/i18n/client";
import { can, type Role, type SessionUser } from "@/lib/permissions";
import { Badge, Button, EmptyState, Field, Input, Modal, Tabs, WorkspaceHeader } from "@/components/ui/kit";
import { FormEnumSelect, FormSelect } from "@/components/ui/soul-select";
import { enumLabel } from "@/i18n/enums";
import { ArrowIcon, PlusIcon, SettingsIcon } from "@/components/shell/icons";
import { priorityLabel, priorityTone, statusLabel, statusTone } from "./request-card";
import { CandidatesView, ContextualLine, InterviewsView, OffersView, ProcessNav, RequestsView } from "./talent-views";
import { Stage1, Stage2, Stage3, Stage4, Stage5, type StageProps, type TalentActions } from "./stages";
import { formatDate } from "@/lib/utils";
import type { TKey } from "@/i18n/locale";
import {
  addCandidate, addCandidateTask, advanceToInterviews, changeInterview, cancelRequest,
  createManualRequest, editPendingRequest, decideApproval, decideCandidate, draftJobDescriptionWithAI,
  finalizeContract, publishJob, recordInterviewResult, saveApprovalConfig, saveJobDescription,
  saveOffer, scheduleInterview, selectFinalCandidate, setHiringOwner, setPublishingStatus,
  toggleCandidateTask,
} from "@/server/actions/talent";

const ERRORS: Record<string, { fa: string; en: string }> = {
  BAD_SLOT:{fa:"ساعت پایان باید بعد از شروع باشد. زمان‌ها به وقت تهران هستند.",en:"End time must follow the start (Tehran time)."},
  TOO_EARLY:{fa:"زمان شروع این مصاحبه نرسیده است.",en:"This interview has not started yet."},
  OVERLAP:{fa:"متقاضی یا مصاحبه‌کننده در این بازه جلسه دارد. زمان دیگری انتخاب کنید.",en:"Interviewer or applicant already booked. Choose a different time."},
  NOT_READY:{fa:"نتیجه قبولی، تعیین تکلیف جلسات و تکمیل کارها لازم است.",en:"A pass, closed sessions and finished tasks are required."},
  PAST_SLOT:{fa:"زمان آینده را به وقت تهران وارد کنید.",en:"Choose a future time in Tehran."},
  REASON_REQUIRED:{fa:"علت را در حداکثر ۴۰۰ کاراکتر وارد کنید.",en:"Enter a reason up to 400 characters."},
  SAVE_FAILED: { fa: "ذخیره انجام نشد. دوباره تلاش کنید.", en: "Could not save. Please retry." },
  INVALID_INPUT: { fa: "مقادیر فرم را بررسی کنید.", en: "Check the form values." },
  REQUEST_ALREADY_ACTIVE: { fa: "برای این جایگاه یک درخواست فعال وجود دارد.", en: "This position already has an active request." },
  NOT_YOUR_APPROVAL: { fa: "این تأیید بر عهده نقش شما نیست.", en: "This approval step is not yours." },
  ALREADY_DECIDED: { fa: "این مرحله قبلاً تعیین تکلیف شده است.", en: "This step was already decided." },
  REQUEST_LOCKED: { fa: "این درخواست از فضای سازمان قفل شده است.", en: "This request is locked from the Organization workspace." },
  JD_INCOMPLETE: { fa: "تا تکمیل همه فیلدهای الزامی، انتشار ممکن نیست.", en: "Publishing is blocked until every required field is filled." },
  NO_CHANNEL: { fa: "حداقل یک کانال انتشار انتخاب کنید.", en: "Choose at least one publishing channel." },
  CHANNEL_NOT_CONNECTED: { fa: "کانال انتخاب‌شده متصل نیست — از تنظیمات آن را وصل کنید.", en: "A selected channel is not connected — connect it in Settings." },
  JOB_NOT_PUBLISHED: { fa: "تا انتشار آگهی، رزومه‌ای پذیرفته نمی‌شود.", en: "Résumés are only accepted once the job is published." },
  NO_SELECTED_CANDIDATE: { fa: "حداقل یک متقاضی را انتخاب کنید.", en: "Select at least one candidate first." },
  MEETING_LINK_REQUIRED: { fa: "برای مصاحبه آنلاین لینک جلسه الزامی است.", en: "An online interview needs a meeting link." },
  LOCATION_REQUIRED: { fa: "برای مصاحبه حضوری آدرس الزامی است.", en: "An in-person interview needs an address." },
  MISSING_FIELDS: { fa: "فیلدهای الزامی را کامل کنید.", en: "Fill in the required fields." },
  OFFER_INCOMPLETE: { fa: "اطلاعات پیشنهاد کامل نیست.", en: "The offer is incomplete." },
  NO_OFFER: { fa: "ابتدا پیشنهاد را ثبت کنید.", en: "Record the offer first." },
  DUPLICATE_CANDIDATE: { fa: "این ایمیل قبلاً برای این جایگاه ثبت شده است.", en: "This email already applied for this position." },
  POSITION_TAKEN: { fa: "ابتدا جایگاه را از کارمند فعلی جدا کنید.", en: "Detach the incumbent before filling this position." },
  EMPLOYEE_EXISTS: { fa: "کارمندی با این ایمیل از قبل وجود دارد.", en: "An employee with this email already exists." },
  CHAIN_EMPTY: { fa: "حداقل یک نقش تأییدکننده انتخاب کنید.", en: "Pick at least one approver role." },
  NOT_FOUND: { fa: "مورد یافت نشد.", en: "Not found." },
  FORBIDDEN: { fa: "دسترسی ندارید.", en: "You do not have access." },
};

const APPROVER_ROLES: Role[] = ["CEO", "FINANCE_MANAGER", "HR_MANAGER", "DEPARTMENT_MANAGER"];

const ACTIONS: TalentActions = {
  editPendingRequest, decideApproval, cancelRequest, saveJobDescription, draftJobDescriptionWithAI, publishJob,
  setPublishingStatus, addCandidate, decideCandidate, advanceToInterviews, scheduleInterview,
  recordInterviewResult, changeInterview, addCandidateTask, toggleCandidateTask,
  selectFinalCandidate, saveOffer, finalizeContract, setHiringOwner,
};

/** The four cross-cutting views the workspace opens on. */
type TopView = "requests" | "candidates" | "interviews" | "offers";
/** Inside one request: the stage being viewed, or its activity trail. */
type DetailTab = "stage" | "activity";

export function TalentWorkspace({
  board,
  user,
  positions,
}: {
  board: TalentBoard;
  user: SessionUser;
  positions: { id: string; title: string; titleEn: string; status: string; departmentName: string; departmentNameEn: string }[];
}) {
  const { t, pick, num, locale } = useLocale();
  const params = useSearchParams();
  const target = params.get("tab");
  const [view, setView] = useState<TopView>(user.role !== "FINANCE_MANAGER" &&
    (target==="candidates" || target==="interviews" || target==="offers") ? target : "requests");
  const [selectedId, setSelectedId] = useState<string | null>(params.get("request"));
  const [newOpen, setNewOpen] = useState(false);
  const [configOpen, setConfigOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const run = (fn: () => Promise<{ ok: boolean; error?: string }>, after?: () => void) =>
    startTransition(async () => {
      const res = await fn().catch(() => ({ ok: false, error: "SAVE_FAILED" }));
      if (res.ok) { setError(null); after?.(); }
      else {
        const e = res.error ? ERRORS[res.error] : null;
        setError(e ? (locale === "fa" ? e.fa : e.en) : (res.error ?? "error"));
      }
    });

  const selected = board.requests.find((r) => r.id === selectedId) ?? null;
  const canCreate = can(user.role, "ta.request.createManual");
  const canConfig = can(user.role, "ta.approvalConfig");

  const errorBanner = error ? (
    <div role="alert" className="soul-save-error" onClick={() => setError(null)}>
      {error} <button type="button" aria-label="Close">×</button>
    </div>
  ) : null;

  /* One request, full page \u2014 the list is not kept alongside it. */
  if (selected) {
    return (
      <div className="flex flex-col h-full min-h-0">
        {errorBanner}
        <RequestDetail
          request={selected}
          board={board}
          user={user}
          run={run}
          pending={pending}
          onBack={() => setSelectedId(null)}
        />
      </div>
    );
  }

  const views: { id: TopView; label: string }[] = [
    { id: "requests", label: t("ta.view.requests") },
    { id: "candidates", label: t("ta.view.candidates") },
    { id: "interviews", label: t("ta.view.interviews") },
    { id: "offers", label: t("ta.view.offers") },
  ];

  return (
    <div className="flex flex-col h-full min-h-0">
      <WorkspaceHeader
        title={t("ta.title")}
        subtitle={`${num(board.stats.active)} ${t("ta.activeRequests")} \u00b7 ${num(board.stats.pendingApproval)} ${t("ta.pendingApproval")} \u00b7 ${num(board.stats.candidates)} ${t("ta.totalCandidates")}`}
        actions={
          <>
            {canConfig ? (
              <Button onClick={() => setConfigOpen(true)}>
                <SettingsIcon size={13} /> {t("ta.approvalConfig")}
              </Button>
            ) : null}
            {canCreate && <a href="/resumes" className="text-sm font-bold text-primary">{pick("بانک رزومه‌ها","Resume bank")}</a>}
            {canCreate ? (
              <Button variant="primary" onClick={() => setNewOpen(true)}>
                <PlusIcon /> {t("ta.newRequest")}
              </Button>
            ) : null}
          </>
        }
      />

      {/* Primary navigation */}
      <Tabs<TopView> tabs={views.filter(v => user.role !== "FINANCE_MANAGER" || v.id === "requests")}
        value={view} onChange={setView} />

      {errorBanner}

      <div className="flex-1 min-h-0 overflow-hidden">
        {view === "requests" ? <RequestsView requests={board.requests} onSelect={setSelectedId} /> : null}
        {view === "candidates" ? <CandidatesView requests={board.requests} /> : null}
        {view === "interviews" ? <InterviewsView requests={board.requests} /> : null}
        {view === "offers" ? <OffersView requests={board.requests} /> : null}
      </div>

      {/* ── New request ─────────────────────────────── */}
      <Modal
        open={newOpen}
        title={t("ta.newRequest")}
        onClose={() => setNewOpen(false)}
        footer={
          <>
            <Button onClick={() => setNewOpen(false)}>{t("cancel")}</Button>
            <Button variant="primary" type="submit" form="new-req" disabled={pending}>
              {t("create")}
            </Button>
          </>
        }
      >
        <ValidatedForm
          id="new-req"
          className="flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            const f = readForm(e.currentTarget);
            run(() =>
              createManualRequest({
                positionId: String(f.get("positionId") ?? ""),
                salaryRange: String(f.get("salaryRange") ?? ""),
                priority: String(f.get("priority") ?? "MEDIUM"),
                reason: String(f.get("reason") ?? "NEW_POSITION"),
                level: String(f.get("level") ?? ""),
              }),
              () => setNewOpen(false),
            );
          }}
        >
          <Field label={t("ta.position")}>
            <FormSelect
              name="positionId"
              required
              searchable
              placeholder={t("ta.position")}
              options={positions.map((p) => ({
                value: p.id,
                label: pick(p.title, p.titleEn),
                hint: `${pick(p.departmentName, p.departmentNameEn)} · ${enumLabel("positionStatus", p.status, locale)}`,
              }))}
            />
          </Field>
          <Field label={t("org.hiringReason")}>
            <FormEnumSelect name="reason" defaultValue="NEW_POSITION" enumName="hiringReason" />
          </Field>
          <Field label={t("org.salaryRange")}>
            <Input name="salaryRange" placeholder="۶۰ تا ۸۵ میلیون تومان" />
          </Field>
          <Field label={t("ta.priority")}>
            <FormEnumSelect name="priority" defaultValue="MEDIUM" enumName="priority" />
          </Field>
          <Field label={t("ta.level")}>
            <FormEnumSelect name="level" defaultValue="Mid" enumName="workLevel" />
          </Field>
        </ValidatedForm>
      </Modal>

      {/* ── Approval chain config ───────────────────── */}
      <Modal
        open={configOpen}
        title={t("ta.approvalConfig")}
        onClose={() => setConfigOpen(false)}
        footer={
          <>
            <Button onClick={() => setConfigOpen(false)}>{t("cancel")}</Button>
            <Button variant="primary" type="submit" form="chain-form" disabled={pending}>
              {t("save")}
            </Button>
          </>
        }
      >
        <p className="text-[12px] mb-3" style={{ color: "var(--soul-text-secondary)" }}>
          {t("set.approvalHint")}
        </p>
        <ValidatedForm
          id="chain-form"
          onSubmit={(e) => {
            e.preventDefault();
            const f = readForm(e.currentTarget);
            run(() => saveApprovalConfig(f.getAll("roles").map(String)), () => setConfigOpen(false));
          }}
          className="flex flex-col gap-2"
        >
          {APPROVER_ROLES.map((role) => (
            <label key={role} className="flex items-center gap-2.5 px-3 py-2 rounded-lg cursor-pointer" style={{ background: "var(--soul-surface)" }}>
              <input type="checkbox" name="roles" value={role} defaultChecked={board.approvalRoles.includes(role)} />
              <span className="text-[12.5px]">{t(`role.${role}` as TKey)}</span>
            </label>
          ))}
        </ValidatedForm>
      </Modal>
    </div>
  );
}

/* ─────────────── One request, full page ─────────────── */

function RequestDetail({
  request,
  board,
  user,
  run,
  pending,
  onBack,
}: {
  request: RequestRow;
  board: TalentBoard;
  user: SessionUser;
  run: StageProps["run"];
  pending: boolean;
  onBack: () => void;
}) {
  const { t, pick, num, locale } = useLocale();
  // The stage on screen is separate from the stage the request is on, so
  // looking back at an earlier step never moves anything.
  const [viewStage, setViewStage] = useState(request.stage);
  const [tab, setTab] = useState<DetailTab>("stage");

  // When the request itself advances, follow it onto the new stage.
  const [syncedStage, setSyncedStage] = useState(request.stage);
  if (syncedStage !== request.stage) {
    setSyncedStage(request.stage);
    setViewStage(request.stage);
    setTab("stage");
  }

  const locked = request.status === "LOCKED";

  const stageProps: StageProps = {
    request,
    board,
    run,
    pending,
    canApproveJd: can(user.role, "ta.jd.approve"),
    canDecideCandidate: request.status === "APPROVED" && request.stage === 3 && can(user.role, "ta.candidate.decide"),
    canManageInterview: request.status === "APPROVED" && request.stage === 4 && can(user.role, "ta.interview.manage"),
    canRecordInterview: request.status === "APPROVED" && request.stage === 4 && can(user.role, "ta.interview.record"),
    canManageOffer: request.status === "APPROVED" && viewStage === request.stage && can(user.role, "ta.offer.manage"),
    canEditJd: can(user.role, "ta.jd.edit"),
    myRole: user.role,
    actions: ACTIONS,
  };

  const panel =
    user.role === "FINANCE_MANAGER" || viewStage === 1 ? (
      <Stage1 {...stageProps} canCancel={can(user.role, "ta.request.cancel")} />
    ) : viewStage === 2 ? (
      <Stage2 {...stageProps} />
    ) : viewStage === 3 ? (
      <Stage3 {...stageProps} />
    ) : viewStage === 4 ? (
      <Stage4 {...stageProps} />
    ) : (
      <Stage5 {...stageProps} />
    );

  return (
    <div className="flex flex-col h-full min-h-0">
      {/* Header */}
      <div className="px-5 pt-3 pb-3 shrink-0" style={{ borderBottom: "1px solid var(--soul-border)" }}>
        <div className="flex items-start gap-4">
          <button
            type="button"
            onClick={onBack}
            className="flex items-center gap-1.5 text-[13px] mt-0.5 shrink-0"
            style={{ color: "var(--soul-text-muted)" }}
          >
            <ArrowIcon /> {t("ta.back")}
          </button>

          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-[16px] font-bold leading-tight truncate">
                  {pick(request.positionTitle, request.positionTitleEn)}
                </h2>
                <div className="flex items-center gap-2 mt-1 flex-wrap">
                  <span className="text-[12px]" style={{ color: "var(--soul-text-muted)" }}>
                    {pick(request.departmentName, request.departmentNameEn)}
                    {request.teamName ? ` \u00b7 ${pick(request.teamName, request.teamNameEn)}` : ""}
                  </span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded" style={{ color: "var(--soul-text-muted)", border: "1px solid var(--soul-border)" }}>
                    {request.code}
                  </span>
                  <Badge tone={priorityTone(request.priority)}>{priorityLabel(request.priority, locale)}</Badge>
                  <Badge tone={statusTone(request.status)}>{statusLabel(request.status, locale)}</Badge>
                  <span className="text-[11px]" style={{ color: "var(--soul-text-muted)" }}>
                    {enumLabel("hiringReason", request.reason, locale)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {user.role !== "FINANCE_MANAGER" && <div className="mt-3">
          <ProcessNav stage={request.stage} status={request.status} viewStage={viewStage} onView={n => { setTab("stage"); setViewStage(n); }} />
        </div>}
      </div>

      {locked ? (
        <div className="mx-5 mt-3 px-3 py-2 rounded-lg text-[12px] shrink-0" style={{ background: "rgba(245,158,11,0.1)", color: "var(--soul-hiring)" }}>
          {t("ta.lockedNotice")}
          {request.cancelReason ? ` \u2014 ${request.cancelReason}` : ""}
        </div>
      ) : null}

      {/* Tabs: the stage on screen, or the trail */}
      <Tabs<DetailTab> tabs={[
        { id:"stage", label: user.role==="FINANCE_MANAGER" ? t("ta.approvalChain") : `${t("ta.stage")} ${num(viewStage)}` },
        { id:"activity", label:t("ta.tab.activity") }
      ]} value={tab} onChange={setTab}/>

      <div className="flex-1 soul-scroll px-5 py-4 flex flex-col gap-4">
        {tab === "stage" ? (
          <>
            <ContextualLine message={contextLine(request, viewStage, t, num)} />
            {panel}
          </>
        ) : (
          <ol className="flex flex-col gap-3">
            {request.activities.length === 0 ? <EmptyState title={t("empty")} /> : null}
            {request.activities.map((a) => (
              <li key={a.id} className="flex gap-3">
                <span className="status-dot mt-1.5" style={{ background: "var(--soul-primary)" }} />
                <span className="flex flex-col">
                  <span className="text-[12.5px]">{pick(a.message, a.messageEn)}</span>
                  <span className="text-[10.5px]" style={{ color: "var(--soul-text-muted)" }}>
                    {formatDate(a.createdAt, locale)}
                    {a.actor ? ` \u00b7 ${a.actor}` : ""}
                  </span>
                </span>
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  );
}

/** What the stage on screen is waiting on, in one sentence. */
function contextLine(
  request: RequestRow,
  viewStage: number,
  t: (k: TKey) => string,
  num: (v: string | number) => string,
): string | null {
  if (request.status === "CANCELLED" || request.status === "REJECTED") return null;

  if (viewStage === 1) {
    const waiting = request.approvals.filter((a) => a.status === "PENDING");
    if (waiting.length === 0) return t("ta.allApproved");
    return `${t("ta.pendingApproval")}: ${waiting.map((a) => t(`role.${a.role}` as TKey)).join("\u060c ")}`;
  }
  if (viewStage === 2) {
    const missing = request.jd?.missing.length ?? 0;
    if (missing > 0) return `${t("ta.jdCompletion")} \u2014 ${num(missing)} ${t("ta.fieldsRemaining")}`;
    return t("ta.publish");
  }
  if (viewStage === 3) {
    const waiting = request.candidates.filter((c) => !c.hidden && c.status === "RANKED").length;
    return waiting > 0 ? `${num(waiting)} ${t("ta.candidatesWaiting")}` : t("ta.nextStage");
  }
  if (viewStage === 4) {
    const scheduled = request.interviews.filter((i) => i.status === "SCHEDULED").length;
    return scheduled > 0 ? `${num(scheduled)} ${t("ta.interviewsScheduled")}` : t("ta.scheduleInterview");
  }
  return request.offer ? t("ta.finalizeContract") : t("ta.createOffer");
}
