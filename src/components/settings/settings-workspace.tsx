"use client";
import { DownloadFile } from "@/components/ui/download";
import { ValidatedForm, readForm } from "@/components/ui/validated-form";
import { useSearchParams } from "next/navigation";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { SettingsBoard } from "@/server/queries/settings";
import { useLocale } from "@/i18n/client";
import { Badge, Button, EmptyState, Field, Input, Modal, SectionTitle, Tabs, Textarea, WorkspaceHeader } from "@/components/ui/kit";
import { EnumSelect, FormEnumSelect, FormSelect } from "@/components/ui/soul-select";
import { enumLabel } from "@/i18n/enums";
import { CheckIcon, PlusIcon } from "@/components/shell/icons";
import { formatDate } from "@/lib/utils";
import type { TKey } from "@/i18n/locale";
import { saveApprovalConfig } from "@/server/actions/talent";
import { setLocale, setTheme } from "@/server/actions/prefs";
import {
  confirmConnection, deleteAnnouncement, deleteDocument, disconnectConnector,
  requestConnection, saveAnnouncement, saveConnector, saveDocument, saveMessageTemplate, saveStatus,
} from "@/server/actions/settings";

const ERRORS: Record<string, { fa: string; en: string }> = {
  BAD_ATTACHMENT: { fa: "نوع یا محتوای فایل معتبر نیست. سقف حجم ۱۰ مگابایت است.", en: "Invalid attachment or size above 10 MB." },
  SAVE_FAILED: { fa: "ذخیره انجام نشد. دوباره تلاش کنید.", en: "Could not save. Please retry." },
  INVALID_INPUT: { fa: "مقادیر فرم را بررسی کنید.", en: "Check the form values." },
  NO_DEPARTMENT: { fa: "داکیومنت باید حداقل به یک دپارتمان تخصیص یابد.", en: "A document must be assigned to at least one department." },
  KEY_TAKEN: { fa: "این شناسه قبلاً استفاده شده است.", en: "That key is already in use." },
  MISSING_FIELDS: { fa: "فیلدهای الزامی را کامل کنید.", en: "Fill in the required fields." },
  CHAIN_EMPTY: { fa: "حداقل یک نقش تأییدکننده انتخاب کنید.", en: "Pick at least one approver role." },
  NOT_FOUND: { fa: "مورد یافت نشد.", en: "Not found." },
  FORBIDDEN: { fa: "دسترسی ندارید.", en: "You do not have access." },
};

type Tab = "general" | "documents" | "connectors" | "messages" | "statuses" | "approval";

