"use client";
import {reasons} from "@/lib/people";
import { DownloadFile } from "@/components/ui/download";
import { ValidatedForm, readForm } from "@/components/ui/validated-form";

import Link from "next/link";
import { useSearchParams } from "next/navigation";

import { useMemo, useState, useTransition } from "react";
import type { HrBoard, OnboardingRow } from "@/server/queries/hr";
import { useLocale } from "@/i18n/client";
import type { SessionUser } from "@/lib/permissions";
import { Avatar, Badge, Button, EmptyState, Field, Input, Modal, Pills, ProgressBar, SectionTitle, Tabs, Textarea, WorkspaceHeader } from "@/components/ui/kit";
import { FormEnumSelect, FormSelect, SoulSelect } from "@/components/ui/soul-select";
import { enumLabel } from "@/i18n/enums";
import { ArrowIcon, BellIcon, CheckIcon, DownloadIcon, PlusIcon, SearchIcon } from "@/components/shell/icons";
import { formatDate, pct } from "@/lib/utils";
import {
  addEmployeeDocument, addEmployee, approveOffboarding, checkOffboardingItem, checkOnboardingItem,
  createEmployeeNotification, createOnboardingRecord, deleteTemplate, exportPayrollCsv,
  openPayrollPeriod, saveTemplate, sendProfileLink, startOffboarding, updateEmployee,
  updatePayrollRow,
} from "@/server/actions/hr";

const ERRORS: Record<string, { fa: string; en: string }> = {
  BAD_ATTACHMENT: { fa: "نوع یا محتوای فایل معتبر نیست. سقف حجم ۱۰ مگابایت است.", en: "Invalid attachment or size above 10 MB." },
  SAVE_FAILED: { fa: "ذخیره انجام نشد. دوباره تلاش کنید.", en: "Could not save. Please retry." },
  INVALID_INPUT: { fa: "مقادیر فرم را بررسی کنید.", en: "Check the form values." },
  RECORD_EXISTS: { fa: "برای این کارمند رکورد آنبوردینگ وجود دارد.", en: "This employee already has an onboarding record." },
  NO_TEMPLATE: {
    fa: "برای جایگاه یا دپارتمان این کارمند قالب دسترسی تعریف نشده است. ابتدا از تب «قالب‌های دسترسی» یک قالب بسازید.",
    en: "No access template matches this employee's position or department. Create one in the Access Templates tab first.",
  },
  SIGNATURE_REQUIRED: { fa: "تحویل قلم بدون امضای دیجیتال ثبت نمی‌شود.", en: "Equipment handover needs the employee's signature." },
  ALREADY_OFFBOARDING: { fa: "این کارمند در فرآیند خروج است.", en: "This employee is already offboarding." },
  ALREADY_APPROVED: { fa: "این درخواست قبلاً تأیید شده است.", en: "This request was already approved." },
  EMPLOYEE_EXISTS: { fa: "کارمندی با این ایمیل وجود دارد.", en: "An employee with this email already exists." },
  POSITION_TAKEN: { fa: "این جایگاه پر است.", en: "That position is already filled." },
  PERIOD_EXISTS: { fa: "دوره این ماه از قبل باز است.", en: "This month's period is already open." },
  MISSING_FIELDS: { fa: "فیلدهای الزامی را کامل کنید.", en: "Fill in the required fields." },
  NO_DEPARTMENT: { fa: "حداقل یک دپارتمان انتخاب کنید.", en: "Select at least one department." },
  NOT_FOUND: { fa: "مورد یافت نشد.", en: "Not found." },
  FORBIDDEN: { fa: "دسترسی ندارید.", en: "You do not have access." },
};

type Tab = "onoff" | "payroll" | "employees";
type OnOffView = "onboarding" | "offboarding" | "templates";

