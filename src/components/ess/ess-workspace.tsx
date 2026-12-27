"use client";
import { DownloadFile } from "@/components/ui/download";
import { ValidatedForm, readForm } from "@/components/ui/validated-form";

import { useSearchParams } from "next/navigation";

import { useState, useTransition } from "react";
import type { EssBoard, EssTask } from "@/server/queries/ess";
import { useLocale } from "@/i18n/client";
import { Avatar, Badge, Button, EmptyState, Field, Input, Modal, SectionTitle, Tabs, Textarea, WorkspaceHeader } from "@/components/ui/kit";
import { ArrowIcon, PlusIcon } from "@/components/shell/icons";
import { formatDate } from "@/lib/utils";
import type { TKey } from "@/i18n/locale";
import { addWorkReport, markAnnouncementRead, submitResignation } from "@/server/actions/ess";
import { ProfileWizard } from "./profile-wizard";

const ERRORS: Record<string, { fa: string; en: string }> = {
  BAD_ATTACHMENT: { fa: "نوع یا محتوای فایل معتبر نیست. سقف حجم ۱۰ مگابایت است.", en: "Invalid attachment or size above 10 MB." },
  SAVE_FAILED: { fa: "ذخیره انجام نشد. دوباره تلاش کنید.", en: "Could not save. Please retry." },
  INVALID_INPUT: { fa: "مقادیر فرم را بررسی کنید.", en: "Check the form values." },
  BAD_NATIONAL_ID: { fa: "کد ملی باید ۱۰ رقم باشد.", en: "A national ID must be 10 digits." },
  BAD_SHEBA: { fa: "۲۴ رقم معتبر شبا را با یا بدون IR وارد کنید.", en: "Enter a valid 24-digit IBAN with or without IR." },
  ALREADY_SUBMITTED: { fa: "درخواست استعفای شما قبلاً ثبت شده است.", en: "You have already submitted a resignation." },
  MISSING_FIELDS: { fa: "فیلدهای الزامی را کامل کنید.", en: "Fill in the required fields." },
  INVALID_LINK: { fa: "این لینک معتبر نیست.", en: "This link is not valid." },
  NOT_FOUND: { fa: "پروفایلی برای شما ثبت نشده است.", en: "No profile is linked to your account." },
};

type Tab = "inbox" | "profile" | "reports" | "payments";