export function SettingsWorkspace({ board, theme, canManage }: { board: SettingsBoard; theme: "dark" | "light"; canManage: boolean }) {
  const { t, num, locale } = useLocale();
  const params = useSearchParams();
  const [tabState, setTab] = useState<Tab>(params.get("tab") === "documents" ? "documents" : params.get("tab") === "messages" ? "messages" : params.get("tab") === "connectors" ? "connectors" : params.get("tab") === "approval" ? "approval" : params.get("tab") === "statuses" ? "statuses" : "general");
  const tab: Tab = tabState !== "general" && !canManage ? "general" : tabState;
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

  const connected = board.connectors.filter((c) => c.status === "CONNECTED").length;

  return (
    <div className="flex flex-col h-full min-h-0">
      <WorkspaceHeader
        title={t("set.title")}
        subtitle={`${num(board.documents.length)} ${t("set.tab.documents")} · ${num(connected)}/${num(board.connectors.length)} ${t("set.tab.connectors")}`}
      />

      <div className="px-5 shrink-0">
        <Tabs
          tabs={[
            { id: "general" as Tab, label: t("set.tab.general") },
            // The administrative tabs only exist for roles that may configure them.
            ...(canManage
              ? [
                  { id: "documents" as Tab, label: t("set.tab.documents") },
                  { id: "connectors" as Tab, label: t("set.tab.connectors") },
                  { id: "messages" as Tab, label: t("set.tab.messages") },
                  { id: "statuses" as Tab, label: t("set.tab.statuses") },
                  { id: "approval" as Tab, label: t("set.tab.approval") },
                ]
              : []),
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
        {tab === "general" ? <GeneralTab theme={theme} /> : null}
        {tab === "documents" ? <DocumentsTab board={board} run={run} pending={pending} /> : null}
        {tab === "connectors" ? <ConnectorsTab board={board} run={run} pending={pending} /> : null}
        {tab === "messages" ? <MessagesTab board={board} run={run} pending={pending} /> : null}
        {tab === "statuses" ? <StatusesTab board={board} run={run} pending={pending} /> : null}
        {tab === "approval" ? <ApprovalTab board={board} run={run} pending={pending} /> : null}
      </div>
    </div>
  );
}

/* ═══════════════ General — language & appearance ═══════════════ */

/**
 * The single place language is chosen. It was previously duplicated in the
 * workspace sidebar, which let the two languages drift apart in the UI.
 */
function GeneralTab({ theme }: { theme: "dark" | "light" }) {
  const { t, locale } = useLocale();
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  /**
   * Language and theme live in cookies the server reads while rendering, so the
   * action alone is not enough: in a production build the client router still
   * holds the tree it rendered under the old cookie. The refresh is what makes
   * the switch visible.
   */
  const apply = (fn: () => Promise<void>) =>
    startTransition(async () => {
      await fn();
      router.refresh();
    });

  return (
    <div className="flex flex-col gap-4 max-w-md">
      <section className="soul-card p-4">
        <SectionTitle>{t("set.language")}</SectionTitle>
        <p className="text-[11.5px] mb-3" style={{ color: "var(--soul-text-muted)" }}>
          {t("set.languageHint")}
        </p>
        <div className="flex flex-col gap-1.5">
          {([
            { value: "fa", label: "فارسی" },
            { value: "en", label: "English" },
          ] as const).map((option) => (
            <label
              key={option.value}
              className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg cursor-pointer transition-colors"
              style={{
                background: locale === option.value ? "var(--soul-primary-subtle)" : "var(--soul-surface)",
                border: `1px solid ${locale === option.value ? "var(--soul-primary)" : "var(--soul-border)"}`,
              }}
            >
              <input
                type="radio"
                name="locale"
                value={option.value}
                checked={locale === option.value}
                disabled={pending}
                onChange={() => apply(() => setLocale(option.value))}
              />
              <span className="text-[12.5px]" dir={option.value === "fa" ? "rtl" : "ltr"}>
                {option.label}
              </span>
            </label>
          ))}
        </div>
      </section>

      <section className="soul-card p-4">
        <SectionTitle>{t("set.theme")}</SectionTitle>
        <div className="flex flex-col gap-1.5">
          {([
            { value: "dark", label: t("set.themeDark") },
            { value: "light", label: t("set.themeLight") },
          ] as const).map((option) => (
            <label
              key={option.value}
              className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg cursor-pointer transition-colors"
              style={{
                background: theme === option.value ? "var(--soul-primary-subtle)" : "var(--soul-surface)",
                border: `1px solid ${theme === option.value ? "var(--soul-primary)" : "var(--soul-border)"}`,
              }}
            >
              <input
                type="radio"
                name="theme"
                value={option.value}
                checked={theme === option.value}
                disabled={pending}
                onChange={() => apply(() => setTheme(option.value))}
              />
              <span className="text-[12.5px]">{option.label}</span>
            </label>
          ))}
        </div>
      </section>
    </div>
  );
}

type RunFn = (fn: () => Promise<{ ok: boolean; error?: string }>, after?: () => void) => void;

/* ═══════════════ Documents ═══════════════ */

function DocumentsTab({ board, run, pending }: { board: SettingsBoard; run: RunFn; pending: boolean }) {
  const { t, pick, num, locale } = useLocale();
  const [docOpen, setDocOpen] = useState<string | "new" | null>(null);
  const [annOpen, setAnnOpen] = useState(false);
  const [kind, setKind] = useState<"FILE" | "TEXT">("TEXT");
  const current = board.documents.find((d) => d.id === docOpen);

  return (
    <div className="flex flex-col gap-5 max-w-4xl">
      <section>
        <SectionTitle
          action={
            <Button size="sm" variant="primary" onClick={() => { setDocOpen("new"); setKind("TEXT"); }}>
              <PlusIcon /> {t("set.newDocument")}
            </Button>
          }
        >
          {t("set.tab.documents")}
        </SectionTitle>
        <div className="grid gap-2.5 md:grid-cols-2">
          {board.documents.map((d) => (
            <div key={d.id} className="soul-card p-3.5 flex flex-col gap-2">
              <div className="flex items-start gap-2">
                <span className="flex flex-col min-w-0 flex-1">
                  <span className="text-[13px] font-semibold truncate-1">{pick(d.title, d.titleEn)}</span>
                  <span className="text-[10.5px]" style={{ color: "var(--soul-text-muted)" }}>
                    {enumLabel("docKind", d.kind, locale)}
                  </span>
                </span>
                <Button size="sm" onClick={() => { setDocOpen(d.id); setKind(d.kind as "FILE" | "TEXT"); }}>
                  {t("edit")}
                </Button>
                <Button size="sm" variant="danger" disabled={pending} onClick={() => run(() => deleteDocument(d.id))}>
                  {t("delete")}
                </Button>
              </div>
              {d.content ? (
                <p className="text-[11.5px] leading-6" style={{ color: "var(--soul-text-secondary)" }}>
                  {d.content.slice(0, 160)}
                  {d.content.length > 160 ? "…" : ""}
                </p>
              ) : null}
              <DownloadFile kind="document" id={d.id} name={d.fileName} />
              <div className="flex flex-wrap gap-1.5">
                {d.departmentIds.map((id) => {
                  const dept = board.departments.find((x) => x.id === id);
                  return dept ? (
                    <Badge key={id} tone="DRAFT">
                      {pick(dept.name, dept.nameEn)}
                    </Badge>
                  ) : null;
                })}
              </div>
            </div>
          ))}
          {board.documents.length === 0 ? <EmptyState title={t("empty")} /> : null}
        </div>
      </section>

      <section id="announcements">
        <SectionTitle
          action={
            <Button size="sm" variant="primary" onClick={() => setAnnOpen(true)}>
              <PlusIcon /> {t("set.newAnnouncement")}
            </Button>
          }
        >
          {t("ess.tab.announcements")}
        </SectionTitle>
        <div className="flex flex-col gap-2">
          {board.announcements.map((a) => (
            <div id={`announcement-${a.id}`} key={a.id} className="soul-card p-3.5">
              <div className="flex items-start gap-2">
                <span className="flex flex-col min-w-0 flex-1">
                  <span className="text-[13px] font-semibold">{pick(a.title, a.titleEn)}</span>
                  <span className="text-[10.5px]" style={{ color: "var(--soul-text-muted)" }}>
                    {formatDate(a.createdAt, locale)} ·{" "}
                    {a.scope === "ALL"
                      ? enumLabel("audience", "ALL", locale)
                      : a.departmentIds
                          .map((id) => {
                            const d = board.departments.find((x) => x.id === id);
                            return d ? pick(d.name, d.nameEn) : null;
                          })
                          .filter(Boolean)
                          .join("، ")}
                  </span>
                </span>
                <Badge tone="ACTIVE">
                  {num(a.reads)}/{num(board.employeeCount)} {t("ess.read")}
                </Badge>
                <Button size="sm" variant="danger" disabled={pending} onClick={() => run(() => deleteAnnouncement(a.id))}>
                  {t("delete")}
                </Button>
              </div>
              <DownloadFile kind="announcement" id={a.id} name={a.fileName} />
              <p className="text-[12px] leading-7 mt-1.5" style={{ color: "var(--soul-text-secondary)" }}>
                {a.body}
              </p>
            </div>
          ))}
          {board.announcements.length === 0 ? <EmptyState title={t("empty")} /> : null}
        </div>
      </section>

      <Modal
        open={docOpen !== null}
        title={current ? t("edit") : t("set.newDocument")}
        onClose={() => setDocOpen(null)}
        footer={
          <>
            <Button onClick={() => setDocOpen(null)}>{t("cancel")}</Button>
            <Button variant="primary" type="submit" form="doc-form" disabled={pending}>
              {t("save")}
            </Button>
          </>
        }
      >
        <ValidatedForm
          id="doc-form"
          className="flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            const f = readForm(e.currentTarget);
            const file = f.get("file");
            run(() =>
              saveDocument({
                id: current?.id,
                title: String(f.get("title") ?? ""),
                titleEn: String(f.get("titleEn") ?? ""),
                kind,
                content: String(f.get("content") ?? ""),
                file: file instanceof File && file.size ? file : undefined,
                fileName: file instanceof File && file.name ? file.name : (current?.fileName ?? ""),
                departmentIds: f.getAll("departmentIds").map(String),
              }),
              () => setDocOpen(null),
            );
          }}
        >
          <Field label={t("set.docTitle")}>
            <Input name="title" defaultValue={current?.title} required />
          </Field>
          <Field label={`${t("set.docTitle")} (EN)`}>
            <Input name="titleEn" defaultValue={current?.titleEn} dir="ltr" />
          </Field>
          <Field label={t("set.docKind")}>
            <EnumSelect enumName="docKind" value={kind} onChange={(v) => setKind(v as "FILE" | "TEXT")} />
          </Field>
          {kind === "TEXT" ? (
            <Field label={t("set.messageBody")}>
              <Textarea name="content" defaultValue={current?.content ?? ""} required />
            </Field>
          ) : (
            <Field label={t("set.kindFile")} hint="PDF / Word">
              <Input name="file" type="file" required={!current?.fileName} accept=".pdf,.doc,.docx,.txt" className="py-1.5 h-auto" />
            </Field>
          )}
          <Field label={t("set.assignTo")}>
            <div className="flex flex-col gap-1.5">
              {board.departments.map((d) => (
                <label key={d.id} className="flex items-center gap-2 text-[12px] cursor-pointer">
                  <input type="checkbox" name="departmentIds" value={d.id} defaultChecked={current?.departmentIds.includes(d.id)} />
                  {pick(d.name, d.nameEn)}
                </label>
              ))}
            </div>
          </Field>
        </ValidatedForm>
      </Modal>

      <Modal
        open={annOpen}
        title={t("set.newAnnouncement")}
        onClose={() => setAnnOpen(false)}
        footer={
          <>
            <Button onClick={() => setAnnOpen(false)}>{t("cancel")}</Button>
            <Button variant="primary" type="submit" form="ann-form" disabled={pending}>
              {t("save")}
            </Button>
          </>
        }
      >
        <ValidatedForm
          id="ann-form"
          className="flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            const f = readForm(e.currentTarget);
            run(() =>
              saveAnnouncement({
                file: f.get("attachment") as File, fileName: (f.get("attachment") as File)?.name,
                title: String(f.get("title") ?? ""),
                titleEn: String(f.get("titleEn") ?? ""),
                body: String(f.get("body") ?? ""),
                bodyEn: String(f.get("bodyEn") ?? ""),
                departmentId: String(f.get("departmentId") ?? ""),
              }),
              () => setAnnOpen(false),
            );
          }}
        >
          <Field label={t("set.docTitle")}>
            <Input name="title" required />
          </Field>
          <Field label={`${t("set.docTitle")} (EN)`}>
            <Input name="titleEn" dir="ltr" />
          </Field>
          <Field label={t("set.messageBody")}>
            <Textarea name="body" required />
          </Field>
          <Field label={`${t("set.messageBody")} (EN)`}>
            <Textarea name="bodyEn" dir="ltr" className="min-h-16" />
          </Field>
          <Field label={t("set.assignTo")} hint={t("set.broadcast")}>
            <FormSelect
              name="departmentId"
              defaultValue=""
              options={[
                { value: "", label: t("set.broadcast") },
                ...board.departments.map((d) => ({ value: d.id, label: pick(d.name, d.nameEn) })),
              ]}
            />
          </Field>
          <Field label={t("hr.notify.attach")}><Input type="file" name="attachment" accept=".pdf,.doc,.docx,.txt,.png,.jpg,.jpeg" /></Field>
        </ValidatedForm>
      </Modal>
    </div>
  );
}