export function HrWorkspace({
  board,
  user,
  openEmployeeId,
}: {
  board: HrBoard;
  user: SessionUser;
  openEmployeeId?: string | null;
}) {
  const { t, num } = useLocale();
  const target = useSearchParams().get("tab");
  const [tab, setTab] = useState<Tab>(openEmployeeId || target === "employees" ? "employees" : target === "payroll" ? "payroll" : "onoff");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const { locale } = useLocale();

  const run = (fn: () => Promise<{ ok: boolean; error?: string }>, after?: () => void) =>
    startTransition(async () => {
      const res = await fn().catch(() => ({ ok: false, error: "SAVE_FAILED" }));
      if (res.ok) { setError(null); after?.(); }
      else {
        const e = res.error ? ERRORS[res.error] : null;
        setError(e ? (locale === "fa" ? e.fa : e.en) : (res.error ?? "error"));
      }
    });

  const active = board.employees.filter((e) => e.status === "ACTIVE").length;
  const onboardingCount = board.onboarding.filter((o) => o.status === "IN_PROGRESS").length;
  const offboardingCount = board.offboarding.filter((o) => o.status !== "SETTLEMENT").length;

  return (
    <div className="flex flex-col h-full min-h-0">
      <WorkspaceHeader
        title={t("hr.title")}
        subtitle={`${num(active)} ${t("hr.activeEmployees")} · ${num(onboardingCount)} ${t("hr.onboarding")} · ${num(offboardingCount)} ${t("hr.offboarding")}`}
      />

      <div className="px-5 shrink-0">
        <Tabs
          tabs={[
            { id: "onoff" as Tab, label: t("hr.tab.onoff") },
            { id: "payroll" as Tab, label: t("hr.tab.payroll") },
            { id: "employees" as Tab, label: t("hr.tab.employees") },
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
        {tab === "onoff" ? <OnOffTab board={board} run={run} pending={pending} /> : null}
        {tab === "payroll" ? <PayrollTab board={board} run={run} pending={pending} /> : null}
        {tab === "employees" ? <EmployeesTab board={board} run={run} pending={pending} user={user} openEmployeeId={openEmployeeId} /> : null}
      </div>
    </div>
  );
}

type RunFn = (fn: () => Promise<{ ok: boolean; error?: string }>, after?: () => void) => void;

/* ═══════════════ Tab 1 — Onboarding & Offboarding ═══════════════ */

function OnOffTab({ board, run, pending }: { board: HrBoard; run: RunFn; pending: boolean }) {
  const { t } = useLocale();
  const params = useSearchParams();
  const [view, setView] = useState<OnOffView>(params.has("offboarding") ? "offboarding" : "onboarding");

  return (
    <div className="flex flex-col gap-4">
      <Pills
        items={[
          { id: "onboarding" as OnOffView, label: t("hr.onboarding") },
          { id: "offboarding" as OnOffView, label: t("hr.offboarding") },
          { id: "templates" as OnOffView, label: t("hr.accessTemplates") },
        ]}
        value={view}
        onChange={setView}
      />
      {view === "onboarding" ? <OnboardingView board={board} run={run} pending={pending} /> : null}
      {view === "offboarding" ? <OffboardingView board={board} run={run} pending={pending} /> : null}
      {view === "templates" ? <TemplatesView board={board} run={run} pending={pending} /> : null}
    </div>
  );
}

function OnboardingView({ board, run, pending }: { board: HrBoard; run: RunFn; pending: boolean }) {
  const { t, pick, num, locale } = useLocale();
  const params = useSearchParams();
  const [open, setOpen] = useState<string | null>(params.get("onboarding"));
  const [signFor, setSignFor] = useState<{ id: string; label: string } | null>(null);

  const withoutRecord = board.employees.filter((e) => e.status === "ACTIVE" && !e.hasOnboarding);
  const inProgress = board.onboarding.filter((o) => o.status === "IN_PROGRESS");
  const completed = board.onboarding.filter((o) => o.status === "COMPLETED");

  const renderRecord = (record: OnboardingRow) => {
    const done = record.items.filter((i) => i.checked).length;
    const expanded = open === record.id;
    return (
      <div key={record.id} id={`on-${record.id}`} className="soul-card overflow-hidden">
        <button
          type="button"
          onClick={() => setOpen(expanded ? null : record.id)}
          className="onboard-heading w-full flex items-center gap-3 px-3.5 py-3 text-start"
        >
          <Avatar name={pick(record.employeeName, record.employeeNameEn)} size={32} />
          <span className="flex flex-col min-w-0 flex-1">
            <span className="text-[13px] font-semibold truncate-1">{pick(record.employeeName, record.employeeNameEn)}</span>
            <span className="text-[11px] truncate-1" style={{ color: "var(--soul-text-muted)" }}>
              {record.positionTitle ?? "—"}
              {record.departmentName ? ` · ${record.departmentName}` : ""}
            </span>
          </span>
          <span className="hidden sm:flex flex-col items-end gap-1 w-32 shrink-0">
            <span className="text-[10.5px]" style={{ color: "var(--soul-text-muted)" }}>
              {num(`${done}/${record.items.length}`)} {t("hr.done")}
            </span>
            <ProgressBar value={pct(done, record.items.length)} tone={done === record.items.length ? "var(--soul-filled)" : undefined} />
          </span>
          {record.daysToProductive !== null ? (
            <Badge tone="DRAFT">
              {t("hr.timeToProductive")}: {num(record.daysToProductive)} {t("hr.days")}
            </Badge>
          ) : null}
          <Badge tone={record.status === "COMPLETED" ? "APPROVED" : "PENDING"}>
            {record.status === "COMPLETED" ? t("hr.completedCount") : t("hr.inProgress")}
          </Badge>
        </button>

        {expanded ? (
          <div className="px-3.5 pb-3.5 flex flex-col gap-3" style={{ borderTop: "1px solid var(--soul-border)" }}>
            {(["SYSTEM", "EQUIPMENT", "DOCUMENT"] as const).map((type) => {
              const items = record.items.filter((i) => i.type === type);
              if (items.length === 0) return null;
              const label = type === "SYSTEM" ? t("hr.systems") : type === "EQUIPMENT" ? t("hr.equipment") : t("hr.documents");
              return (
                <div key={type} className="pt-3">
                  <SectionTitle>{label}</SectionTitle>
                  <div className="flex flex-col gap-1.5">
                    {items.map((item) => (
                      <label key={item.id} className="flex items-center gap-2.5 px-3 py-2 rounded-lg cursor-pointer" style={{ background: "var(--soul-surface)" }}>
                        <input
                          type="checkbox"
                          checked={item.checked}
                          disabled={pending}
                          onChange={() => {
                            // Handing over equipment requires a signature first.
                            if (type === "EQUIPMENT" && !item.checked) setSignFor({ id: item.id, label: pick(item.label, item.labelEn) });
                            else run(() => checkOnboardingItem(item.id));
                          }}
                        />
                        <span className="text-[12px] flex-1">{pick(item.label, item.labelEn)}</span>
                        {item.signature ? (
                          <span className="text-[10.5px]" style={{ color: "var(--soul-filled)" }}>
                            {t("hr.signedBy")}: {item.signature}
                            {item.signedAt ? ` · ${formatDate(item.signedAt, locale)}` : ""}
                          </span>
                        ) : null}
                      </label>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        ) : null}
      </div>
    );
  };

  return (
    <div className="flex flex-col gap-4">
      {inProgress.length > 0 ? (
        <section>
          <SectionTitle>
            {t("hr.inProgress")} ({num(inProgress.length)})
          </SectionTitle>
          <div className="flex flex-col gap-2">{inProgress.map(renderRecord)}</div>
        </section>
      ) : null}

      {withoutRecord.length > 0 ? (
        <section>
          <SectionTitle>⚠ {t("hr.withoutRecord")}</SectionTitle>
          <div className="flex flex-col gap-2">
            {withoutRecord.map((e) => (
              <div key={e.id} className="soul-card flex items-center gap-3 px-3.5 py-2.5">
                <Avatar name={pick(e.name, e.nameEn)} size={30} />
                <span className="flex flex-col min-w-0 flex-1">
                  <span className="text-[12.5px] font-medium truncate-1">{pick(e.name, e.nameEn)}</span>
                  <span className="text-[11px] truncate-1" style={{ color: "var(--soul-text-muted)" }}>
                    {e.positionTitle ?? "—"}
                  </span>
                </span>
                <Button size="sm" variant="primary" disabled={pending} onClick={() => run(() => createOnboardingRecord(e.id))}>
                  {t("hr.createChecklist")}
                </Button>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {completed.length > 0 ? (
        <section>
          <SectionTitle>
            {t("hr.completedCount")} ({num(completed.length)})
          </SectionTitle>
          <div className="flex flex-col gap-2">{completed.map(renderRecord)}</div>
        </section>
      ) : null}

      {board.onboarding.length === 0 && withoutRecord.length === 0 ? <EmptyState title={t("empty")} /> : null}

      <Modal
        open={Boolean(signFor)}
        title={t("hr.signAndDeliver")}
        onClose={() => setSignFor(null)}
        footer={
          <>
            <Button onClick={() => setSignFor(null)}>{t("cancel")}</Button>
            <Button variant="primary" type="submit" form="sign-form" disabled={pending}>
              {t("confirm")}
            </Button>
          </>
        }
      >
        <ValidatedForm
          id="sign-form"
          onSubmit={(e) => {
            e.preventDefault();
            const f = readForm(e.currentTarget);
            const id = signFor!.id;
            run(() => checkOnboardingItem(id, String(f.get("signature") ?? "")), () => setSignFor(null));
          }}
        >
          <p className="text-[12.5px] mb-3">{signFor?.label}</p>
          <Field label={t("hr.signature")} hint={locale === "fa" ? "نام کارمند به‌عنوان تأیید تحویل" : "employee name as confirmation"}>
            <Input name="signature" required />
          </Field>
        </ValidatedForm>
      </Modal>
    </div>
  );
}

function OffboardingView({ board, run, pending }: { board: HrBoard; run: RunFn; pending: boolean }) {
  const { t, pick, num, locale } = useLocale();
  const [startFor, setStartFor] = useState(false);
  const [codes,setCodes]=useState<Record<string,string>>({});

  const columns = [
    { id: "REQUESTED", label: t("hr.exitRequests") },
    { id: "APPROVED", label: t("hr.approvedExit") },
    { id: "SETTLEMENT", label: t("hr.settlement") },
  ];

  return (
    <div className="flex flex-col gap-3">
      <div className="flex justify-end">
        <Button onClick={() => setStartFor(true)}>
          <PlusIcon /> {t("hr.terminate")}
        </Button>
      </div>

      <div className="grid gap-3 lg:grid-cols-3">
        {columns.map((col) => {
          const rows = board.offboarding.filter((o) => o.status === col.id);
          return (
            <div key={col.id} className="flex flex-col gap-2 min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: "var(--soul-text-secondary)" }}>
                  {col.label}
                </h3>
                <Badge tone="DRAFT">{num(rows.length)}</Badge>
              </div>
              {rows.length === 0 ? (
                <p className="text-[11.5px] px-3 py-6 text-center rounded-lg" style={{ color: "var(--soul-text-muted)", background: "var(--soul-surface)" }}>
                  —
                </p>
              ) : (
                rows.map((o) => {
                  const done = o.items.filter((i) => i.checked).length;
                  return (
                    <div key={o.id} id={`off-${o.id}`} className="soul-card p-3 flex flex-col gap-2">
                      <div className="flex items-center gap-2.5">
                        <Avatar name={pick(o.employeeName, o.employeeNameEn)} size={28} />
                        <span className="flex flex-col min-w-0 flex-1">
                          <span className="text-[12.5px] font-medium truncate-1">{pick(o.employeeName, o.employeeNameEn)}</span>
                          <span className="text-[10.5px] truncate-1" style={{ color: "var(--soul-text-muted)" }}>
                            {o.positionTitle ?? "—"}
                          </span>
                        </span>
                        <Badge tone={o.source === "RESIGNATION" ? "PENDING" : "REJECTED"}>
                          {enumLabel("offboardingSource", o.source, locale)}
                        </Badge>
                      </div>

                      {o.notes ? (
                        <p className="text-[11px]" style={{ color: "var(--soul-text-secondary)" }}>
                          {o.notes}
                        </p>
                      ) : null}

                      {o.status === "REQUESTED" ? (
                        <>
                        <select className="p-2 rounded border bg-elevated text-xs" aria-label={pick("دلیل خروج","Exit reason")} value={codes[o.id]??""} onChange={e=>setCodes({...codes,[o.id]:e.target.value})}>
                          <option value="">{pick("دلیل خروج · نامشخص","Exit reason · unknown")}</option>
                          {reasons.map(([id,fa,en])=><option key={id} value={id}>{pick(fa,en)}</option>)}
                        </select>
                        <Button size="sm" variant="primary" disabled={pending} onClick={() => run(() => approveOffboarding(o.id,codes[o.id]))}>
                          {t("hr.approveExit")}
                        </Button></>
                      ) : null}

                      {o.items.length > 0 ? (
                        <>
                          <div className="flex items-center gap-2">
                            <ProgressBar value={pct(done, o.items.length)} tone={done === o.items.length ? "var(--soul-filled)" : undefined} />
                            <span className="text-[10.5px] tabular shrink-0" style={{ color: "var(--soul-text-muted)" }}>
                              {num(`${done}/${o.items.length}`)}
                            </span>
                          </div>
                          <div className="flex flex-col gap-1">
                            {o.items.map((i) => (
                              <label key={i.id} className="flex items-center gap-2 text-[11.5px] cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={i.checked}
                                  disabled={pending || o.status === "SETTLEMENT"}
                                  onChange={() => run(() => checkOffboardingItem(i.id))}
                                />
                                <span style={{ color: i.checked ? "var(--soul-text-muted)" : undefined, textDecoration: i.checked ? "line-through" : undefined }}>
                                  {pick(i.label, i.labelEn)}
                                </span>
                              </label>
                            ))}
                          </div>
                        </>
                      ) : null}

                      {o.exitDate ? (
                        <p className="text-[10.5px]" style={{ color: "var(--soul-filled)" }}>
                          {formatDate(o.exitDate, locale)}
                        </p>
                      ) : null}
                    </div>
                  );
                })
              )}
            </div>
          );
        })}
      </div>

      <Modal
        open={startFor}
        title={t("hr.terminate")}
        onClose={() => setStartFor(false)}
        footer={
          <>
            <Button onClick={() => setStartFor(false)}>{t("cancel")}</Button>
            <Button variant="danger" type="submit" form="off-form" disabled={pending}>
              {t("confirm")}
            </Button>
          </>
        }
      >
        <ValidatedForm
          id="off-form"
          className="flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            const f = readForm(e.currentTarget);
            run(() => startOffboarding(String(f.get("employeeId")), "HR_DIRECT", String(f.get("notes") ?? "")), () => setStartFor(false));
          }}
        >
          <Field label={t("hr.employeeList")}>
            <FormSelect
              name="employeeId"
              required
              searchable
              defaultValue={board.employees.find((e) => e.status === "ACTIVE")?.id ?? ""}
              options={board.employees
                .filter((e) => e.status === "ACTIVE")
                .map((e) => ({ value: e.id, label: pick(e.name, e.nameEn), hint: e.positionTitle ?? undefined }))}
            />
          </Field>
          <Field label={t("notes")}>
            <Textarea name="notes" />
          </Field>
        </ValidatedForm>
      </Modal>
    </div>
  );
}

function TemplatesView({ board, run, pending }: { board: HrBoard; run: RunFn; pending: boolean }) {
  const { t, pick } = useLocale();
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const current = board.templates.find((x) => x.id === editing);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-start gap-2 flex-wrap">
        <div className="min-w-0">
          <h3 className="text-[14px] font-semibold">{t("hr.templatesTitle")}</h3>
          <p className="text-[11.5px] mt-0.5" style={{ color: "var(--soul-text-muted)" }}>
            {t("hr.templatesLead")}
          </p>
        </div>
        <div className="flex-1" />
        <Button variant="primary" onClick={() => setEditing("new")}>
          <PlusIcon /> {t("hr.newTemplate")}
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {board.templates.map((tpl) => {
          const systems = tpl.items.filter((i) => i.type === "SYSTEM");
          const equipment = tpl.items.filter((i) => i.type !== "SYSTEM");
          return (
            <div key={tpl.id} className="soul-card p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-[13px] font-semibold truncate">{tpl.departmentName ?? tpl.name}</h4>
                <Button size="sm" variant="quiet" onClick={() => setEditing(tpl.id)}>
                  {t("edit")}
                </Button>
              </div>
              {tpl.positionTitle ? (
                <p className="text-[11px] -mt-2" style={{ color: "var(--soul-text-muted)" }}>
                  {tpl.positionTitle}
                </p>
              ) : null}

              <TemplateGroup label={t("hr.systems")} count={systems.length} dot="var(--soul-primary)">
                {systems.map((i) => pick(i.label, i.labelEn))}
              </TemplateGroup>
              <TemplateGroup label={t("hr.equipment")} count={equipment.length} dot="var(--soul-hiring)">
                {equipment.map((i) => pick(i.label, i.labelEn))}
              </TemplateGroup>
            </div>
          );
        })}
        {board.templates.length === 0 ? <EmptyState title={t("empty")} /> : null}
      </div>

      <Modal
        open={editing !== null}
        title={current ? t("edit") : t("hr.newTemplate")}
        onClose={() => setEditing(null)}
        footer={
          <>
            {current ? (
              <Button
                variant="danger"
                disabled={pending}
                onClick={() => {
                  run(() => deleteTemplate(current.id), () => setEditing(null));
                }}
              >
                {t("delete")}
              </Button>
            ) : null}
            <div className="flex-1" />
            <Button onClick={() => setEditing(null)}>{t("cancel")}</Button>
            <Button variant="primary" type="submit" form="tpl-form" disabled={pending}>
              {t("save")}
            </Button>
          </>
        }
      >
        <ValidatedForm
          id="tpl-form"
          className="flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            const f = readForm(e.currentTarget);
            run(() =>
              saveTemplate({
                id: current?.id,
                name: String(f.get("name") ?? ""),
                departmentId: String(f.get("departmentId") ?? ""),
                systems: String(f.get("systems") ?? "").split("\n").map((s) => s.trim()).filter(Boolean),
                equipment: String(f.get("equipment") ?? "").split("\n").map((s) => s.trim()).filter(Boolean),
              }),
              () => setEditing(null),
            );
          }}
        >
          <Field label={t("set.docTitle")}>
            <Input name="name" defaultValue={current?.name} required />
          </Field>
          <Field label={t("hr.templateFor")}>
            <FormSelect
              name="departmentId"
              defaultValue={current?.departmentId ?? ""}
              placeholder="—"
              options={board.departments.map((d) => ({ value: d.id, label: pick(d.name, d.nameEn) }))}
            />
          </Field>
          <Field label={t("hr.systems")} hint="یک مورد در هر خط | one per line">
            <Textarea name="systems" defaultValue={current?.items.filter((i) => i.type === "SYSTEM").map((i) => i.label).join("\n")} />
          </Field>
          <Field label={t("hr.equipment")} hint="یک مورد در هر خط | one per line">
            <Textarea name="equipment" defaultValue={current?.items.filter((i) => i.type === "EQUIPMENT").map((i) => i.label).join("\n")} />
          </Field>
        </ValidatedForm>
      </Modal>
    </div>
  );
}

/* ═══════════════ Tab 2 — Payroll ═══════════════ */

function PayrollTab({ board, run, pending }: { board: HrBoard; run: RunFn; pending: boolean }) {
  const { t, pick, num, money, locale } = useLocale();
  const [editing, setEditing] = useState<string | null>(null);
  const [showOutstanding, setShowOutstanding] = useState(false);

  const rows = showOutstanding ? board.payroll.filter((r) => r.status !== "PAID") : board.payroll;
  const current = board.payroll.find((r) => r.id === editing);
  // Only genuinely deferred payments get the callout — an ordinary unpaid row
  // is the normal state of an open period and belongs in the table below.
  const deferred = board.payroll.filter((r) => r.status === "DEFERRED");

  // The four figures the period is judged on, summed from its own rows.
  const totals = board.payroll.reduce(
    (acc, r) => ({
      base: acc.base + r.baseSalary,
      bonus: acc.bonus + r.bonus,
      deductions: acc.deductions + r.deductions,
      net: acc.net + r.finalAmount,
    }),
    { base: 0, bonus: 0, deductions: 0, net: 0 },
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="min-w-0">
        <h3 className="text-[14px] font-semibold">{t("hr.payrollTitle")}</h3>
        {deferred.length > 0 ? (
          <p className="text-[11.5px] mt-0.5" style={{ color: "var(--soul-hiring)" }}>
            ⚠ {num(deferred.length)} {t("hr.pendingPayment")}
          </p>
        ) : null}
      </div>

      <div className="flex items-center gap-2 flex-wrap">
        <SoulSelect
          value={board.activePeriodId ?? ""}
          size="sm"
          className="w-48"
          ariaLabel={t("hr.payrollPeriod")}
          onChange={(v) => {
            const url = new URL(window.location.href);
            url.searchParams.set("period", v);
            window.location.href = url.toString();
          }}
          options={board.periods.map((p) => ({ value: p.id, label: p.label }))}
        />
        <Button onClick={() => setShowOutstanding((v) => !v)}>
          {showOutstanding ? t("all") : t("hr.outstanding")}
        </Button>
        <div className="flex-1" />
        <Button disabled={pending} onClick={() => run(() => openPayrollPeriod())}>
          <PlusIcon /> {t("hr.payrollPeriod")}
        </Button>
        <Button
          onClick={async () => {
            if (!board.activePeriodId) return;
            const res = await exportPayrollCsv(board.activePeriodId);
            if (res.ok && res.data) {
              const blob = new Blob([res.data], { type: "text/csv;charset=utf-8" });
              const a = document.createElement("a");
              a.href = URL.createObjectURL(blob);
              a.download = "payroll.csv";
              a.click();
              URL.revokeObjectURL(a.href);
            }
          }}
        >
          <DownloadIcon /> {t("hr.exportExcel")}
        </Button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        <SmallStat value={money(totals.base)} label={t("hr.totalBase")} />
        <SmallStat value={money(totals.bonus)} label={t("hr.totalBonus")} tone="var(--soul-filled)" />
        <SmallStat value={money(totals.deductions)} label={t("hr.totalDeductions")} tone="#f87171" />
        <SmallStat value={money(totals.net)} label={t("hr.netPayroll")} tone="var(--soul-primary-hover)" />
      </div>

      {/* Whatever is still owed, with the one action that settles it. */}
      {deferred.length > 0 ? (
        <section className="soul-card p-4 flex flex-col gap-2" style={{ borderColor: "rgba(245,158,11,0.3)" }}>
          <SectionTitle>{t("hr.pendingPayments")}</SectionTitle>
          {deferred.map((r) => (
            <div
              key={r.id}
              className="flex items-center gap-3 px-3 py-2.5 rounded-lg"
              style={{ background: "rgba(245,158,11,0.06)", border: "1px solid rgba(245,158,11,0.2)" }}
            >
              <span className="flex flex-col min-w-0 flex-1">
                <span className="text-[12.5px] font-medium truncate">{pick(r.employeeName, r.employeeNameEn)}</span>
                <span className="text-[11px]" style={{ color: "var(--soul-text-muted)" }}>
                  {r.departmentName ?? "—"}
                </span>
              </span>
              <span className="text-[12.5px] tabular">{money(r.finalAmount)}</span>
              <Badge tone="PENDING">{enumLabel("paymentStatus", r.status, locale)}</Badge>
              <Button
                size="sm"
                variant="primary"
                disabled={pending}
                onClick={() => run(() => updatePayrollRow(r.id, { bonus: r.bonus, deductions: r.deductions, status: "PAID", notes: r.notes ?? "" }))}
              >
                {t("hr.markPaid")}
              </Button>
            </div>
          ))}
        </section>
      ) : null}

      <div className="soul-card overflow-x-auto">
        <table className="w-full text-[12px]" style={{ borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ background: "var(--soul-surface)" }}>
              {[t("hr.employeeList"), t("rep.departments"), t("hr.baseSalary"), t("hr.bonus"), t("hr.deductions"), t("hr.finalAmount"), t("hr.paymentStatus"), ""].map((h, i) => (
                <th key={i} className="text-start px-3 py-2.5 font-medium whitespace-nowrap" style={{ color: "var(--soul-text-secondary)", fontSize: 11 }}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} style={{ borderTop: "1px solid var(--soul-border)" }}>
                <td className="px-3 py-2.5">
                  <span className="flex items-center gap-2">
                    <Avatar name={pick(r.employeeName, r.employeeNameEn)} size={24} />
                    <span className="truncate">{pick(r.employeeName, r.employeeNameEn)}</span>
                  </span>
                </td>
                <td className="px-3 py-2.5" style={{ color: "var(--soul-text-secondary)" }}>
                  {r.departmentName ?? "—"}
                </td>
                <td className="px-3 py-2.5 tabular">{money(r.baseSalary)}</td>
                <td className="px-3 py-2.5 tabular" style={{ color: r.bonus ? "var(--soul-filled)" : undefined }}>
                  {r.bonus ? money(r.bonus) : "—"}
                </td>
                <td className="px-3 py-2.5 tabular" style={{ color: r.deductions ? "var(--soul-error)" : undefined }}>
                  {r.deductions ? money(r.deductions) : "—"}
                </td>
                <td className="px-3 py-2.5 tabular font-semibold">{money(r.finalAmount)}</td>
                <td className="px-3 py-2.5">
                  <Badge tone={r.status === "PAID" ? "APPROVED" : r.status === "DEFERRED" ? "REJECTED" : "PENDING"}>
                    {enumLabel("paymentStatus", r.status, locale)}
                  </Badge>
                </td>
                <td className="px-3 py-2.5">
                  {board.canManage ? (
                    <Button size="sm" onClick={() => setEditing(r.id)}>
                      {t("edit")}
                    </Button>
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 ? <EmptyState title={t("empty")} /> : null}
      </div>

      <p className="text-[11px]" style={{ color: "var(--soul-text-muted)" }}>
        {num(rows.length)} {t("hr.employeeList")}
      </p>

      <Modal
        open={Boolean(editing)}
        title={t("hr.tab.payroll")}
        onClose={() => setEditing(null)}
        footer={
          <>
            <Button onClick={() => setEditing(null)}>{t("cancel")}</Button>
            <Button variant="primary" type="submit" form="pay-form" disabled={pending}>
              {t("save")}
            </Button>
          </>
        }
      >
        {current ? (
          <ValidatedForm
            id="pay-form"
            className="flex flex-col gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              const f = readForm(e.currentTarget);
              run(() =>
                updatePayrollRow(current.id, {
                  bonus: Number(f.get("bonus") ?? 0),
                  deductions: Number(f.get("deductions") ?? 0),
                  status: String(f.get("status") ?? "PENDING"),
                  notes: String(f.get("notes") ?? ""),
                }),
                () => setEditing(null),
              );
            }}
          >
            <p className="text-[12.5px] font-semibold">{pick(current.employeeName, current.employeeNameEn)}</p>
            <Field label={t("hr.baseSalary")}>
              <Input name="baseSalary" value={current.baseSalary} readOnly disabled />
            </Field>
            <Field label={t("hr.bonus")}>
              <Input name="bonus" type="number" defaultValue={current.bonus} />
            </Field>
            <Field label={t("hr.deductions")}>
              <Input name="deductions" type="number" defaultValue={current.deductions} />
            </Field>
            <Field label={t("hr.paymentStatus")}>
              <FormEnumSelect name="status" defaultValue={current.status} enumName="paymentStatus" />
            </Field>
            <Field label={t("notes")}>
              <Textarea name="notes" defaultValue={current.notes ?? ""} className="min-h-16" />
            </Field>
          </ValidatedForm>
        ) : null}
      </Modal>
    </div>
  );
}

/** One labelled group of template entries, with its own count. */
function TemplateGroup({ label, count, dot, children }: { label: string; count: number; dot: string; children: string[] }) {
  const { num } = useLocale();
  return (
    <div>
      <p className="text-[10px] font-semibold uppercase tracking-wide mb-1.5" style={{ color: "var(--soul-text-muted)" }}>
        {label} ({num(count)})
      </p>
      <div className="flex flex-col gap-1">
        {children.length === 0 ? (
          <span className="text-[11.5px]" style={{ color: "var(--soul-text-muted)" }}>
            —
          </span>
        ) : (
          children.map((name) => (
            <span key={name} className="flex items-center gap-2 text-[11.5px]" style={{ color: "var(--soul-text-secondary)" }}>
              <span className="status-dot" style={{ background: dot }} />
              {name}
            </span>
          ))
        )}
      </div>
    </div>
  );
}

function SmallStat({ value, label, tone }: { value: string; label: string; tone?: string }) {
  return (
    <div className="soul-card px-3.5 py-3">
      <p className="text-[15px] font-bold tabular leading-tight" style={{ color: tone ?? "var(--soul-text)" }}>
        {value}
      </p>
      <p className="text-[10.5px] mt-1" style={{ color: "var(--soul-text-secondary)" }}>
        {label}
      </p>
    </div>
  );
}

/* ═══════════════ Tab 3 — Employee management ═══════════════ */

function EmployeesTab({
  board,
  run,
  pending,
  user,
  openEmployeeId,
}: {
  board: HrBoard;
  run: RunFn;
  pending: boolean;
  user: SessionUser;
  openEmployeeId?: string | null;
}) {
  const { t, pick, num, locale } = useLocale();
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState(openEmployeeId ? "ALL" : "ACTIVE");
  const [deptFilter, setDeptFilter] = useState("ALL");
  const [selected, setSelected] = useState<string | null>(openEmployeeId ?? null);
  const [addOpen, setAddOpen] = useState(false);
  const [deptId, setDeptId] = useState("");
  const [teamId, setTeamId] = useState("");
  const [link, setLink] = useState<string | null>(null);
  const [notifyOpen, setNotifyOpen] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return board.employees.filter((e) => {
      if (statusFilter !== "ALL" && e.status !== statusFilter) return false;
      if (deptFilter !== "ALL" && e.departmentName !== deptFilter) return false;
      if (!q) return true;
      return `${e.name} ${e.nameEn} ${e.email} ${e.positionTitle ?? ""}`.toLowerCase().includes(q);
    });
  }, [board.employees, query, statusFilter, deptFilter]);

  const activeCount = board.employees.filter((e) => e.status === "ACTIVE").length;
  const exitingCount = board.offboarding.filter((o) => o.status !== "SETTLEMENT").length;

  const employee = board.employees.find((e) => e.id === selected) ?? null;
  const dept = board.vacancies.find((d) => d.id === deptId);
  const team = dept?.teams.find((x) => x.id === teamId);
  const canManage = board.canManage && user.role !== "DEPARTMENT_MANAGER";

  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        <SmallStat value={num(activeCount)} label={t("hr.activeEmployees")} tone="var(--soul-filled)" />
        <SmallStat value={num(exitingCount)} label={t("hr.offboardingCount")} tone="var(--soul-hiring)" />
        <SmallStat value={num(board.employees.length)} label={t("hr.totalHeadcount")} tone="var(--soul-primary-hover)" />
      </div>

      <div className="flex items-center gap-2 flex-wrap">
        <div
          className="flex-1 min-w-48 flex items-center gap-2 px-2.5 h-9 rounded-lg"
          style={{ background: "var(--soul-surface)", border: "1px solid var(--soul-border)" }}
        >
          <SearchIcon />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("search")}
            className="bg-transparent border-0 outline-none text-[12.5px] w-full"
            style={{ color: "var(--soul-text)" }}
          />
        </div>
        <div className="w-36 shrink-0">
          <SoulSelect
            value={statusFilter}
            onChange={setStatusFilter}
            size="sm"
            ariaLabel={t("hr.filterStatus")}
            options={[
              { value: "ALL", label: t("all") },
              ...["ACTIVE", "PENDING", "INACTIVE"].map((x) => ({ value: x, label: enumLabel("employeeStatus", x, locale) })),
            ]}
          />
        </div>
        <div className="w-40 shrink-0">
          <SoulSelect
            value={deptFilter}
            onChange={setDeptFilter}
            size="sm"
            ariaLabel={t("hr.filterDept")}
            options={[
              { value: "ALL", label: t("hr.allDepts") },
              ...board.departments.map((d) => ({ value: d.name, label: pick(d.name, d.nameEn) })),
            ]}
          />
        </div>
        {canManage ? (
          <Button variant="primary" onClick={() => setAddOpen(true)}>
            <PlusIcon /> {t("hr.addEmployee")}
          </Button>
        ) : null}
        {/* Rule-12: only the CEO and the HR manager may broadcast. */}
        {board.canManage ? (
          <Button onClick={() => setNotifyOpen(true)}>
            <BellIcon /> {t("hr.notify")}
          </Button>
        ) : null}
      </div>

      <div className="flex flex-col gap-2">
        {filtered.map((e) => (
          <button
            key={e.id}
            type="button"
            onClick={() => setSelected(e.id)}
            className="soul-card soul-card-hover flex items-center gap-3 px-3.5 py-2.5 text-start"
          >
            <Avatar name={pick(e.name, e.nameEn)} size={32} />
            <span className="flex flex-col min-w-0 flex-1">
              <span className="flex items-center gap-2 flex-wrap">
                <span className="text-[12.5px] font-medium truncate-1">{pick(e.name, e.nameEn)}</span>
                <Badge tone={e.status === "ACTIVE" ? "APPROVED" : e.status === "PENDING" ? "PENDING" : "DRAFT"}>
                  {enumLabel("employeeStatus", e.status, locale)}
                </Badge>
              </span>
              <span className="text-[11px] truncate-1 mt-0.5" style={{ color: "var(--soul-text-muted)" }}>
                {e.positionTitle ?? "—"}
                {e.departmentName ? ` · ${e.departmentName}` : ""}
              </span>
            </span>
            <span className="hidden sm:flex flex-col items-end gap-0.5 shrink-0">
              {e.startDate ? (
                <span className="text-[10.5px]" style={{ color: "var(--soul-text-muted)" }}>
                  {t("hr.profile.since")} {formatDate(e.startDate, locale)}
                </span>
              ) : null}
              <span className="text-[10.5px]" style={{ color: "var(--soul-text-muted)" }}>
                {enumLabel("employmentType", e.contractType, locale)}
              </span>
            </span>
            <span style={{ color: "var(--soul-text-muted)" }}>
              <ArrowIcon />
            </span>
          </button>
        ))}
        {filtered.length === 0 ? <EmptyState title={t("noResults")} /> : null}
      </div>

      {/* The employee profile is a centred modal with its own tabs, per the
          HR Ops design — not a side drawer. */}
      {employee ? (
        <EmployeeProfileModal
          employee={employee}
          canManage={canManage}
          pending={pending}
          run={run}
          onClose={() => {
            setSelected(null);
            setLink(null);
          }}
          link={link}
          onSendLink={async () => {
            const res = await sendProfileLink(employee.id);
            if (res.ok && res.data) setLink(res.data);
          }}
        />
      ) : null}

      {/* Add employee — Department → Team → vacant Position cascade (Rule-02). */}
      <Modal
        open={addOpen}
        title={t("hr.addEmployee")}
        onClose={() => setAddOpen(false)}
        footer={
          <>
            <Button onClick={() => setAddOpen(false)}>{t("cancel")}</Button>
            <Button variant="primary" type="submit" form="emp-form" disabled={pending}>
              {t("create")}
            </Button>
          </>
        }
      >
        <ValidatedForm
          id="emp-form"
          className="flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            const f = readForm(e.currentTarget);
            run(() =>
              addEmployee({
                name: String(f.get("name") ?? ""),
                nameEn: String(f.get("nameEn") ?? ""),
                email: String(f.get("email") ?? ""),
                phone: String(f.get("phone") ?? ""),
                positionId: String(f.get("positionId") ?? ""),
                startDate: String(f.get("startDate") ?? ""),
                contractType: String(f.get("contractType") ?? "FULL_TIME"),
                contractMonths: Number(f.get("contractMonths") ?? 12),
                salary: Number(f.get("salary") ?? 0),
                personnelNo: String(f.get("personnelNo") ?? ""),
              }),
              () => setAddOpen(false),
            );
          }}
        >
          <Field label="نام | Name">
            <Input name="name" required />
          </Field>
          <Field label="Name (Latin)">
            <Input name="nameEn" dir="ltr" />
          </Field>
          <Field label="Email">
            <Input name="email" type="email" dir="ltr" required />
          </Field>
          <Field label={t("hr.phone")}>
            <Input name="phone" dir="ltr" required />
          </Field>

          <Field label={t("hr.selectDepartment")}>
            <SoulSelect
              name="departmentId" required value={deptId}
              onChange={(v) => {
                setDeptId(v);
                setTeamId("");
              }}
              placeholder="—"
              ariaLabel={t("hr.selectDepartment")}
              options={board.vacancies.map((d) => ({ value: d.id, label: pick(d.name, d.nameEn) }))}
            />
          </Field>
          <Field label={t("hr.selectTeam")}>
            <SoulSelect
              value={teamId}
              onChange={setTeamId}
              disabled={!dept}
              placeholder="—"
              ariaLabel={t("hr.selectTeam")}
              options={(dept?.teams ?? []).map((tm) => ({ value: tm.id, label: pick(tm.name, tm.nameEn) }))}
            />
          </Field>
          <Field label={t("hr.selectPosition")}>
            <FormSelect
              key={teamId || deptId}
              name="positionId"
              required
              disabled={!dept}
              placeholder="—"
              options={(team ? team.positions : (dept?.headPositions ?? [])).map((p) => ({
                value: p.id,
                label: pick(p.title, p.titleEn),
              }))}
            />
          </Field>

          <div className="grid grid-cols-2 gap-2">
            <Field label={t("ta.startDate")}>
              <Input name="startDate" type="date" required />
            </Field>
            <Field label={t("ta.contractMonths")}>
              <Input name="contractMonths" required type="number" defaultValue={12} />
            </Field>
            <Field label={t("ta.contractType")}>
              <FormEnumSelect
                name="contractType"
                defaultValue="FULL_TIME"
                enumName="employmentType"
                only={["FULL_TIME", "PART_TIME", "CONTRACT"]}
              />
            </Field>
            <Field label={t("ta.salary")}>
              <Input name="salary" type="number" required />
            </Field>
          </div>
          <Field label="کد پرسنلی | Personnel no.">
            <Input name="personnelNo" dir="ltr" />
          </Field>
        </ValidatedForm>
      </Modal>

      <CreateNotificationDialog
        open={notifyOpen}
        onClose={() => setNotifyOpen(false)}
        departments={board.departments}
        pending={pending}
        run={run}
      />
    </div>
  );
}

/* ═══════ Create notification — Employee Management Rules 12–18 ═══════ */

/**
 * Three steps, in the order the epic gives them: choose who hears it, write it,
 * then read it back before it goes out. Entire Organization starts selected
 * (Rule-14), and Selected Departments cannot continue while empty (Rule-13).
 */
function CreateNotificationDialog({
  open,
  onClose,
  departments,
  pending,
  run,
}: {
  open: boolean;
  onClose: () => void;
  departments: { id: string; name: string; nameEn: string }[];
  pending: boolean;
  run: RunFn;
}) {
  const { t, pick, num, locale } = useLocale();
  const [step, setStep] = useState(1);
  const [audience, setAudience] = useState<"ALL" | "DEPARTMENT">("ALL");
  const [deptIds, setDeptIds] = useState<string[]>([]);
  const [title, setTitle] = useState("");
  const [titleEn, setTitleEn] = useState("");
  const [body, setBody] = useState("");
  const [bodyEn, setBodyEn] = useState("");
  const [file, setFile] = useState<File>();
  const fileName = file?.name ?? "";
  const [sent, setSent] = useState(false);

  function close() {
    onClose();
    setStep(1);
    setAudience("ALL");
    setDeptIds([]);
    setTitle("");
    setTitleEn("");
    setBody("");
    setBodyEn("");
    setFile(undefined);
    setSent(false);
    setAttempted(false);
  }

  const audienceReady = audience === "ALL" || deptIds.length > 0;
  const [attempted, setAttempted] = useState(false);

  const steps = [t("hr.notify.audience"), t("hr.notify.content"), t("hr.notify.confirmStep")];
  const chosenDepts = deptIds
    .map((id) => departments.find((d) => d.id === id))
    .filter((d) => Boolean(d))
    .map((d) => pick(d!.name, d!.nameEn));

  if (sent) {
    return (
      <Modal
        open={open}
        title={t("hr.notify")}
        onClose={close}
        width={360}
        footer={
          <Button variant="primary" onClick={close}>
            {t("close")}
          </Button>
        }
      >
        <div className="flex flex-col items-center gap-2 text-center py-3">
          <span
            className="w-11 h-11 rounded-full flex items-center justify-center"
            style={{ background: "rgba(16,185,129,0.12)", color: "var(--soul-filled)" }}
          >
            <CheckIcon />
          </span>
          <p className="text-[13.5px] font-semibold">{t("hr.notify.sent")}</p>
          <p className="text-[12px] leading-6" style={{ color: "var(--soul-text-muted)" }}>
            {t("hr.notify.sentHint")}
          </p>
        </div>
      </Modal>
    );
  }

  return (
    <Modal
      open={open}
      title={`${t("hr.notify")} — ${steps[step - 1]}`}
      onClose={close}
      width={560}
      footer={
        <>
          {step > 1 ? <Button onClick={() => setStep((v) => v - 1)}>{t("back")}</Button> : <Button onClick={close}>{t("cancel")}</Button>}
          {step < 3 ? (
            <Button variant="primary" type={step === 2 ? "submit" : "button"} form={step === 2 ? "notify-content" : undefined} onClick={step === 1 ? () => { if (audienceReady) setStep(2); else setAttempted(true); } : undefined}>
              {t("next")}
            </Button>
          ) : (
            <Button
              variant="primary"
              disabled={pending}
              onClick={() =>
                run(async () => {
                  const res = await createEmployeeNotification({
                    audience,
                    departmentIds: audience === "DEPARTMENT" ? deptIds : [],
                    title: title.trim(),
                    titleEn: titleEn.trim(),
                    body: body.trim(),
                    bodyEn: bodyEn.trim(),
                    file, fileName: fileName.trim() || undefined,
                  });
                  if (res.ok) setSent(true);
                  return res;
                })
              }
            >
              {t("hr.notify.send")}
            </Button>
          )}
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <StepBar step={step} labels={steps} num={num} />

        {step === 1 ? (
          <div className="flex flex-col gap-2.5">
            <p className="text-[12.5px] font-medium">{t("hr.notify.who")}</p>
            {(["ALL", "DEPARTMENT"] as const).map((opt) => {
              const active = audience === opt;
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setAudience(opt)}
                  className="flex items-start gap-2.5 p-3 rounded-xl text-start"
                  style={{
                    background: active ? "color-mix(in srgb, var(--soul-primary) 10%, var(--soul-surface))" : "var(--soul-surface)",
                    border: `1.5px solid ${active ? "var(--soul-primary)" : "var(--soul-border)"}`,
                  }}
                >
                  <span
                    className="w-4 h-4 rounded-full shrink-0 mt-0.5 flex items-center justify-center"
                    style={{
                      border: `2px solid ${active ? "var(--soul-primary)" : "var(--soul-border-strong)"}`,
                      background: active ? "var(--soul-primary)" : "transparent",
                    }}
                  >
                    {active ? <span className="w-1.5 h-1.5 rounded-full" style={{ background: "#fff" }} /> : null}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                      <span className="text-[12.5px] font-semibold">{opt === "ALL" ? t("hr.notify.all") : t("hr.notify.depts")}</span>
                      {opt === "ALL" ? <Badge tone="APPROVED">{t("hr.notify.default")}</Badge> : null}
                    </span>
                    <span className="block text-[11.5px] mt-0.5" style={{ color: "var(--soul-text-muted)" }}>
                      {opt === "ALL" ? t("hr.notify.allHint") : t("hr.notify.deptsHint")}
                    </span>
                  </span>
                </button>
              );
            })}

            {audience === "DEPARTMENT" ? (
              <div aria-invalid={attempted && !audienceReady || undefined} className="flex flex-col gap-2 pt-1">
                <p className="text-[11px]" style={{ color: "var(--soul-text-muted)" }}>
                  {t("hr.notify.selectDepts")}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {departments.map((d) => {
                    const on = deptIds.includes(d.id);
                    return (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => setDeptIds((prev) => (on ? prev.filter((x) => x !== d.id) : [...prev, d.id]))}
                        className="px-2.5 py-1.5 rounded-lg text-[11.5px] font-medium"
                        style={{
                          background: on ? "var(--soul-primary)" : "var(--soul-surface)",
                          color: on ? "#fff" : "var(--soul-text)",
                          border: `1px solid ${on ? "var(--soul-primary)" : "var(--soul-border)"}`,
                        }}
                      >
                        {on ? "✓ " : ""}
                        {pick(d.name, d.nameEn)}
                      </button>
                    );
                  })}
                </div>
                {deptIds.length === 0 ? (
                  <p className="text-[11px]" style={{ color: "#f87171" }}>
                    {t("hr.notify.needDept")}
                  </p>
                ) : null}
              </div>
            ) : null}
          </div>
        ) : null}

        {step === 2 ? (
          <ValidatedForm id="notify-content" className="flex flex-col gap-3" onSubmit={e => { e.preventDefault(); setStep(3); }}>
            <Field label={`${t("hr.notify.titleField")}`}>
              <Input name="title" required value={title} onChange={(e) => setTitle(e.target.value)} placeholder={t("hr.notify.titlePlaceholder")} />
            </Field>
            <Field label={`${t("hr.notify.titleField")} (English)`}>
              <Input value={titleEn} onChange={(e) => setTitleEn(e.target.value)} dir="ltr" />
            </Field>
            <Field label={`${t("details")}`}>
              <Textarea name="body" required rows={4} value={body} onChange={(e) => setBody(e.target.value)} placeholder={t("hr.notify.detailsPlaceholder")} />
            </Field>
            <Field label={`${t("details")} (English)`}>
              <Textarea rows={3} value={bodyEn} onChange={(e) => setBodyEn(e.target.value)} dir="ltr" />
            </Field>
            <Field label={`${t("hr.notify.attach")} (${t("optional")})`} hint="PDF / Word / JPG / PNG · 10 MB">
              <Input type="file" name="attachment" accept=".pdf,.doc,.docx,.txt,.png,.jpg,.jpeg" onChange={e => setFile(e.target.files?.[0])} />
              {fileName && <span className="text-xs break-all">{fileName} <button type="button" onClick={() => setFile(undefined)}>×</button></span>}
            </Field>
          </ValidatedForm>
        ) : null}

        {step === 3 ? (
          <div className="flex flex-col gap-2">
            <p className="text-[12.5px] font-medium">{t("hr.notify.review")}</p>
            <ReviewRow
              label={t("hr.notify.audience")}
              value={audience === "ALL" ? t("hr.notify.all") : chosenDepts.join(locale === "fa" ? "، " : ", ")}
            />
            <ReviewRow label={t("hr.notify.titleField")} value={title} />
            <ReviewRow label={t("details")} value={body} />
            {fileName ? <ReviewRow label={t("hr.notify.attach")} value={fileName} /> : null}
          </div>
        ) : null}
      </div>
    </Modal>
  );
}

function StepBar({ step, labels, num }: { step: number; labels: string[]; num: (v: number | string) => string }) {
  return (
    <div className="flex items-center gap-0">
      {labels.map((label, i) => {
        const n = i + 1;
        const done = n < step;
        const current = n === step;
        const last = i === labels.length - 1;
        return (
          <div key={label} className={last ? "flex items-center" : "flex items-center flex-1"}>
            <div className="flex items-center gap-1.5">
              <span
                className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0"
                style={{
                  background: done ? "var(--soul-filled)" : current ? "var(--soul-primary)" : "var(--soul-surface)",
                  color: done || current ? "#fff" : "var(--soul-text-muted)",
                  border: done || current ? "none" : "1px solid var(--soul-border)",
                }}
              >
                {done ? "✓" : num(n)}
              </span>
              <span
                className="text-[10.5px] font-medium hidden sm:block"
                style={{ color: current ? "var(--soul-text)" : "var(--soul-text-muted)" }}
              >
                {label}
              </span>
            </div>
            {last ? null : <span className="flex-1 h-px mx-2.5" style={{ background: done ? "var(--soul-filled)" : "var(--soul-border)" }} />}
          </div>
        );
      })}
    </div>
  );
}

function ReviewRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl px-3 py-2.5" style={{ background: "var(--soul-surface)", border: "1px solid var(--soul-border)" }}>
      <p className="text-[10px] font-semibold uppercase tracking-wider mb-1" style={{ color: "var(--soul-text-muted)" }}>
        {label}
      </p>
      <p className="text-[12.5px] whitespace-pre-wrap">{value}</p>
    </div>
  );
}

