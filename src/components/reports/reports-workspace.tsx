"use client";

import { useSearchParams } from "next/navigation";

import { useState } from "react";
import type { ReportsData } from "@/server/queries/reports";
import type { MaturityBoard } from "@/server/queries/maturity";
import { useLocale } from "@/i18n/client";
import { Button, EmptyState, WorkspaceHeader } from "@/components/ui/kit";
import { SoulSelect } from "@/components/ui/soul-select";
import { DownloadIcon } from "@/components/shell/icons";
import { formatDate, toCsv } from "@/lib/utils";
import { BarRow, ColumnChart, Donut, KpiCard, Panel } from "./charts";
import { MaturityReport, type MaturityView } from "./maturity-report";

/**
 * Two groups: the maturity assessment the workspace now exists for, and the
 * KPI dashboards, which stay on as the outcome data feeding it (Epic 04).
 */
type Section = MaturityView | "org" | "talent" | "people" | "payroll" | "ess";
const MATURITY_VIEWS: MaturityView[] = ["report", "evidence", "actions"];

export function ReportsWorkspace({
  analytics,
  data,
  maturity,
  scoped,
  filters,
}: {
  analytics:boolean;
  data: ReportsData;
  maturity: MaturityBoard;
  scoped: boolean;
  filters: { departmentId?: string; range?: string };
}) {
  const { t, pick, num, money, locale } = useLocale();
  const params = useSearchParams();
  const sections: Section[] = [...MATURITY_VIEWS,"org","talent","people","payroll","ess"];
  const [section, setSection] = useState<Section>(sections.find(id=>id===params.get("section")) ?? "report");

  const setParam = (key: string, value: string) => {
    const url = new URL(window.location.href);
    if (value) url.searchParams.set(key, value);
    else url.searchParams.delete(key);
    window.location.href = url.toString();
  };

  const groups: { title: string; items: { id: Section; label: string }[] }[] = [
    {
      title: t("mat.group"),
      items: [
        { id: "report", label: t("mat.tab.report") },
        { id: "evidence", label: t("mat.tab.evidence") },
        { id: "actions", label: t("mat.tab.actions") },
      ],
    },
    {
      title: t("mat.group.kpi"),
      items: [
        { id: "org", label: t("rep.tab.org") },
        { id: "talent", label: t("rep.tab.talent") },
        { id: "people", label: t("rep.tab.hr") },
        { id: "payroll", label: t("rep.tab.payroll") },
        { id: "ess", label: t("rep.tab.ess") },
      ],
    },
  ];
  const onMaturity = MATURITY_VIEWS.includes(section as MaturityView);

  const exportCurrent = () => {
    const rows =
      section === "org"
        ? data.org.byDepartment.map((d) => ({ department: pick(d.name, d.nameEn), headcount: d.headcount, positions: d.positions }))
        : section === "talent"
          ? data.talent.byDepartment.map((d) => ({ department: pick(d.name, d.nameEn), hires: d.hires, open: d.open }))
          : section === "payroll"
            ? data.payroll.byDepartment.map((d) => ({ department: pick(d.name, d.nameEn), total: d.total, headcount: d.headcount }))
            : section === "people"
              ? data.people.contractsExpiring.map((e) => ({ employee: pick(e.name, e.nameEn), endDate: e.endDate.slice(0, 10) }))
              : data.ess.missingDocuments.map((e) => ({ employee: pick(e.name, e.nameEn), missing: e.missing.join(" ") }));
    const headers = Object.keys(rows[0] ?? { empty: "" });
    const blob = new Blob([toCsv(rows as Record<string, unknown>[], headers)], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `soul-report-${section}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <div className="flex flex-col h-full min-h-0">
      <WorkspaceHeader
        title={t("rep.title")}
        subtitle={formatDate(new Date(), locale, { year: "numeric", month: "long", day: "numeric" })}
        actions={
          <>
            {analytics&&<a className="text-xs underline" href="/analytics">{pick("تحلیل منابع انسانی","People analytics")}</a>}
            {!scoped ? (
              <SoulSelect
                value={filters.departmentId ?? ""}
                onChange={(v) => setParam("dept", v)}
                size="sm"
                className="w-40"
                ariaLabel={t("rep.filterDept")}
                options={[
                  { value: "", label: t("all") },
                  ...data.filters.departments.map((d) => ({ value: d.id, label: pick(d.name, d.nameEn) })),
                ]}
              />
            ) : null}
            <SoulSelect
              value={filters.range ?? "ALL"}
              onChange={(v) => setParam("range", v)}
              size="sm"
              className="w-36"
              ariaLabel={t("rep.filterRange")}
              options={[
                { value: "ALL", label: t("rep.allTime") },
                { value: "30", label: t("rep.last30") },
                { value: "90", label: t("rep.last90") },
                { value: "YEAR", label: t("rep.thisYear") },
              ]}
            />
            {onMaturity ? null : (
              <Button onClick={exportCurrent}>
                <DownloadIcon /> {t("rep.export")}
              </Button>
            )}
          </>
        }
      />

      <div className="flex-1 min-h-0 flex max-lg:flex-col" style={{ borderTop: "1px solid var(--soul-border)" }}>
        <aside className="report-nav w-52 shrink-0 p-3 flex flex-col gap-3" style={{ borderInlineEnd: "1px solid var(--soul-border)" }}>
          {groups.map((group) => (
            <div key={group.title} className="flex flex-col gap-0.5">
              <p className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider" style={{ color: "var(--soul-text-muted)" }}>
                {group.title}
              </p>
              {group.items.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => setSection(n.id)}
                  className="text-start px-2.5 py-2 rounded-lg text-[12.5px] transition-colors"
                  style={{
                    background: section === n.id ? "var(--soul-primary-subtle)" : "transparent",
                    color: section === n.id ? "var(--soul-primary-hover)" : "var(--soul-text-secondary)",
                    fontWeight: section === n.id ? 500 : 400,
                  }}
                >
                  {n.label}
                </button>
              ))}
            </div>
          ))}
        </aside>

        <div className="flex-1 min-w-0 soul-scroll p-5 flex flex-col gap-4">
          {onMaturity ? <MaturityReport board={maturity} view={section as MaturityView} /> : null}

          {/* ── Organization ─────────────────────────── */}
          {section === "org" ? (
            <>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <KpiCard value={num(data.org.headcount)} label={t("rep.headcount")} hint={`${num(data.org.positions.total)} ${t("org.total")}`} />
                <KpiCard value={num(data.org.departments)} label={t("rep.departments")} />
                <KpiCard value={`${num(data.org.vacancyRate)}%`} label={t("rep.vacancyRate")} color="var(--soul-hiring)" hint={`${num(data.org.positions.vacant)} ${t("org.vacant")}`} />
                <KpiCard value={num(data.org.spanOfControl)} label={t("rep.spanOfControl")} hint={`${t("rep.managerRatio")} ${data.org.managerRatio}`} />
              </div>

              <div className="grid gap-3 lg:grid-cols-2">
                <Panel title={t("rep.headcountByDept")}>
                  {data.org.byDepartment.map((d) => (
                    <BarRow
                      key={d.name}
                      label={pick(d.name, d.nameEn)}
                      value={d.headcount}
                      max={Math.max(...data.org.byDepartment.map((x) => x.positions), 1)}
                      display={`${num(d.headcount)}/${num(d.positions)}`}
                      color={d.color}
                    />
                  ))}
                  {data.org.byDepartment.length === 0 ? <EmptyState title={t("rep.noData")} /> : null}
                </Panel>

                <Panel title={t("org.title")}>
                  <Donut
                    total={data.org.positions.total}
                    segments={[
                      { label: t("org.filled"), value: data.org.positions.filled, color: "var(--soul-filled)" },
                      { label: t("org.hiring"), value: data.org.positions.hiring, color: "var(--soul-hiring)" },
                      { label: t("org.vacant"), value: data.org.positions.vacant, color: "var(--soul-vacant)" },
                    ]}
                  />
                </Panel>
              </div>

              <Panel title={t("rep.structureChanges")}>
                {data.org.structureChanges.length === 0 ? (
                  <EmptyState title={t("rep.noData")} />
                ) : (
                  <ol className="flex flex-col gap-1.5">
                    {data.org.structureChanges.map((c, i) => (
                      <li key={i} className="flex items-center gap-2 text-[12px]">
                        <span className="status-dot" style={{ background: "var(--soul-primary)" }} />
                        <code dir="ltr" style={{ color: "var(--soul-text-secondary)" }}>{c.action}</code>
                        <span className="flex-1" />
                        <span className="text-[10.5px]" style={{ color: "var(--soul-text-muted)" }}>{formatDate(c.at, locale)}</span>
                      </li>
                    ))}
                  </ol>
                )}
              </Panel>
            </>
          ) : null}

          {/* ── Talent ───────────────────────────────── */}
          {section === "talent" ? (
            <>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <KpiCard value={num(data.talent.requests)} label={t("ta.activeRequests")} trend={data.talent.pipelineNow.map((p) => p.count)} />
                <KpiCard value={num(data.talent.candidates)} label={t("ta.totalCandidates")} color="var(--soul-ai)" />
                <KpiCard value={num(data.talent.avgAiScore)} label={t("rep.avgAiScore")} hint="0–100" color="var(--soul-hiring)" />
                <KpiCard
                  value={data.talent.timeToHireDays !== null ? `${num(data.talent.timeToHireDays)} ${t("hr.days")}` : "—"}
                  label={t("rep.timeToHire")}
                  color="var(--soul-filled)"
                />
              </div>

              <div className="grid gap-3 lg:grid-cols-2">
                <Panel title={t("rep.pipelineNow")}>
                  <ColumnChart data={data.talent.pipelineNow.map((p) => ({ label: `S0${p.stage}`, value: p.count }))} />
                  {data.talent.bottleneck ? (
                    <p className="text-[11.5px] mt-2" style={{ color: "var(--soul-hiring)" }}>
                      {t("rep.bottleneck")}: S0{data.talent.bottleneck.stage} · {num(data.talent.bottleneck.days)} {t("hr.days")}
                    </p>
                  ) : null}
                </Panel>

                <Panel title={t("rep.funnel")}>
                  {data.talent.funnel.map((f) => (
                    <BarRow
                      key={f.stageEn}
                      label={pick(f.stage, f.stageEn)}
                      value={f.count}
                      max={Math.max(...data.talent.funnel.map((x) => x.count), 1)}
                    />
                  ))}
                </Panel>

                <Panel title={t("rep.channelPerformance")}>
                  {data.talent.bySource.length === 0 ? (
                    <EmptyState title={t("rep.noData")} />
                  ) : (
                    data.talent.bySource.map((s) => (
                      <BarRow
                        key={s.source}
                        label={s.source}
                        value={s.count}
                        max={Math.max(...data.talent.bySource.map((x) => x.count), 1)}
                        display={`${num(s.count)} · ${t("ta.aiScore")} ${num(s.avgScore)}`}
                        color="var(--soul-ai)"
                      />
                    ))
                  )}
                </Panel>

                <Panel title={t("rep.conversionRate")}>
                  {data.talent.conversion.map((c) => (
                    <BarRow key={c.from} label={c.from} value={c.rate} max={100} display={`${num(c.rate)}%`} color="var(--soul-filled)" />
                  ))}
                  <BarRow label={t("rep.rejectionRate")} value={data.talent.rejectionRate} max={100} display={`${num(data.talent.rejectionRate)}%`} color="var(--soul-error)" />
                  <BarRow label={t("rep.offerAcceptance")} value={data.talent.offerAcceptance} max={100} display={`${num(data.talent.offerAcceptance)}%`} color="var(--soul-primary)" />
                </Panel>
              </div>

              <Panel title={t("rep.tab.talent")}>
                <Table
                  head={[t("rep.departments"), t("ta.completed"), t("ta.activeRequests")]}
                  rows={data.talent.byDepartment.map((d) => [pick(d.name, d.nameEn), num(d.hires), num(d.open)])}
                  empty={t("rep.noData")}
                />
              </Panel>
            </>
          ) : null}

          {/* ── People ───────────────────────────────── */}
          {section === "people" ? (
            <>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <KpiCard value={num(data.people.active)} label={t("rep.headcount")} />
                <KpiCard value={num(data.people.newHires)} label={t("rep.newHires")} color="var(--soul-filled)" />
                <KpiCard value={`${num(data.people.turnover)}%`} label={t("rep.turnover")} color="var(--soul-error)" />
                <KpiCard
                  value={data.people.avgTenureDays !== null ? `${num(Math.round(data.people.avgTenureDays / 30))} ${locale === "fa" ? "ماه" : "mo"}` : "—"}
                  label={t("rep.tenure")}
                />
              </div>

              <div className="grid gap-3 lg:grid-cols-2">
                <Panel title={t("hr.onboarding")}>
                  <BarRow label={t("rep.onboardingCompletion")} value={data.people.onboarding.completionRate} max={100} display={`${num(data.people.onboarding.completionRate)}%`} color="var(--soul-filled)" />
                  <BarRow label={t("hr.inProgress")} value={data.people.onboarding.inProgress} max={Math.max(data.people.onboarding.inProgress + data.people.onboarding.completed, 1)} />
                  <p className="text-[12px] mt-2" style={{ color: "var(--soul-text-secondary)" }}>
                    {t("rep.avgOnboarding")}:{" "}
                    <b>{data.people.onboarding.avgDays !== null ? `${num(data.people.onboarding.avgDays)} ${t("hr.days")}` : "—"}</b>
                  </p>
                  <p className="text-[12px]" style={{ color: "var(--soul-text-secondary)" }}>
                    {t("hr.timeToProductive")}:{" "}
                    <b>{data.people.onboarding.avgTimeToProductive !== null ? `${num(data.people.onboarding.avgTimeToProductive)} ${t("hr.days")}` : "—"}</b>
                  </p>
                </Panel>

                <Panel title={t("hr.offboarding")}>
                  <Donut
                    total={data.people.offboardingStats.total}
                    segments={[
                      { label: t("hr.source.RESIGNATION"), value: data.people.offboardingStats.resignation, color: "var(--soul-hiring)" },
                      { label: t("hr.source.HR_DIRECT"), value: data.people.offboardingStats.hrDirect, color: "var(--soul-error)" },
                    ]}
                  />
                  <div className="mt-3">
                    <BarRow label={t("rep.assetReturn")} value={data.people.offboardingStats.assetReturn} max={100} display={`${num(data.people.offboardingStats.assetReturn)}%`} color="var(--soul-filled)" />
                    <BarRow label={t("rep.accessRevocation")} value={data.people.offboardingStats.accessRevocation} max={100} display={`${num(data.people.offboardingStats.accessRevocation)}%`} color="var(--soul-primary)" />
                  </div>
                </Panel>
              </div>

              <Panel title={t("rep.contractExpiry")}>
                <Table
                  head={[t("hr.employeeList"), t("date")]}
                  rows={data.people.contractsExpiring.map((e) => [pick(e.name, e.nameEn), formatDate(e.endDate, locale)])}
                  empty={t("rep.noData")}
                />
              </Panel>
            </>
          ) : null}

          {/* ── Payroll ──────────────────────────────── */}
          {section === "payroll" ? (
            <>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <KpiCard value={money(data.payroll.total)} label={t("rep.totalPayroll")} trend={data.payroll.trend.map((x) => x.total)} />
                <KpiCard value={money(data.payroll.average)} label={t("rep.avgSalary")} />
                <KpiCard value={money(data.payroll.outstanding)} label={t("rep.outstanding")} color="var(--soul-hiring)" />
                <KpiCard value={money(data.payroll.bonus)} label={t("hr.bonus")} color="var(--soul-filled)" />
              </div>

              <div className="grid gap-3 lg:grid-cols-2">
                <Panel title={t("rep.payrollByDept")}>
                  {data.payroll.byDepartment.map((d) => (
                    <BarRow
                      key={d.name}
                      label={pick(d.name, d.nameEn)}
                      value={d.total}
                      max={Math.max(...data.payroll.byDepartment.map((x) => x.total), 1)}
                      display={money(d.total)}
                    />
                  ))}
                  {data.payroll.byDepartment.length === 0 ? <EmptyState title={t("rep.noData")} /> : null}
                </Panel>

                <Panel title={t("rep.salaryDistribution")}>
                  <ColumnChart data={data.payroll.distribution.map((d) => ({ label: d.band, value: d.count }))} color="var(--soul-ai)" />
                </Panel>
              </div>

              <Panel title={t("rep.headcountVsCost")}>
                <Table
                  head={[t("hr.payrollPeriod"), t("rep.headcount"), t("rep.totalPayroll")]}
                  rows={data.payroll.trend.map((p) => [p.period, num(p.headcount), money(p.total)])}
                  empty={t("rep.noData")}
                />
              </Panel>
            </>
          ) : null}

          {/* ── Self-service ─────────────────────────── */}
          {section === "ess" ? (
            <>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <KpiCard value={`${num(data.ess.profileCompletion)}%`} label={t("rep.profileCompletion")} color="var(--soul-filled)" />
                <KpiCard value={`${num(data.ess.announcementReadRate)}%`} label={t("rep.announcementRead")} />
                <KpiCard value={num(data.ess.workReports)} label={t("rep.reportSubmission")} />
                <KpiCard value={num(data.ess.employeesReporting)} label={t("hr.employeeList")} color="var(--soul-ai)" />
              </div>

              <Panel title={t("rep.missingDocs")}>
                <Table
                  head={[t("hr.employeeList"), t("rep.missingDocs")]}
                  rows={data.ess.missingDocuments.map((e) => [
                    pick(e.name, e.nameEn),
                    e.missing
                      .map((m) =>
                        m === "nationalId" ? t("hr.nationalId") : m === "phone" ? t("hr.phone") : m === "bankAccount" ? t("hr.bankAccount") : t("hr.sheba"),
                      )
                      .join("، "),
                  ])}
                  empty={t("rep.noData")}
                />
              </Panel>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function Table({ head, rows, empty }: { head: string[]; rows: (string | number)[][]; empty: string }) {
  if (rows.length === 0) return <EmptyState title={empty} />;
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-[12px]" style={{ borderCollapse: "collapse" }}>
        <thead>
          <tr>
            {head.map((h) => (
              <th key={h} className="text-start px-2 py-2 font-medium whitespace-nowrap" style={{ color: "var(--soul-text-secondary)", fontSize: 11 }}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} style={{ borderTop: "1px solid var(--soul-border)" }}>
              {r.map((cell, j) => (
                <td key={j} className="px-2 py-2 tabular">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