/* ═══════════════ Connectors ═══════════════ */

function ConnectorsTab({ board, run, pending }: { board: SettingsBoard; run: RunFn; pending: boolean }) {
  const { t, locale } = useLocale();
  const [connectFor, setConnectFor] = useState<string | null>(null);
  const [qr, setQr] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);

  const connector = board.connectors.find((c) => c.id === connectFor);

  const group = (category: string, title: string) => {
    const items = board.connectors.filter((c) => c.category === category);
    return (
      <section key={category}>
        <SectionTitle>{title}</SectionTitle>
        <div className="flex flex-col gap-2">
          {items.map((c) => (
            <div id={`connector-${c.id}`} key={c.id} className="soul-card p-3.5 flex items-center gap-3 flex-wrap">
              <span
                className="status-dot"
                style={{ background: c.status === "CONNECTED" ? "var(--soul-filled)" : c.status === "PENDING" ? "var(--soul-hiring)" : "var(--soul-vacant)" }}
              />
              <span className="flex flex-col min-w-0 flex-1">
                <span className="text-[12.5px] font-medium">{locale === "fa" ? c.name : c.nameEn}</span>
                <span className="text-[10.5px]" style={{ color: "var(--soul-text-muted)" }}>
                  <code dir="ltr">{c.key}</code> · {enumLabel("connectorMethod", c.method, locale)}
                  {c.externalId ? ` · ${c.externalId}` : ""}
                </span>
              </span>
              <Badge tone={c.status === "CONNECTED" ? "APPROVED" : c.status === "PENDING" ? "PENDING" : "DRAFT"}>
                {enumLabel("connectorStatus", c.status, locale)}
              </Badge>
              {c.status === "CONNECTED" ? (
                <Button size="sm" variant="danger" disabled={pending} onClick={() => run(() => disconnectConnector(c.id))}>
                  {t("set.disconnect")}
                </Button>
              ) : c.status === "PENDING" ? (
                <Button size="sm" variant="primary" disabled={pending} onClick={() => run(() => confirmConnection(c.id))}>
                  <CheckIcon /> {t("confirm")}
                </Button>
              ) : (
                <Button size="sm" onClick={() => { setConnectFor(c.id); setQr(null); }}>
                  {t("set.connect")}
                </Button>
              )}
            </div>
          ))}
          {items.length === 0 ? <EmptyState title={t("empty")} /> : null}
        </div>
      </section>
    );
  };

  return (
    <div className="flex flex-col gap-5 max-w-3xl">
      <div className="flex justify-end">
        <Button variant="primary" onClick={() => setAddOpen(true)}>
          <PlusIcon /> {t("add")}
        </Button>
      </div>

      {group("JOB_BOARD", t("set.jobBoards"))}
      {group("ONBOARDING", t("set.onboardingConnectors"))}

      <Modal
        open={Boolean(connectFor)}
        title={t("set.connect")}
        onClose={() => { setConnectFor(null); setQr(null); }}
        footer={
          <>
            <Button onClick={() => { setConnectFor(null); setQr(null); }}>{t("close")}</Button>
            {connector?.method === "NUMBER_ID" ? (
              <Button variant="primary" type="submit" form="conn-form" disabled={pending}>
                {t("set.sendRequest")}
              </Button>
            ) : null}
          </>
        }
      >
        {connector?.method === "NUMBER_ID" ? (
          <ValidatedForm
            id="conn-form"
            onSubmit={(e) => {
              e.preventDefault();
              const f = readForm(e.currentTarget);
              run(() => requestConnection(connector.id, String(f.get("externalId") ?? "")), () => setConnectFor(null));
            }}
          >
            <Field label={t("set.enterId")}>
              <Input name="externalId" dir="ltr" required placeholder="SOUL-00000" />
            </Field>
            <p className="text-[11.5px] mt-2" style={{ color: "var(--soul-text-muted)" }}>
              {locale === "fa"
                ? "پس از ارسال، سرویس مقصد باید درخواست را تأیید کند."
                : "Once sent, the target service has to confirm the request."}
            </p>
          </ValidatedForm>
        ) : (
          <div className="flex flex-col items-center gap-3">
            <p className="text-[12.5px] text-center" style={{ color: "var(--soul-text-secondary)" }}>
              {t("set.scanQr")}
            </p>
            {qr ? (
              <QrPlaceholder token={qr} />
            ) : (
              <Button
                variant="primary"
                disabled={pending}
                onClick={async () => {
                  if (!connector) return;
                  const res = await requestConnection(connector.id);
                  if (res.ok && res.data) setQr(res.data);
                }}
              >
                {t("set.qrCode")}
              </Button>
            )}
          </div>
        )}
      </Modal>

      <Modal
        open={addOpen}
        title={t("add")}
        onClose={() => setAddOpen(false)}
        footer={
          <>
            <Button onClick={() => setAddOpen(false)}>{t("cancel")}</Button>
            <Button variant="primary" type="submit" form="newconn-form" disabled={pending}>
              {t("save")}
            </Button>
          </>
        }
      >
        <ValidatedForm
          id="newconn-form"
          className="flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            const f = readForm(e.currentTarget);
            run(() =>
              saveConnector({
                key: String(f.get("key") ?? ""),
                name: String(f.get("name") ?? ""),
                nameEn: String(f.get("nameEn") ?? ""),
                category: String(f.get("category")) === "ONBOARDING" ? "ONBOARDING" : "JOB_BOARD",
                method: String(f.get("method")) === "QR_CODE" ? "QR_CODE" : "NUMBER_ID",
              }),
              () => setAddOpen(false),
            );
          }}
        >
          <Field label="Key">
            <Input name="key" dir="ltr" required placeholder="linkedin" />
          </Field>
          <Field label="نام | Name">
            <Input name="name" required />
          </Field>
          <Field label="Name (EN)">
            <Input name="nameEn" dir="ltr" />
          </Field>
          <Field label={t("set.docKind")}>
            <FormEnumSelect name="category" defaultValue="JOB_BOARD" enumName="connectorCategory" />
          </Field>
          <Field label={t("set.method")}>
            <FormEnumSelect name="method" defaultValue="NUMBER_ID" enumName="connectorMethod" />
          </Field>
        </ValidatedForm>
      </Modal>
    </div>
  );
}