type ProfileTab = "reports" | "info" | "contract" | "payroll" | "documents" | "access";

/**
 * The employee profile exactly as the design draws it: a centred modal, an
 * identity header with the two actions, and five tabs inside it.
 *
 * Personal info is read-only throughout — identity and bank data belong to the
 * employee's own self-service workspace and HR only reads them. Editing here
 * covers the employment side, which HR does own.
 */
function EmployeeProfileModal({
  employee,
  canManage,
  pending,
  run,
  onClose,
  link,
  onSendLink,
}: {
  employee: HrBoard["employees"][number];
  canManage: boolean;
  pending: boolean;
  run: RunFn;
  onClose: () => void;
  link: string | null;
  onSendLink: () => void;
}) {
  const { t, pick, num, money, locale } = useLocale();
  const params = useSearchParams();
  const [tab, setTab] = useState<ProfileTab>(params.has("report") ? "reports" : params.has("document") ? "documents" : "info");
  const [editing, setEditing] = useState(false);
  const [offboarding, setOffboarding] = useState(false);
  const [notes, setNotes] = useState("");

  const tabs: { id: ProfileTab; label: string }[] = [
    { id: "info", label: t("hr.profile.tab.info") },
    { id: "contract", label: t("hr.profile.tab.contract") },
    { id: "payroll", label: t("hr.profile.tab.payroll") },
    { id: "documents", label: t("hr.profile.tab.documents") },
    { id: "reports", label: t("ess.tab.reports") },
    { id: "access", label: t("hr.profile.tab.access") },
  ];

  const deductions = Math.round(employee.salary * 0.09);
  const net = employee.salary - deductions;

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0" style={{ background: "rgba(0,0,0,0.6)", backdropFilter: "blur(4px)" }} />
      <div
        role="dialog"
        aria-modal="true"
        className="relative z-10 w-full max-w-3xl flex flex-col rounded-2xl overflow-hidden animate-fade-in"
        style={{ background: "var(--soul-elevated)", border: "1px solid var(--soul-border)", maxHeight: "90vh" }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="profile-header flex flex-wrap items-center gap-3.5 px-5 py-4 shrink-0" style={{ borderBottom: "1px solid var(--soul-border)" }}>
          <Avatar name={pick(employee.name, employee.nameEn)} size={48} />
          <div className="flex-1 min-w-0">
            <h2 className="text-[16px] font-bold truncate">{pick(employee.name, employee.nameEn)}</h2>
            {employee.status==="ACTIVE"&&<Link className="underline text-xs" href={"/skills?person="+employee.id}>{pick("مهارت‌ها و مسیر شغلی","Skills and career")}</Link>}
            <p className="text-[12.5px] truncate" style={{ color: "var(--soul-text-muted)" }}>
              {pick(employee.positionTitle, employee.positionTitleEn) ?? "\u2014"}
              {employee.departmentName ? ` \u00b7 ${pick(employee.departmentName, employee.departmentNameEn)}` : ""}
            </p>
            <div className="flex items-center gap-2 mt-1">
              <Badge tone={employee.status === "ACTIVE" ? "APPROVED" : employee.status === "PENDING" ? "PENDING" : "DRAFT"}>
                {enumLabel("employeeStatus", employee.status, locale)}
              </Badge>
              {employee.startDate ? (
                <span className="text-[11px]" style={{ color: "var(--soul-text-muted)" }}>
                  {t("hr.profile.since")} {formatDate(employee.startDate, locale)}
                </span>
              ) : null}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {canManage && !editing ? (
              <>
                {employee.status === "ACTIVE" ? (
                  <Button size="sm" variant="danger" onClick={() => setOffboarding(true)}>
                    {t("hr.terminate")}
                  </Button>
                ) : null}
                <Button size="sm" onClick={() => setEditing(true)}>
                  {t("hr.profile.editProfile")}
                </Button>
              </>
            ) : null}
            {editing ? (
              <>
                <Button size="sm" variant="primary" type="submit" form="emp-edit" disabled={pending}>
                  {t("save")}
                </Button>
                <Button size="sm" onClick={() => setEditing(false)}>
                  {t("cancel")}
                </Button>
              </>
            ) : null}
            <button
              type="button"
              onClick={onClose}
              aria-label={t("close")}
              className="w-7 h-7 rounded-lg flex items-center justify-center text-[16px]"
              style={{ color: "var(--soul-text-muted)" }}
            >
              ×
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex px-5 shrink-0 overflow-x-auto" style={{ borderBottom: "1px solid var(--soul-border)" }}>
          {tabs.map((x) => (
            <button
              key={x.id}
              type="button"
              role="tab"
              aria-selected={tab === x.id}
              onClick={() => setTab(x.id)}
              className="px-3 py-3 text-[11px] font-semibold uppercase tracking-wide whitespace-nowrap"
              style={{
                color: tab === x.id ? "var(--soul-primary-hover)" : "var(--soul-text-muted)",
                borderBottom: `2px solid ${tab === x.id ? "var(--soul-primary)" : "transparent"}`,
                marginBottom: -1,
              }}
            >
              {x.label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 soul-scroll p-5">
          {tab === "info" ? (
            <div className="grid gap-4 sm:grid-cols-2">
              <ReadField label={t("hr.profile.fullName")} value={pick(employee.name, employee.nameEn)} />
              <ReadField label={t("hr.nationalId")} value={employee.nationalId} ltr />
              <ReadField label="Email" value={employee.email} ltr />
              <ReadField label={t("hr.phone")} value={employee.phone} ltr />
              <ReadField label={t("hr.profile.positionTitle")} value={pick(employee.positionTitle, employee.positionTitleEn)} />
              <ReadField label={t("hr.profile.department")} value={pick(employee.departmentName, employee.departmentNameEn)} />
              <ReadField label={t("hr.profile.team")} value={pick(employee.teamName, employee.teamNameEn)} />
              <ReadField
                label={t("hr.profile.startDate")}
                value={employee.startDate ? formatDate(employee.startDate, locale) : null}
              />
              <div className="sm:col-span-2">
                <p className="text-[10.5px] leading-6" style={{ color: "var(--soul-text-muted)" }}>
                  {locale === "fa"
                    ? "\u0627\u06cc\u0646 \u0641\u06cc\u0644\u062f\u0647\u0627 \u062a\u0648\u0633\u0637 \u062e\u0648\u062f \u06a9\u0627\u0631\u0645\u0646\u062f \u062f\u0631 \u0641\u0636\u0627\u06cc \u0633\u0644\u0641\u200c\u0633\u0631\u0648\u06cc\u0633 \u062a\u06a9\u0645\u06cc\u0644 \u0645\u06cc\u200c\u0634\u0648\u0646\u062f."
                    : "The employee fills these in from their self-service workspace."}
                </p>
                {canManage ? (
                  <div className="flex items-center gap-2 flex-wrap mt-2.5">
                    <Button size="sm" disabled={pending} onClick={onSendLink}>
                      {t("hr.sendProfileLink")}
                    </Button>
                    {link ? (
                      <span className="text-[11px] px-2 py-1 rounded break-all" dir="ltr" style={{ background: "rgba(16,185,129,0.1)", color: "var(--soul-filled)" }}>
                        {link}
                      </span>
                    ) : null}
                  </div>
                ) : null}
              </div>
            </div>
          ) : null}

          {tab === "contract" ? (
            editing ? (
              <ValidatedForm
                id="emp-edit"
                className="grid gap-3 sm:grid-cols-2"
                onSubmit={(ev) => {
                  ev.preventDefault();
                  const f = readForm(ev.currentTarget);
                  run(() =>
                    updateEmployee(employee.id, {
                      phone: String(f.get("phone") ?? ""),
                      salary: Number(f.get("salary") ?? 0),
                      benefits: String(f.get("benefits") ?? ""),
                      contractDuration: String(f.get("contractDuration") ?? ""),
                      personnelNo: String(f.get("personnelNo") ?? ""),
                    }),
                    () => setEditing(false),
                  );
                }}
              >
                <Field label={t("ta.contractType")}>
                  <Input value={enumLabel("employmentType", employee.contractType, locale)} readOnly />
                </Field>
                <Field label={t("hr.phone")}><Input name="phone" dir="ltr" defaultValue={employee.phone ?? ""} /></Field>
                <Field label={t("hr.profile.duration")}>
                  <Input name="contractDuration" defaultValue={employee.contractDuration ?? ""} />
                </Field>
                <Field label={t("hr.profile.monthlySalary")}>
                  <Input name="salary" required type="number" defaultValue={employee.salary} />
                </Field>
                <Field label={t("hr.profile.personnelNo")}>
                  <Input name="personnelNo" defaultValue={employee.personnelNo ?? ""} dir="ltr" />
                </Field>
                <Field label={t("hr.profile.benefits")} className="sm:col-span-2">
                  <Textarea name="benefits" rows={2} defaultValue={employee.benefits ?? ""} />
                </Field>
              </ValidatedForm>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                <ReadField label={t("hr.profile.contractType")} value={enumLabel("employmentType", employee.contractType, locale)} editable />
                <ReadField label={t("hr.profile.duration")} value={employee.contractDuration} editable />
                <ReadField label={t("hr.profile.monthlySalary")} value={money(employee.salary)} editable />
                <ReadField label={t("hr.profile.personnelNo")} value={employee.personnelNo} ltr editable />
                <ReadField
                  label={t("hr.profile.probationSalary")}
                  value={employee.probationSalary ? money(employee.probationSalary) : null}
                />
                <ReadField
                  label={t("hr.profile.probationPeriod")}
                  value={employee.probationMonths ? `${num(employee.probationMonths)}` : null}
                />
                <div className="sm:col-span-2">
                  <ReadField label={t("hr.profile.benefits")} value={employee.benefits} editable />
                </div>
              </div>
            )
          ) : null}

          {tab === "payroll" ? (
            <div className="flex flex-col gap-4">
              <div className="grid gap-3 sm:grid-cols-3">
                <StatCard value={money(employee.salary)} label={t("hr.profile.baseSalary")} />
                <StatCard value={money(deductions)} label={t("hr.profile.deductions")} color="#f87171" />
                <StatCard value={money(net)} label={t("hr.profile.netMonthly")} color="var(--soul-primary-hover)" />
              </div>

              {employee.payments.length > 0 ? (
                <section className="soul-card p-4">
                  <SectionTitle>{t("hr.profile.recentPayments")}</SectionTitle>
                  <div className="flex flex-col gap-1.5">
                    {employee.payments.slice(0, 6).map((pay, i) => (
                      <div key={`${pay.period}-${i}`} className="flex items-center gap-2 px-3 py-2 rounded-lg" style={{ background: "var(--soul-surface)" }}>
                        <span className="text-[12px] flex-1">{pay.period}</span>
                        <span className="text-[12px] tabular">{money(pay.finalAmount)}</span>
                        <Badge tone={pay.status === "PAID" ? "APPROVED" : "PENDING"}>
                          {enumLabel("paymentStatus", pay.status, locale)}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </section>
              ) : (
                <EmptyState title={t("hr.profile.noPayments")} />
              )}

              <section className="soul-card p-4">
                <SectionTitle>{t("hr.profile.note")}</SectionTitle>
                <p className="text-[12px] leading-7" style={{ color: "var(--soul-text-secondary)" }}>
                  {t("hr.profile.payrollNote")}
                </p>
              </section>
            </div>
          ) : null}

          {tab === "reports" && (employee.workReports.length ? employee.workReports.map(w => (
            <article id={`report-${w.id}`} key={w.id} className="soul-card p-3 mb-2 text-sm">
              <strong>{w.title}</strong>
              <p className="text-xs text-fg-2">{w.periodLabel} · {formatDate(w.createdAt, locale)}</p>
              <p className="whitespace-pre-wrap mt-2">{w.content}</p>
              <DownloadFile kind="report" id={w.id} name={w.fileName} />
            </article>
          )) : <EmptyState title={t("empty")} />)}
          {tab === "documents" ? (
            <div className="flex flex-col gap-2.5">
              {canManage && <ValidatedForm className="soul-card p-3 grid gap-2" onSubmit={e => {
                e.preventDefault();
                const form = e.currentTarget;
                const f = readForm(form);
                const attachment = f.get("file") as File;
                run(() => addEmployeeDocument(employee.id, String(f.get("title")), attachment.name, attachment), () => form.reset());
              }}>
                <Field label={t("set.docTitle")}><Input name="title" required /></Field>
                <Field label="PDF / Word / JPG / PNG · 10 MB"><Input required type="file" name="file" accept=".pdf,.doc,.docx,.txt,.png,.jpg,.jpeg" /></Field>
                <Button type="submit" disabled={pending}>{t("save")}</Button>
              </ValidatedForm>}
              {employee.documents.length === 0 ? (
                <EmptyState title={t("hr.profile.noDocuments")} />
              ) : (
                employee.documents.map((d) => (
                  <div id={`file-${d.id}`} key={d.id} className="flex items-center gap-3 px-3 py-2.5 rounded-xl" style={{ background: "var(--soul-surface)", border: "1px solid var(--soul-border)" }}>
                    <span
                      className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 text-[13px]"
                      style={{ background: "color-mix(in srgb, var(--soul-primary) 15%, transparent)", color: "var(--soul-primary-hover)" }}
                    >
                      📄
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[12.5px] font-medium truncate-1">{d.title}</span>
                      <span className="block text-[11px]" style={{ color: "var(--soul-text-muted)" }}>
                        <DownloadFile kind="employee" id={d.id} name={d.fileName} />
                        {formatDate(d.createdAt, locale)}
                      </span>
                    </span>
                    <Badge tone="APPROVED">{t("hr.profile.signed")}</Badge>
                  </div>
                ))
              )}
            </div>
          ) : null}

          {tab === "access" ? (
            <div className="flex flex-col gap-2.5">
              <p className="text-[11px]" style={{ color: "var(--soul-text-muted)" }}>
                {t("hr.profile.accessNote")}
              </p>
              {employee.systems.length === 0 && employee.equipment.length === 0 ? (
                <EmptyState title={t("hr.profile.noAccess")} />
              ) : (
                <>
                  {employee.systems.map((name) => (
                    <AccessRow key={`s-${name}`} icon="🖥" name={name} kind={t("hr.profile.system")} state={t("hr.profile.assigned")} />
                  ))}
                  {employee.equipment.map((name) => (
                    <AccessRow key={`e-${name}`} icon="📦" name={name} kind={t("hr.profile.equipment")} state={t("hr.profile.assigned")} />
                  ))}
                </>
              )}
            </div>
          ) : null}
        </div>
      </div>

      {/* Offboarding confirmation, nested exactly as the design has it. */}
      <Modal
        open={offboarding}
        title={`${t("hr.terminate")} \u2014 ${pick(employee.name, employee.nameEn)}`}
        onClose={() => setOffboarding(false)}
        width={440}
        footer={
          <>
            <Button onClick={() => setOffboarding(false)}>{t("cancel")}</Button>
            <Button
              variant="danger"
              disabled={pending}
              onClick={() => {
                run(() => startOffboarding(employee.id, "HR_DIRECT", notes), () => { setOffboarding(false); onClose(); });
              }}
            >
              {t("confirm")}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-3">
          <p className="text-[12.5px] leading-7" style={{ color: "var(--soul-text-secondary)" }}>
            {locale === "fa"
              ? `\u0641\u0631\u0622\u06cc\u0646\u062f \u062e\u0631\u0648\u062c \u0628\u0631\u0627\u06cc ${employee.name} \u0622\u063a\u0627\u0632 \u0645\u06cc\u200c\u0634\u0648\u062f \u0648 \u0686\u06a9\u200c\u0644\u06cc\u0633\u062a \u062e\u0631\u0648\u062c \u0628\u0631 \u0627\u0633\u0627\u0633 \u0631\u06a9\u0648\u0631\u062f \u0622\u0646\u0628\u0648\u0631\u062f\u06cc\u0646\u06af \u0627\u0648 \u0633\u0627\u062e\u062a\u0647 \u0645\u06cc\u200c\u0634\u0648\u062f.`
              : `This starts the exit process for ${employee.nameEn}. The exit checklist is generated from their onboarding record.`}
          </p>
          <Field label={t("details")}>
            <Textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} />
          </Field>
        </div>
      </Modal>
    </div>
  );
}

/** A labelled value with the badge that says who owns it. */
function ReadField({ label, value, ltr, editable }: { label: string; value: string | null | undefined; ltr?: boolean; editable?: boolean }) {
  const { t } = useLocale();
  return (
    <div>
      <div className="flex items-center gap-1.5 mb-1.5">
        <span className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: "var(--soul-text-muted)" }}>
          {label}
        </span>
        <Badge tone="DRAFT">{editable ? t("hr.editableBadge") : t("hr.readOnlyBadge")}</Badge>
      </div>
      <div
        className="px-3.5 py-2.5 rounded-xl text-[13px] min-h-10 flex items-center"
        dir={ltr ? "ltr" : undefined}
        style={{ background: "var(--soul-surface)", border: "1px solid var(--soul-border)", color: "var(--soul-text)" }}
      >
        {value || "\u2014"}
      </div>
    </div>
  );
}

function StatCard({ value, label, color }: { value: string; label: string; color?: string }) {
  return (
    <div className="soul-card p-4 text-center">
      <p className="text-[17px] font-bold tabular" style={{ color: color ?? "var(--soul-text)" }}>
        {value}
      </p>
      <p className="text-[11px] mt-0.5" style={{ color: "var(--soul-text-muted)" }}>
        {label}
      </p>
    </div>
  );
}

function AccessRow({ icon, name, kind, state }: { icon: string; name: string; kind: string; state: string }) {
  return (
    <div className="flex items-center justify-between px-3 py-2.5 rounded-xl" style={{ background: "var(--soul-surface)", border: "1px solid var(--soul-border)" }}>
      <div className="flex items-center gap-2.5 min-w-0">
        <span className="text-[15px]">{icon}</span>
        <div className="min-w-0">
          <p className="text-[12.5px] font-medium truncate">{name}</p>
          <p className="text-[11px]" style={{ color: "var(--soul-text-muted)" }}>
            {kind}
          </p>
        </div>
      </div>
      <Badge tone="APPROVED">{state}</Badge>
    </div>
  );
}