export function EssWorkspace({ board, token }: { board: EssBoard; token?: string }) {
  const { t, pick, num, money, locale } = useLocale();
  const params = useSearchParams();
  const target = params.get("tab");
  const [tab, setTab] = useState<Tab>(target === "profile" || target === "payments" || target === "reports" ? target : "inbox");
  const [error, setError] = useState<string | null>(null);
  const [reportOpen, setReportOpen] = useState(false);
  const [resignOpen, setResignOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [wizardDismissed, setWizardDismissed] = useState(!token && (params.has("announcement") || target === "payments" || target === "reports" || target === "inbox"));
  const [wizardFinished, setWizardFinished] = useState(false);
  const [wizardReopened, setWizardReopened] = useState(false);

  const run = (fn: () => Promise<{ ok: boolean; error?: string }>, after?: () => void) =>
    startTransition(async () => {
      const res = await fn().catch(() => ({ ok: false, error: "SAVE_FAILED" }));
      if (res.ok) { setError(null); after?.(); }
      else {
        const e = res.error ? ERRORS[res.error] : null;
        setError(e ? (locale === "fa" ? e.fa : e.en) : (res.error ?? "error"));
      }
    });

  const emp = board.employee;
  const unread = board.announcements.filter((a) => !a.read).length;
  const openTasks = board.tasks.filter((x) => x.status === "OPEN").length;
  const badge = unread + openTasks;

  // On a unique link the wizard owns the screen until the profile is done
  // (Epic 01): phone verification first, then the four steps in order.
  // Saving the last step revalidates this page, which would otherwise whisk the
  // confirmation away before it is read — so the finished flag keeps it up.
  // Self-service is where the employee completes their own record, so the
  // wizard opens here as well as on the unique link.
  if (board.wizard && (wizardFinished || wizardReopened || (!board.wizard.done && !wizardDismissed))) {
    return (
      <ProfileWizard
        token={token}
        state={board.wizard}
        finished={wizardFinished}
        onFinished={() => setWizardFinished(true)}
        onDone={() => {
          setWizardFinished(false);
          setWizardReopened(false);
          setWizardDismissed(true);
        }}
        onLeave={() => {
          setWizardReopened(false);
          setWizardDismissed(true);
        }}
      />
    );
  }

  return (
    <div className="flex flex-col h-full min-h-0">
      <WorkspaceHeader
        title={t("ess.title")}
        subtitle={`${pick(emp.name, emp.nameEn)} · ${pick(emp.positionTitle, emp.positionTitleEn) ?? "—"}`}
        actions={
          !token && emp.status === "ACTIVE" ? (
            <Button variant="danger" onClick={() => setResignOpen(true)}>
              {t("ess.resign")}
            </Button>
          ) : null
        }
      />

      <div className="px-5 shrink-0">
        <Tabs
          tabs={[
            { id: "inbox" as Tab, label: `${t("ess.tab.inbox")}${badge ? ` (${num(badge)})` : ""}` },
            { id: "profile" as Tab, label: t("ess.tab.profile") },
            { id: "reports" as Tab, label: t("ess.tab.reports") },
            { id: "payments" as Tab, label: t("ess.tab.payments") },
          ]}
          value={tab}
          onChange={setTab}
        />
      </div>

      {error ? (
        <div role="alert" className="soul-save-error" onClick={() => setError(null)}>
          {error} <button type="button" aria-label="Close">×</button>
        </div>
      ) : null}

      <div className="flex-1 soul-scroll px-5 py-4">
        {/* ── Profile ─────────────────────────────── */}
        {tab === "profile" ? (
          <div className="flex flex-col gap-4 max-w-2xl">
            <section className="soul-card p-4 flex items-center gap-3">
              <Avatar name={pick(emp.name, emp.nameEn)} size={44} />
              <div className="min-w-0">
                <p className="text-[14px] font-semibold">{pick(emp.name, emp.nameEn)}</p>
                <p className="text-[11.5px]" dir="ltr" style={{ color: "var(--soul-text-muted)" }}>
                  {emp.email}
                </p>
              </div>
              <div className="flex-1" />
              <Badge tone={board.profileComplete ? "APPROVED" : "PENDING"}>
                {board.profileComplete ? t("ess.profileComplete") : t("ess.completeProfile")}
              </Badge>
            </section>

            <section className="soul-card p-4 flex flex-col gap-3">
              <SectionTitle
                action={
                  <Button size="sm" variant="primary" onClick={() => setWizardReopened(true)}>
                    {board.profileComplete ? t("ess.reviewProfile") : t("ess.completeProfile")}
                  </Button>
                }
              >
                {t("hr.personalInfo")}
              </SectionTitle>
              <div className="grid gap-x-8 gap-y-0 sm:grid-cols-2">
                <Info label={t("hr.nationalId")} value={emp.nationalId ? num(emp.nationalId) : emp.nationalId} />
                <Info label={t("hr.phone")} value={emp.phone ? num(emp.phone) : emp.phone} />
                <Info label={t("hr.bankAccount")} value={emp.bankAccount ? num(emp.bankAccount) : emp.bankAccount} />
                <Info label={t("hr.sheba")} value={emp.sheba ? num(emp.sheba) : emp.sheba} />
              </div>
              <p className="text-[10.5px] leading-6" style={{ color: "var(--soul-text-muted)" }}>
                {t("ess.identityOwnedByYou")}
              </p>
            </section>

            {!token && board.personalFiles.length > 0 && <section className="soul-card p-4">
              <SectionTitle>{t("hr.profile.tab.documents")}</SectionTitle>
              {board.personalFiles.map(file => <div key={file.id} className="text-sm break-words py-2">
                {file.title}
                <DownloadFile kind="employee" id={file.id} name={file.fileName}/>
              </div>)}
            </section>}
            <section className="soul-card p-4">
              <SectionTitle>{t("hr.employment")}</SectionTitle>
              <Info label={t("ta.position")} value={pick(emp.positionTitle, emp.positionTitleEn)} />
              <Info label={t("ta.department")} value={pick(emp.departmentName, emp.departmentNameEn)} />
              <Info label={t("ta.startDate")} value={emp.startDate ? formatDate(emp.startDate, locale) : null} />
              <Info label={t("ta.contractType")} value={emp.contractType} />
              <Info label={t("ta.contractMonths")} value={emp.contractDuration} />
            </section>
          </div>
        ) : null}

        {/* ── Inbox — two equal boxes, side by side ─── */}
        {tab === "inbox" ? (
          <div className="grid gap-3 lg:grid-cols-2 items-start">
            <TasksBox tasks={board.tasks} />
            <NotificationsBox board={board} token={token} run={run} />
          </div>
        ) : null}

        {/* ── Work reports ──────────────────────────── */}
        {tab === "reports" ? (
          <div className="flex flex-col gap-3 max-w-2xl">
            <div className="flex justify-end">
              <Button variant="primary" onClick={() => setReportOpen(true)}>
                <PlusIcon /> {t("ess.uploadReport")}
              </Button>
            </div>
            {board.workReports.length === 0 ? (
              <EmptyState title={t("empty")} />
            ) : (
              board.workReports.map((w) => (
                <article key={w.id} className="soul-card p-4">
                  <div className="flex items-center gap-2">
                    <h3 className="text-[13px] font-semibold flex-1">{w.title}</h3>
                    {w.periodLabel ? <Badge tone="DRAFT">{w.periodLabel}</Badge> : null}
                  </div>
                  {w.content ? (
                    <p className="text-[12.5px] leading-7 mt-2" style={{ color: "var(--soul-text-secondary)" }}>
                      {w.content}
                    </p>
                  ) : null}
                  <p className="text-[10.5px] mt-2" style={{ color: "var(--soul-text-muted)" }}>
                    {formatDate(w.createdAt, locale)}
                    <DownloadFile kind="report" id={w.id} name={w.fileName} />
                  </p>
                </article>
              ))
            )}
          </div>
        ) : null}

        {/* ── Payment history (read-only) ───────────── */}
        {tab === "payments" ? (
          <div className="max-w-3xl">
            {board.payments.length === 0 ? (
              <EmptyState title={t("empty")} />
            ) : (
              <div className="soul-card overflow-x-auto">
                <table className="w-full text-[12px]" style={{ borderCollapse: "collapse" }}>
                  <thead>
                    <tr style={{ background: "var(--soul-surface)" }}>
                      {[t("ess.month"), t("hr.baseSalary"), t("hr.bonus"), t("hr.deductions"), t("ess.amount"), t("hr.paymentStatus")].map((h) => (
                        <th key={h} className="text-start px-3 py-2.5 font-medium whitespace-nowrap" style={{ color: "var(--soul-text-secondary)", fontSize: 11 }}>
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {board.payments.map((p) => (
                      <tr id={`payment-${p.id}`} key={p.id} style={{ borderTop: "1px solid var(--soul-border)" }}>
                        <td className="px-3 py-2.5">{p.period}</td>
                        <td className="px-3 py-2.5 tabular">{money(p.baseSalary)}</td>
                        <td className="px-3 py-2.5 tabular">{p.bonus ? money(p.bonus) : "—"}</td>
                        <td className="px-3 py-2.5 tabular">{p.deductions ? money(p.deductions) : "—"}</td>
                        <td className="px-3 py-2.5 tabular font-semibold">{money(p.finalAmount)}</td>
                        <td className="px-3 py-2.5">
                          <Badge tone={p.status === "PAID" ? "APPROVED" : "PENDING"}>{t(`hr.pay.${p.status}` as TKey)}</Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ) : null}
      </div>

      {/* ── Upload report ─────────────────────────── */}
      <Modal
        open={reportOpen}
        title={t("ess.uploadReport")}
        onClose={() => setReportOpen(false)}
        footer={
          <>
            <Button onClick={() => setReportOpen(false)}>{t("cancel")}</Button>
            <Button variant="primary" type="submit" form="rep-form" disabled={pending}>
              {t("save")}
            </Button>
          </>
        }
      >
        <ValidatedForm
          id="rep-form"
          className="flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            const f = readForm(e.currentTarget);
            const file = f.get("file");
            run(() =>
              addWorkReport({
                token,
                title: String(f.get("title") ?? ""),
                content: String(f.get("content") ?? ""),
                periodLabel: String(f.get("periodLabel") ?? ""),
                file: file instanceof File && file.size ? file : undefined,
                fileName: file instanceof File && file.name ? file.name : undefined,
              }),
              () => setReportOpen(false),
            );
          }}
        >
          <Field label={t("ess.reportTitle")}>
            <Input name="title" required />
          </Field>
          <Field label={t("ess.reportPeriod")}>
            <Input name="periodLabel" placeholder={locale === "fa" ? "شهریور ۱۴۰۵" : "September 2026"} />
          </Field>
          <Field label={t("notes")}>
            <Textarea name="content" />
          </Field>
          <Field label="File" hint="PDF / Word / Excel / Image · 10 MB">
            <Input name="file" type="file" accept=".pdf,.doc,.docx,.txt,.csv,.xlsx,.jpg,.jpeg,.png,.webp" className="py-1.5 h-auto" />
          </Field>
        </ValidatedForm>
      </Modal>

      {/* ── Resignation ───────────────────────────── */}
      <Modal
        open={resignOpen}
        title={t("ess.resign")}
        onClose={() => setResignOpen(false)}
        footer={
          <>
            <Button onClick={() => setResignOpen(false)}>{t("cancel")}</Button>
            <Button variant="danger" type="submit" form="resign-form" disabled={pending || board.resignationSubmitted}>
              {t("confirm")}
            </Button>
          </>
        }
      >
        <ValidatedForm
          id="resign-form"
          onSubmit={(e) => {
            e.preventDefault();
            const f = readForm(e.currentTarget);
            run(() => submitResignation(String(f.get("notes") ?? "")), () => setResignOpen(false));
          }}
        >
          <p className="text-[12.5px] mb-3" style={{ color: "var(--soul-text-secondary)" }}>
            {board.resignationSubmitted ? t("ess.resignSubmitted") : t("ess.resignConfirm")}
          </p>
          <Field label={t("notes")}>
            <Textarea name="notes" disabled={board.resignationSubmitted} />
          </Field>
        </ValidatedForm>
      </Modal>
    </div>
  );
}

/**
 * Left box — Tasks. The Inbox only says what needs attention; the work itself
 * happens in the source process (Rule-02), so every row is a link out and the
 * status is read-only (Rule-04/05). Completed tasks move to Archive but are
 * never deleted (Rule-08).
 */
function TasksBox({ tasks }: { tasks: EssTask[] }) {
  const { t, num, pick, locale } = useLocale();
  const [view, setView] = useState<"active" | "archive">("active");

  const active = tasks.filter((x) => x.status === "OPEN");
  const archive = tasks.filter((x) => x.status === "COMPLETED");
  const shown = view === "active" ? active : archive;

  return (
    <section className="soul-card p-4 flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <SectionTitle>{t("ess.inbox.tasks")}</SectionTitle>
        <div className="flex-1" />
        <div className="flex rounded-lg p-0.5" style={{ background: "var(--soul-surface)" }}>
          {(["active", "archive"] as const).map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => setView(v)}
              className="px-2.5 h-6 rounded-md text-[11px] font-medium"
              style={{
                background: view === v ? "var(--soul-elevated)" : "transparent",
                color: view === v ? "var(--soul-text)" : "var(--soul-text-muted)",
              }}
            >
              {v === "active" ? t("ess.inbox.active") : t("ess.inbox.archive")}
              {v === "active" && active.length ? ` (${num(active.length)})` : ""}
            </button>
          ))}
        </div>
      </div>

      {shown.length === 0 ? (
        <EmptyState title={view === "active" ? t("ess.inbox.noTasks") : t("ess.inbox.noArchive")} />
      ) : (
        <div className="flex flex-col gap-2">
          {shown.map((task) => (
            <a
              id={task.id.replace(/^(onboard|return)-/, "task-")} key={task.id}
              href={task.href.startsWith("/me?tab=inbox#") ? task.href.slice(task.href.indexOf("#")) : task.href}
              className="flex items-center gap-3 px-3 py-2.5 rounded-xl"
              style={{ background: "var(--soul-surface)", border: "1px solid var(--soul-border)" }}
            >
              <span className="min-w-0 flex-1">
                <span className="block text-[12.5px] font-medium truncate-1">{pick(task.title, task.titleEn)}</span>
                {(task.detail || task.detailEn) && <span className="block text-xs mt-1">{pick(task.detail, task.detailEn)}</span>}
                <span className="block text-[11px] mt-0.5 truncate-1" style={{ color: "var(--soul-text-muted)" }}>
                  {pick(task.source, task.sourceEn)} · {formatDate(task.createdAt, locale)}
                </span>
              </span>
              <Badge tone={task.status === "OPEN" ? "PENDING" : "APPROVED"}>
                {task.status === "OPEN" ? t("ess.inbox.actionRequired") : t("ess.inbox.completed")}
              </Badge>
              <span style={{ color: "var(--soul-text-muted)" }}>
                <ArrowIcon />
              </span>
            </a>
          ))}
        </div>
      )}

      <p className="text-[10.5px] leading-5" style={{ color: "var(--soul-text-muted)" }}>
        {t("ess.inbox.autoNote")}
      </p>
    </section>
  );
}

/**
 * Right box — Notifications & Onboarding. Unlike a task a notification carries
 * no action (UX 7): opening one shows the full text and any attachment, and
 * marks it read. Unread items sort first (UX 8).
 */
function NotificationsBox({
  board,
  token,
  run,
}: {
  board: EssBoard;
  token?: string;
  run: (fn: () => Promise<{ ok: boolean; error?: string }>, after?: () => void) => void;
}) {
  const { t, pick, num, locale } = useLocale();
  const params = useSearchParams();
  const [openId, setOpenId] = useState<string | null>(params.get("announcement"));

  const items = [...board.announcements].sort((a, b) => Number(a.read) - Number(b.read));
  const unread = board.announcements.filter((a) => !a.read).length;

  return (
    <section className="soul-card p-4 flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <SectionTitle>{t("ess.inbox.notifications")}</SectionTitle>
        <div className="flex-1" />
        {unread ? <Badge tone="PENDING">{`${num(unread)} ${t("ess.unread")}`}</Badge> : null}
      </div>

      {items.length === 0 && board.documents.length === 0 ? <EmptyState title={t("ess.inbox.noNotifications")} /> : null}

      <div className="flex flex-col gap-2">
        {items.map((a) => {
          const expanded = openId === a.id;
          return (
            <article id={`announcement-${a.id}`} key={a.id} className="rounded-xl overflow-hidden" style={{ background: "var(--soul-surface)", border: "1px solid var(--soul-border)" }}>
              <button
                type="button"
                className="w-full flex items-center gap-2 px-3 py-2.5 text-start"
                onClick={() => {
                  setOpenId(expanded ? null : a.id);
                  if (!expanded && !a.read) run(() => markAnnouncementRead(a.id, token));
                }}
              >
                {!a.read ? <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: "var(--soul-primary)" }} /> : null}
                <span className="min-w-0 flex-1">
                  <span className="block text-[12.5px] font-medium truncate-1">{pick(a.title, a.titleEn)}</span>
                  <span className="block text-[11px] mt-0.5" style={{ color: "var(--soul-text-muted)" }}>
                    {a.authorName ? `${a.authorName} · ` : ""}
                    {formatDate(a.createdAt, locale)}
                  </span>
                </span>
                <Badge tone={a.read ? "APPROVED" : "PENDING"}>{a.read ? t("ess.read") : t("ess.unread")}</Badge>
              </button>

              {expanded ? (
                <div className="px-3 pb-3 flex flex-col gap-2" style={{ borderTop: "1px solid var(--soul-border)" }}>
                  <p className="text-[12.5px] leading-7 pt-2.5" style={{ color: "var(--soul-text-secondary)" }}>
                    {pick(a.body, a.bodyEn)}
                  </p>
                  <DownloadFile kind="announcement" id={a.id} name={a.fileName} />
                </div>
              ) : null}
            </article>
          );
        })}
      </div>

      {board.documents.length > 0 ? (
        <div className="flex flex-col gap-2 pt-1">
          <p className="text-[10.5px] font-semibold uppercase tracking-wider" style={{ color: "var(--soul-text-secondary)" }}>
            {t("ess.inbox.onboardingDocs")}
          </p>
          {board.documents.map((d) => (
            <div id={`document-${d.id}`} key={d.id} className="px-3 py-2.5 rounded-xl" style={{ background: "var(--soul-surface)", border: "1px solid var(--soul-border)" }}>
              <p className="text-[12.5px] font-medium">{pick(d.title, d.titleEn)}</p>
              {d.content ? (
                <p className="text-[12px] leading-7 mt-1" style={{ color: "var(--soul-text-secondary)" }}>
                  {d.content}
                </p>
              ) : null}
              <DownloadFile kind="document" id={d.id} name={d.fileName} />
            </div>
          ))}
        </div>
      ) : null}
    </section>
  );
}

function Info({ label, value }: { label: string; value: string | null | undefined }) {
  return (
    <div className="flex items-baseline gap-2 text-[12.5px] py-1">
      <span style={{ color: "var(--soul-text-muted)" }}>{label}:</span>
      <span>{value || "—"}</span>
    </div>
  );
}