/** Deterministic block pattern from the token — a stand-in until a real QR is issued. */
function QrPlaceholder({ token }: { token: string }) {
  const cells = 12;
  const bits = Array.from({ length: cells * cells }, (_, i) => {
    const ch = token.charCodeAt(i % token.length);
    return (ch + i * 7) % 3 === 0;
  });
  return (
    <div className="flex flex-col items-center gap-2">
      <div
        className="grid p-2 rounded-lg"
        style={{ gridTemplateColumns: `repeat(${cells}, 10px)`, background: "#fff" }}
      >
        {bits.map((on, i) => (
          <span key={i} style={{ width: 10, height: 10, background: on ? "#111318" : "#fff" }} />
        ))}
      </div>
      <code className="text-[10.5px]" dir="ltr" style={{ color: "var(--soul-text-muted)" }}>
        {token}
      </code>
    </div>
  );
}

/* ═══════════════ Message templates ═══════════════ */

function MessagesTab({ board, run, pending }: { board: SettingsBoard; run: RunFn; pending: boolean }) {
  const { t, locale } = useLocale();
  const [editing, setEditing] = useState<string | null>(null);
  const current = board.messages.find((m) => m.id === editing);

  return (
    <div className="flex flex-col gap-2 max-w-3xl">
      {board.messages.map((m) => (
        <div key={m.id} className="soul-card p-3.5 flex flex-col gap-2">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[13px] font-semibold flex-1 truncate">{locale === "fa" ? m.title : m.titleEn}</span>
            <Badge tone="DRAFT">{enumLabel("messageChannel", m.channel, locale)}</Badge>
            <Badge tone={m.enabled ? "APPROVED" : "DRAFT"}>{m.enabled ? t("set.enabled") : t("no")}</Badge>
            <Button size="sm" onClick={() => setEditing(m.id)}>
              {t("edit")}
            </Button>
          </div>
          <code className="text-[10.5px]" dir="ltr" style={{ color: "var(--soul-text-muted)" }}>
            {m.event}
          </code>
          <p className="text-[12px] leading-7" style={{ color: "var(--soul-text-secondary)" }}>
            {locale === "fa" ? m.body : m.bodyEn}
          </p>
        </div>
      ))}
      {board.messages.length === 0 ? <EmptyState title={t("empty")} /> : null}

      <Modal
        open={Boolean(editing)}
        title={t("set.tab.messages")}
        onClose={() => setEditing(null)}
        footer={
          <>
            <Button onClick={() => setEditing(null)}>{t("cancel")}</Button>
            <Button variant="primary" type="submit" form="msg-form" disabled={pending}>
              {t("save")}
            </Button>
          </>
        }
      >
        {current ? (
          <ValidatedForm
            id="msg-form"
            className="flex flex-col gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              const f = readForm(e.currentTarget);
              run(() =>
                saveMessageTemplate({
                  id: current.id,
                  title: String(f.get("title") ?? ""),
                  body: String(f.get("body") ?? ""),
                  bodyEn: String(f.get("bodyEn") ?? ""),
                  channel: String(f.get("channel")) as "SMS" | "EMAIL" | "IN_APP",
                  enabled: f.get("enabled") === "on",
                }),
                () => setEditing(null),
              );
            }}
          >
            <Field label={t("set.docTitle")}>
              <Input name="title" defaultValue={current.title} required />
            </Field>
            <Field label={t("set.messageBody")} hint="{name} · {position} · {date} · {time} · {link}">
              <Textarea name="body" defaultValue={current.body} required />
            </Field>
            <Field label={`${t("set.messageBody")} (EN)`}>
              <Textarea name="bodyEn" defaultValue={current.bodyEn} dir="ltr" />
            </Field>
            <Field label={t("set.channel")}>
              <FormEnumSelect name="channel" defaultValue={current.channel} enumName="messageChannel" />
            </Field>
            <label className="flex items-center gap-2 text-[12.5px]">
              <input type="checkbox" name="enabled" defaultChecked={current.enabled} />
              {t("set.enabled")}
            </label>
          </ValidatedForm>
        ) : null}
      </Modal>
    </div>
  );
}

/* ═══════════════ Statuses ═══════════════ */

function StatusesTab({ board, run, pending }: { board: SettingsBoard; run: RunFn; pending: boolean }) {
  const { t, locale } = useLocale();
  const [editing, setEditing] = useState<string | null>(null);
  const current = board.statuses.find((s) => s.id === editing);
  const categories = [...new Set(board.statuses.map((s) => s.category))];

  return (
    <div className="flex flex-col gap-5 max-w-2xl">
      {categories.map((cat) => (
        <section key={cat}>
          <SectionTitle>{cat}</SectionTitle>
          <div className="flex flex-col gap-1.5">
            {board.statuses
              .filter((s) => s.category === cat)
              .map((s) => (
                <div key={s.id} className="soul-card px-3.5 py-2.5 flex items-center gap-3">
                  <span className="status-dot" style={{ background: s.color }} />
                  <span className="text-[12.5px] flex-1">{locale === "fa" ? s.label : s.labelEn}</span>
                  <code className="text-[10.5px]" dir="ltr" style={{ color: "var(--soul-text-muted)" }}>
                    {s.key}
                  </code>
                  <Button size="sm" onClick={() => setEditing(s.id)}>
                    {t("edit")}
                  </Button>
                </div>
              ))}
          </div>
        </section>
      ))}

      <Modal
        open={Boolean(editing)}
        title={t("set.tab.statuses")}
        onClose={() => setEditing(null)}
        footer={
          <>
            <Button onClick={() => setEditing(null)}>{t("cancel")}</Button>
            <Button variant="primary" type="submit" form="st-form" disabled={pending}>
              {t("save")}
            </Button>
          </>
        }
      >
        {current ? (
          <ValidatedForm
            id="st-form"
            className="flex flex-col gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              const f = readForm(e.currentTarget);
              run(() =>
                saveStatus({
                  id: current.id,
                  label: String(f.get("label") ?? ""),
                  labelEn: String(f.get("labelEn") ?? ""),
                  color: String(f.get("color") ?? "#64748B"),
                }),
                () => setEditing(null),
              );
            }}
          >
            <Field label="برچسب | Label">
              <Input name="label" defaultValue={current.label} required />
            </Field>
            <Field label="Label (EN)">
              <Input name="labelEn" defaultValue={current.labelEn} dir="ltr" required />
            </Field>
            <Field label="Color">
              <Input name="color" type="color" defaultValue={current.color} className="h-9 p-1" />
            </Field>
          </ValidatedForm>
        ) : null}
      </Modal>
    </div>
  );
}

/* ═══════════════ Approval chain ═══════════════ */

const APPROVER_ROLES = ["CEO", "FINANCE_MANAGER", "HR_MANAGER", "DEPARTMENT_MANAGER"] as const;

function ApprovalTab({ board, run, pending }: { board: SettingsBoard; run: RunFn; pending: boolean }) {
  const { t } = useLocale();
  return (
    <div className="max-w-xl">
      <p className="text-[12.5px] mb-3" style={{ color: "var(--soul-text-secondary)" }}>
        {t("set.approvalHint")}
      </p>
      <ValidatedForm
        className="soul-card p-4 flex flex-col gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const f = readForm(e.currentTarget);
          run(() => saveApprovalConfig(f.getAll("roles").map(String)));
        }}
      >
        <SectionTitle>{t("set.approvalRoles")}</SectionTitle>
        {APPROVER_ROLES.map((role) => (
          <label key={role} className="flex items-center gap-2.5 px-3 py-2 rounded-lg cursor-pointer" style={{ background: "var(--soul-surface)" }}>
            <input type="checkbox" name="roles" value={role} defaultChecked={board.approvalRoles.includes(role)} />
            <span className="text-[12.5px]">{t(`role.${role}` as TKey)}</span>
          </label>
        ))}
        <Button variant="primary" type="submit" disabled={pending} className="self-start mt-2">
          {t("save")}
        </Button>
      </ValidatedForm>
    </div>
  );
}
