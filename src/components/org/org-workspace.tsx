"use client";
import { ValidatedForm, readForm } from "@/components/ui/validated-form";

import { useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { AssignableEmployee, OrgDepartment, OrgPosition, OrgTeam, OrgTree } from "@/server/queries/org";
import { useLocale } from "@/i18n/client";
import type { SessionUser } from "@/lib/permissions";
import { can } from "@/lib/permissions";
import { Avatar, Badge, Button, EmptyState, Field, Input, Modal, Textarea, WorkspaceHeader } from "@/components/ui/kit";
import { FormEnumSelect } from "@/components/ui/soul-select";
import { PlusIcon, SearchIcon, XIcon } from "@/components/shell/icons";
import { CeoCard, DepartmentCard, TeamCard } from "./org-nodes";
import {
  assignEmployeeToPosition, cancelHiring, createDepartment, createPosition, createTeam,
  deleteDepartment, deletePosition, deleteTeam, requestReplacement, startHiring,
  terminateFromPosition, updateDepartment, updatePosition, updateTeam, type ActionResult,
} from "@/server/actions/org";
import { enumLabel } from "@/i18n/enums";
import { formatDate } from "@/lib/utils";
import "./org.css";

type Dialog =
  | { kind: "dept-create" }
  | { kind: "dept-edit"; dept: OrgDepartment }
  | { kind: "team-create"; dept: OrgDepartment }
  | { kind: "team-edit"; deptId: string; teamId: string; name: string; nameEn: string }
  | { kind: "pos-create"; teamId: string }
  | { kind: "pos-edit"; position: OrgPosition }
  | { kind: "hire"; position: OrgPosition; mode: "NEW_POSITION" | "REPLACEMENT" }
  | { kind: "cancel"; position: OrgPosition }
  | { kind: "assign"; position: OrgPosition }
  | { kind: "confirm"; title: string; body: string; run: () => Promise<ActionResult> }
  | null;

const ERRORS: Record<string, { fa: string; en: string }> = {
  DEPT_HAS_TEAMS: { fa: "این دپارتمان تیم فعال دارد و قابل حذف نیست.", en: "This department still has active teams." },
  TEAM_HAS_POSITIONS: { fa: "این تیم جایگاه فعال دارد و قابل حذف نیست.", en: "This team still has active positions." },
  POSITION_HAS_EMPLOYEE: { fa: "این جایگاه کارمند فعال دارد و قابل حذف نیست.", en: "This position has an assigned employee." },
  MANAGER_POSITION: { fa: "جایگاه مدیر بخشی از خودِ گره است و جداگانه حذف نمی‌شود.", en: "A manager position is part of its node." },
  REQUEST_ALREADY_ACTIVE: { fa: "برای این جایگاه یک درخواست جذب فعال وجود دارد.", en: "This position already has an active hiring request." },
  POSITION_NOT_VACANT: { fa: "شروع جذب فقط روی جایگاه خالی ممکن است.", en: "Start Hiring only applies to a vacant position." },
  POSITION_NOT_FILLED: { fa: "جایگزینی فقط روی جایگاه پر ممکن است.", en: "Replacement only applies to a filled position." },
  NO_ACTIVE_REQUEST: { fa: "درخواست فعالی برای لغو وجود ندارد.", en: "There is no active request to cancel." },
  NO_EMPLOYEE: { fa: "کارمندی روی این جایگاه نیست.", en: "No employee is assigned to this position." },
  POSITION_TAKEN: { fa: "این جایگاه از قبل پر است.", en: "That position is already filled." },
  EMPLOYEE_NOT_INACTIVE: {
    fa: "فقط کارکنان بدون جایگاه قابل تخصیص هستند.",
    en: "Only employees without a position can be assigned.",
  },
  NAME_REQUIRED: { fa: "نام فارسی و انگلیسی را وارد کنید.", en: "Enter both the Persian and English name." },
  NOT_FOUND: { fa: "مورد یافت نشد.", en: "Not found." },
  FORBIDDEN: { fa: "دسترسی ندارید.", en: "You do not have access." },
};

export function OrgWorkspace({
  tree,
  user,
  assignable,
  canViewProfile,
}: {
  tree: OrgTree;
  user: SessionUser;
  assignable: AssignableEmployee[];
  canViewProfile: boolean;
}) {
  const { t, pick, num, locale } = useLocale();
  const [dialog, setDialog] = useState<Dialog>(null);
  const router = useRouter();
  const [detailId, setDetailId] = useState<string | null>(null);
  const setDetail = (position: OrgPosition | null) => setDetailId(position?.id ?? null);
  const detail = useMemo(() => {
    if (!detailId) return null;
    return [tree.ceo, ...tree.departments.flatMap(d => [
      d.head, ...d.teams.flatMap(team => [team.lead, ...team.positions]),
    ])].find(position => position?.id === detailId) ?? null;
  }, [tree, detailId]);
  const [menu, setMenu] = useState<{ position: OrgPosition; x: number; y: number } | null>(null);
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const [query, setQuery] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const canDept = can(user.role, "org.department.manage");
  const canTeam = can(user.role, "org.team.manage");
  const canPos = can(user.role, "org.position.manage");

  const run = (fn: () => Promise<ActionResult>) =>
    startTransition(async () => {
      const res = await fn();
      if (res.ok) {
        setDialog(null);
        setMenu(null);
        setError(null);
      } else {
        const e = ERRORS[res.error];
        setError(e ? (locale === "fa" ? e.fa : e.en) : res.error);
      }
    });

  /**
   * Searching narrows the chart to the branches that contain a hit and
   * highlights the matching rows, so a name or title can be found in a large
   * tree without hunting. An empty query leaves the tree untouched.
   */
  const search = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return null;

    const hit = (p: OrgPosition | null) =>
      Boolean(p) &&
      `${p!.title} ${p!.titleEn} ${p!.employee?.name ?? ""} ${p!.employee?.nameEn ?? ""}`.toLowerCase().includes(q);

    const ids = new Set<string>();
    const departments = tree.departments
      .map((d) => {
        const headHit = hit(d.head);
        if (headHit && d.head) ids.add(d.head.id);

        const teams = d.teams
          .map((tm) => {
            const leadHit = hit(tm.lead);
            if (leadHit && tm.lead) ids.add(tm.lead.id);
            const positions = tm.positions.filter((p) => {
              const m = hit(p);
              if (m) ids.add(p.id);
              return m;
            });
            // Keep the whole team when its lead matches, so context is not lost.
            if (leadHit) return tm;
            return positions.length ? { ...tm, positions } : null;
          })
          .filter((tm): tm is OrgTeam => tm !== null);

        if (headHit) return d;
        return teams.length ? { ...d, teams } : null;
      })
      .filter((d): d is OrgDepartment => d !== null);

    return { ids, departments, count: ids.size };
  }, [query, tree.departments]);

  const visibleDepartments = search ? search.departments : tree.departments;

  return (
    <div className="flex flex-col h-full min-h-0">
      <WorkspaceHeader
        title={t("org.title")}
        subtitle={`${num(tree.departments.length)} ${t("rep.departments")} · ${t("brand")}`}
        actions={
          <>
            <div
              className="flex items-center gap-2 px-2.5 h-8 rounded-lg"
              style={{ background: "var(--soul-surface)", border: "1px solid var(--soul-border)" }}
            >
              <SearchIcon />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t("org.searchPlaceholder")}
                className="bg-transparent border-0 outline-none text-[12px] w-48"
                style={{ color: "var(--soul-text)" }}
              />
              {search ? (
                <>
                  <span className="text-[11px] tabular shrink-0" style={{ color: "var(--soul-text-muted)" }}>
                    {num(search.count)}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuery("")}
                    aria-label={t("close")}
                    className="shrink-0 p-0.5 rounded hover:bg-white/10"
                    style={{ color: "var(--soul-text-muted)" }}
                  >
                    <XIcon />
                  </button>
                </>
              ) : null}
            </div>
            {canDept ? (
              <Button variant="primary" onClick={() => setDialog({ kind: "dept-create" })}>
                <PlusIcon /> {t("org.addDepartment")}
              </Button>
            ) : null}
          </>
        }
      />

      <div className="flex items-center gap-4 px-5 py-2 shrink-0 text-[11px] flex-wrap" style={{ borderBottom: "1px solid var(--soul-border)" }}>
        <Stat label={t("org.total")} value={num(tree.stats.total)} color="var(--soul-text-secondary)" />
        <Stat label={t("org.filled")} value={num(tree.stats.filled)} color="var(--soul-filled)" />
        <Stat label={t("org.hiring")} value={num(tree.stats.hiring)} color="var(--soul-hiring)" />
        <Stat label={t("org.vacant")} value={num(tree.stats.vacant)} color="var(--soul-vacant)" />
        {tree.scopedToDepartment ? (
          <Badge tone="ACTIVE" className="ms-auto">
            {t("org.viewingAs")}: {t(`role.${user.role}` as never)}
          </Badge>
        ) : null}
      </div>

      <OrgCanvas>
        <div className="org-tree">
          {tree.ceo ? (
            <div className="org-level">
              <div className="org-branch">
                <CeoCard ceo={tree.ceo} onOpen={setDetail} />
              </div>
            </div>
          ) : null}

          {visibleDepartments.length > 0 ? (
            <div className="org-level org-children">
              {visibleDepartments.map((dept) => {
                const isCollapsed = collapsed.has(dept.id);
                return (
                  <div key={dept.id} className="org-branch">
                    <DepartmentCard
                      dept={dept}
                      collapsed={isCollapsed}
                      canManage={canDept || canTeam}
                      onToggle={() =>
                        setCollapsed((prev) => {
                          const next = new Set(prev);
                          if (next.has(dept.id)) next.delete(dept.id);
                          else next.add(dept.id);
                          return next;
                        })
                      }
                      onEdit={() => setDialog({ kind: "dept-edit", dept })}
                      onDelete={() =>
                        setDialog({
                          kind: "confirm",
                          title: t("org.confirmDelete"),
                          body: pick(dept.name, dept.nameEn),
                          run: () => deleteDepartment(dept.id),
                        })
                      }
                      onAddTeam={() => setDialog({ kind: "team-create", dept })}
                      onOpenPosition={setDetail}
                      onPositionMenu={(p, anchor) => openMenu(p, anchor, setMenu)}
                      highlightIds={search?.ids ?? null}
                      selectedPositionId={detail?.id ?? null}
                    />

                    {!isCollapsed && dept.teams.length > 0 ? (
                      <div className="org-level org-children">
                        {dept.teams.map((team) => (
                          <div key={team.id} className="org-branch">
                            <TeamCard
                              team={team}
                              color={dept.color}
                              canManage={canTeam || canPos}
                              onEdit={() =>
                                setDialog({ kind: "team-edit", deptId: dept.id, teamId: team.id, name: team.name, nameEn: team.nameEn })
                              }
                              onDelete={() =>
                                setDialog({
                                  kind: "confirm",
                                  title: t("org.confirmDelete"),
                                  body: pick(team.name, team.nameEn),
                                  run: () => deleteTeam(team.id),
                                })
                              }
                              onAddPosition={() => setDialog({ kind: "pos-create", teamId: team.id })}
                              onOpenPosition={setDetail}
                              onPositionMenu={(p, anchor) => openMenu(p, anchor, setMenu)}
                              highlightIds={search?.ids ?? null}
                              selectedPositionId={detail?.id ?? null}
                            />
                          </div>
                        ))}
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          ) : null}

          {search && visibleDepartments.length === 0 ? (
            <p className="text-[13px] px-6 py-10 text-center" style={{ color: "var(--soul-text-muted)" }}>
              {t("noResults")}
            </p>
          ) : null}
        </div>
      </OrgCanvas>

      {/* ── Context menu ─────────────────────────────────────── */}
      {menu ? (
        <>
          <div className="fixed inset-0 z-[60]" onClick={() => setMenu(null)} />
          <div
            className="fixed z-[61] rounded-lg overflow-y-auto animate-fade-in py-1"
            style={{ top: Math.max(8, Math.min(menu.y, window.innerHeight - 300)), maxHeight: "min(80dvh, 292px)", insetInlineStart: Math.max(8, Math.min(menu.x, window.innerWidth - 208)), width: 200, background: "var(--soul-card)", border: "1px solid var(--soul-border-strong)", boxShadow: "var(--soul-shadow)" }}
          >
            <MenuItem onClick={() => { setDetail(menu.position); setMenu(null); }}>{t("org.positionDetail")}</MenuItem>
            {canPos && menu.position.kind === "MEMBER" ? (
              <MenuItem onClick={() => setDialog({ kind: "pos-edit", position: menu.position })}>{t("edit")}</MenuItem>
            ) : null}
            {menu.position.status === "VACANT" && can(user.role, "org.startHiring") ? (
              <MenuItem onClick={() => setDialog({ kind: "hire", position: menu.position, mode: "NEW_POSITION" })}>
                {t("org.startHiring")}
              </MenuItem>
            ) : null}
            {menu.position.status !== "FILLED" && canPos ? (
              <MenuItem onClick={() => setDialog({ kind: "assign", position: menu.position })}>
                {t("org.selectEmployee")}
              </MenuItem>
            ) : null}
            {menu.position.status === "FILLED" && can(user.role, "org.replacement") ? (
              <MenuItem onClick={() => setDialog({ kind: "hire", position: menu.position, mode: "REPLACEMENT" })}>
                {t("org.replacement")}
              </MenuItem>
            ) : null}
            {menu.position.activeRequest && can(user.role, "org.cancelHiring") ? (
              <MenuItem onClick={() => setDialog({ kind: "cancel", position: menu.position })}>{t("org.cancelHiring")}</MenuItem>
            ) : null}
            {menu.position.employee && can(user.role, "org.terminate") ? (
              <MenuItem
                danger
                onClick={() =>
                  setDialog({
                    kind: "confirm",
                    title: t("org.terminate"),
                    body: pick(menu.position.employee!.name, menu.position.employee!.nameEn),
                    run: () => terminateFromPosition(menu.position.id),
                  })
                }
              >
                {t("org.terminate")}
              </MenuItem>
            ) : null}
            {canPos && menu.position.kind === "MEMBER" && !menu.position.employee ? (
              <MenuItem
                danger
                onClick={() =>
                  setDialog({
                    kind: "confirm",
                    title: t("org.confirmDelete"),
                    body: pick(menu.position.title, menu.position.titleEn),
                    run: () => deletePosition(menu.position.id),
                  })
                }
              >
                {t("delete")}
              </MenuItem>
            ) : null}
          </div>
        </>
      ) : null}

      {/* ── Detail drawer ────────────────────────────────────── */}
      {detail ? (
        <PositionDetail
          position={detail}
          user={user}
          pending={pending}
          onClose={() => setDetail(null)}
          // The full record lives in HR Operations; this is the way there.
          onViewProfile={() => router.push(`/hr?employee=${detail.employee!.id}`)}
          onReplace={() => {
            setDialog({ kind: "hire", position: detail, mode: "REPLACEMENT" });
            setDetail(null);
          }}
          onTerminate={() =>
            setDialog({
              kind: "confirm",
              title: t("org.terminate"),
              body: pick(detail.employee!.name, detail.employee!.nameEn),
              run: () => terminateFromPosition(detail.id),
            })
          }
        />
      ) : null}

      {/* ── Dialogs ──────────────────────────────────────────── */}
      <OrgDialogs
        dialog={dialog}
        setDialog={setDialog}
        run={run}
        pending={pending}
        error={error}
        clearError={() => setError(null)}
        assignable={assignable}
        canViewProfile={canViewProfile}
      />
    </div>
  );
}

function openMenu(position: OrgPosition, anchor: HTMLElement, set: (v: { position: OrgPosition; x: number; y: number }) => void) {
  const rect = anchor.getBoundingClientRect();
  const rtl = document.documentElement.dir === "rtl";
  set({
    position,
    x: rtl ? window.innerWidth - rect.right - 4 : rect.left - 160,
    y: Math.min(rect.bottom + 4, window.innerHeight - 260),
  });
}

function Stat({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className="status-dot" style={{ background: color }} />
      <span style={{ color: "var(--soul-text-muted)" }}>{label}</span>
      <b className="tabular" style={{ color: "var(--soul-text)" }}>{value}</b>
    </span>
  );
}

function MenuItem({ children, onClick, danger }: { children: React.ReactNode; onClick: () => void; danger?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full text-start px-3 py-2 text-[12px] transition-colors hover:bg-white/5"
      style={{ color: danger ? "#f87171" : "var(--soul-text)" }}
    >
      {children}
    </button>
  );
}

/* ─────────────── Pan & zoom canvas ─────────────── */

function OrgCanvas({ children }: { children: React.ReactNode }) {
  const { t, num } = useLocale();
  const [scale, setScale] = useState(0.85);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const drag = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);

  return (
    <div
      className="relative flex-1 min-h-0 overflow-hidden org-canvas"
      onWheel={(e) => {
        if (e.ctrlKey || e.metaKey || true) {
          const next = Math.min(1.6, Math.max(0.3, scale - e.deltaY * 0.0012));
          setScale(Number(next.toFixed(3)));
        }
      }}
      onPointerDown={(e) => {
        if (!e.isPrimary || e.button !== 0 || (e.target as HTMLElement).closest("button,input,[role=button]")) return;
        e.preventDefault();
        drag.current = { x: e.clientX, y: e.clientY, ox: offset.x, oy: offset.y };
        setDragging(true);
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        if (!drag.current || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
        setOffset({ x: drag.current.ox + (e.clientX - drag.current.x), y: drag.current.oy + (e.clientY - drag.current.y) });
      }}
      onPointerCancel={() => {
        drag.current = null;
        setDragging(false);
      }}
      onLostPointerCapture={() => {
        drag.current = null;
        setDragging(false);
      }}
    >
      <div
        className="absolute origin-top"
        style={{
          // Physical `left` on purpose: transforms are physical too, so a
          // logical inset would push the tree off-canvas in RTL.
          left: "50%",
          top: 32,
          transform: `translate(calc(-50% + ${offset.x}px), ${offset.y}px) scale(${scale})`,
          transition: dragging ? "none" : "transform .12s ease-out",
        }}
      >
        {children}
      </div>

      <p className="absolute bottom-3 start-4 text-[10.5px] pointer-events-none" style={{ color: "var(--soul-text-muted)" }}>
        {t("org.scrollHint")}
      </p>

      <div
        className="absolute bottom-3 end-4 flex items-center gap-1 px-1.5 py-1 rounded-lg"
        style={{ background: "var(--soul-card)", border: "1px solid var(--soul-border)" }}
      >
        <ZoomBtn onClick={() => setScale((s) => Math.max(0.3, Number((s - 0.1).toFixed(2))))}>−</ZoomBtn>
        <span className="text-[11px] tabular w-11 text-center" style={{ color: "var(--soul-text-secondary)" }}>
          {num(Math.round(scale * 100))}%
        </span>
        <ZoomBtn onClick={() => setScale((s) => Math.min(1.6, Number((s + 0.1).toFixed(2))))}>+</ZoomBtn>
        <span className="w-px h-4 mx-0.5" style={{ background: "var(--soul-border)" }} />
        <ZoomBtn
          onClick={() => {
            setScale(0.85);
            setOffset({ x: 0, y: 0 });
          }}
        >
          ⤢
        </ZoomBtn>
      </div>
    </div>
  );
}

function ZoomBtn({ children, onClick }: { children: React.ReactNode; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-6 h-6 rounded flex items-center justify-center text-[13px] transition-colors hover:bg-white/10"
      style={{ color: "var(--soul-text-secondary)" }}
    >
      {children}
    </button>
  );
}

/* ─────────────── Seat detail ─────────────── */

type SeatTab = "overview" | "job" | "note";

/**
 * Everything about one seat, in the shape the design draws it: who holds it,
 * three tabs, and the two decisions that can be taken about the person in it
 * pinned to the bottom where they stay reachable.
 */
function PositionDetail({
  position,
  user,
  pending,
  onClose,
  onViewProfile,
  onReplace,
  onTerminate,
}: {
  position: OrgPosition;
  user: SessionUser;
  pending: boolean;
  onClose: () => void;
  onViewProfile: () => void;
  onReplace: () => void;
  onTerminate: () => void;
}) {
  const { t, pick } = useLocale();
  const [tab, setTab] = useState<SeatTab>("overview");

  const held = Boolean(position.employee);
  const canReplace = held && can(user.role, "org.replacement");
  const canTerminate = held && can(user.role, "org.terminate");

  const tabs: { id: SeatTab; label: string }[] = [
    { id: "overview", label: t("org.seat.overview") },
    { id: "job", label: t("org.seat.job") },
    { id: "note", label: t("org.note") },
  ];

  return (
    <div className="fixed inset-0 z-[70] flex" style={{ background: "rgba(0,0,0,0.45)" }} onClick={onClose}>
      <div
        className="ms-auto h-full w-full max-w-sm flex flex-col animate-slide-in"
        style={{ background: "var(--soul-elevated)", borderInlineStart: "1px solid var(--soul-border-strong)" }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Who holds the seat */}
        <div className="px-4 py-4 shrink-0" style={{ borderBottom: "1px solid var(--soul-border)" }}>
          <div className="flex items-start gap-3">
            <Avatar name={position.employee ? pick(position.employee.name, position.employee.nameEn) : pick(position.title, position.titleEn)} size={40} />
            <div className="min-w-0 flex-1">
              <h2 className="text-[14.5px] font-semibold truncate">{pick(position.title, position.titleEn)}</h2>
              {position.employee ? (
                <p className="text-[12px] truncate" style={{ color: "var(--soul-text-muted)" }}>
                  {pick(position.employee.name, position.employee.nameEn)}
                </p>
              ) : null}
              <p className="text-[11.5px] mt-0.5 truncate" style={{ color: "var(--soul-text-muted)" }}>
                {pick(position.departmentName, position.departmentNameEn) ?? "—"}
                {position.teamName ? ` · ${pick(position.teamName, position.teamNameEn)}` : ""}
              </p>
              <div className="flex items-center gap-1.5 mt-1.5">
                <Badge tone={position.status}>{t(`status.${position.status}` as never)}</Badge>
                {position.activeRequest ? <Badge tone="ACTIVE">{position.activeRequest.code}</Badge> : null}
              </div>
            </div>
            <button type="button" onClick={onClose} aria-label={t("close")} className="p-1 rounded hover:bg-white/5" style={{ color: "var(--soul-text-muted)" }}>
              ×
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex px-4 shrink-0" style={{ borderBottom: "1px solid var(--soul-border)" }}>
          {tabs.map((x) => (
            <button
              key={x.id}
              type="button"
              role="tab"
              aria-selected={tab === x.id}
              onClick={() => setTab(x.id)}
              className="px-3 py-2.5 text-[11.5px] font-medium whitespace-nowrap"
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

        <div className="flex-1 soul-scroll px-4 py-4 flex flex-col gap-1">
          {tab === "overview" ? (
            <>
              <SeatRow label={t("status")}>
                <Badge tone={position.status}>{t(`status.${position.status}` as never)}</Badge>
              </SeatRow>
              <SeatRow label={t("ta.department")}>
                <span className="text-[12.5px] font-medium">{pick(position.departmentName, position.departmentNameEn) ?? "—"}</span>
              </SeatRow>
              <SeatRow label={t("org.team")}>
                <span className="text-[12.5px] font-medium">{pick(position.teamName, position.teamNameEn) ?? "—"}</span>
              </SeatRow>
              <SeatRow label={t("org.assignedEmployee")}>
                {position.employee ? (
                  <span className="flex items-center gap-2">
                    <Avatar name={pick(position.employee.name, position.employee.nameEn)} size={22} />
                    <span className="text-[12.5px] font-medium">{pick(position.employee.name, position.employee.nameEn)}</span>
                  </span>
                ) : (
                  <span className="text-[12px]" style={{ color: "var(--soul-text-muted)" }}>
                    {t("org.noEmployee")}
                  </span>
                )}
              </SeatRow>

              {position.employee && can(user.role, "ws.hr") ? (
                <div className="mt-3">
                  <Button size="sm" onClick={onViewProfile}>
                    {t("org.viewProfile")}
                  </Button>
                </div>
              ) : null}
            </>
          ) : null}

          {tab === "job" ? (
            <p className="text-[12px] leading-7" style={{ color: "var(--soul-text-secondary)" }}>
              {position.jobDescription || t("empty")}
            </p>
          ) : null}

          {tab === "note" ? (
            <p className="text-[12px] leading-7" style={{ color: "var(--soul-text-secondary)" }}>
              {position.note || t("empty")}
            </p>
          ) : null}
        </div>

        {/* The two decisions about the person in the seat */}
        {canReplace || canTerminate ? (
          <div className="px-4 py-3.5 shrink-0 flex flex-col gap-2" style={{ borderTop: "1px solid var(--soul-border)" }}>
            {canReplace ? (
              <Button className="w-full h-9" disabled={pending} onClick={onReplace}>
                {t("org.replacement")}
              </Button>
            ) : null}
            {canTerminate ? (
              <Button variant="danger" className="w-full h-9" disabled={pending} onClick={onTerminate}>
                {t("org.terminate")}
              </Button>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}

/** A label on one side, its value on the other — the overview's whole grammar. */
function SeatRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 py-2" style={{ borderBottom: "1px solid var(--soul-border)" }}>
      <span className="text-[11.5px]" style={{ color: "var(--soul-text-muted)" }}>
        {label}
      </span>
      {children}
    </div>
  );
}


/* ─────────────── Dialogs ─────────────── */

function OrgDialogs({
  dialog,
  setDialog,
  run,
  pending,
  error,
  clearError,
  assignable,
  canViewProfile,
}: {
  dialog: Dialog;
  setDialog: (d: Dialog) => void;
  run: (fn: () => Promise<ActionResult>) => void;
  pending: boolean;
  error: string | null;
  clearError: () => void;
  assignable: AssignableEmployee[];
  canViewProfile: boolean;
}) {
  const { t } = useLocale();
  const close = () => {
    clearError();
    setDialog(null);
  };
  if (!dialog) return null;

  const errorNode = error ? (
    <p className="text-[12px] px-3 py-2 rounded-lg mb-3" style={{ background: "rgba(239,68,68,0.1)", color: "#f87171" }}>
      {error}
    </p>
  ) : null;

  if (dialog.kind === "confirm") {
    return (
      <Modal
        open
        title={dialog.title}
        onClose={close}
        width={420}
        footer={
          <>
            <Button onClick={close}>{t("cancel")}</Button>
            <Button variant="danger" disabled={pending} onClick={() => run(dialog.run)}>
              {t("confirm")}
            </Button>
          </>
        }
      >
        {errorNode}
        <p className="text-[13px]">{dialog.body}</p>
      </Modal>
    );
  }

  if (dialog.kind === "dept-create" || dialog.kind === "dept-edit") {
    const editing = dialog.kind === "dept-edit" ? dialog.dept : null;
    return (
      <Modal open title={editing ? t("org.editDepartment") : t("org.newDepartment")} onClose={close}>
        {errorNode}
        <ValidatedForm
          id="dept-form"
          className="flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            const f = readForm(e.currentTarget);
            const payload = {
              name: String(f.get("name") ?? ""),
              nameEn: String(f.get("nameEn") ?? ""),
              color: String(f.get("color") ?? "#2563EB"),
            };
            run(() =>
              editing
                ? updateDepartment(editing.id, payload)
                : createDepartment({ ...payload, headTitle: String(f.get("headTitle") ?? ""), headTitleEn: String(f.get("headTitleEn") ?? "") }),
            );
          }}
        >
          <Field label={t("org.nameFa")}>
            <Input name="name" defaultValue={editing?.name} required />
          </Field>
          <Field label={t("org.nameEn")}>
            <Input name="nameEn" defaultValue={editing?.nameEn} dir="ltr" required />
          </Field>
          <Field label="Color">
            <Input name="color" type="color" defaultValue={editing?.color ?? "#2563EB"} className="h-9 p-1" />
          </Field>
          {!editing ? (
            <>
              <Field label={`${t("org.departmentHead")} — ${t("org.titleFa")}`}>
                <Input name="headTitle" placeholder="مدیر بازاریابی" />
              </Field>
              <Field label={`${t("org.departmentHead")} — ${t("org.titleEn")}`}>
                <Input name="headTitleEn" dir="ltr" placeholder="Marketing Director" />
              </Field>
            </>
          ) : null}
        </ValidatedForm>
        <div className="flex justify-end gap-2 mt-4">
          <Button onClick={close}>{t("cancel")}</Button>
          <Button variant="primary" type="submit" form="dept-form" disabled={pending}>
            {t("save")}
          </Button>
        </div>
      </Modal>
    );
  }

  if (dialog.kind === "team-create" || dialog.kind === "team-edit") {
    const editing = dialog.kind === "team-edit" ? dialog : null;
    return (
      <Modal open title={editing ? t("org.editTeam") : t("org.newTeam")} onClose={close}>
        {errorNode}
        <ValidatedForm
          id="team-form"
          className="flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            const f = readForm(e.currentTarget);
            const name = String(f.get("name") ?? "");
            const nameEn = String(f.get("nameEn") ?? "");
            run(() =>
              editing
                ? updateTeam(editing.teamId, { name, nameEn })
                : createTeam({
                    departmentId: (dialog as { dept: OrgDepartment }).dept.id,
                    name,
                    nameEn,
                    leadTitle: String(f.get("leadTitle") ?? ""),
                    leadTitleEn: String(f.get("leadTitleEn") ?? ""),
                  }),
            );
          }}
        >
          <Field label={t("org.nameFa")}>
            <Input name="name" defaultValue={editing?.name} required />
          </Field>
          <Field label={t("org.nameEn")}>
            <Input name="nameEn" defaultValue={editing?.nameEn} dir="ltr" required />
          </Field>
          {!editing ? (
            <>
              <Field label={`${t("org.teamLead")} — ${t("org.titleFa")}`}>
                <Input name="leadTitle" placeholder="سرپرست تیم محتوا" />
              </Field>
              <Field label={`${t("org.teamLead")} — ${t("org.titleEn")}`}>
                <Input name="leadTitleEn" dir="ltr" placeholder="Content Lead" />
              </Field>
            </>
          ) : null}
        </ValidatedForm>
        <div className="flex justify-end gap-2 mt-4">
          <Button onClick={close}>{t("cancel")}</Button>
          <Button variant="primary" type="submit" form="team-form" disabled={pending}>
            {t("save")}
          </Button>
        </div>
      </Modal>
    );
  }

  if (dialog.kind === "pos-create" || dialog.kind === "pos-edit") {
    const editing = dialog.kind === "pos-edit" ? dialog.position : null;
    return (
      <Modal open title={editing ? t("org.editPosition") : t("org.newPosition")} onClose={close}>
        {errorNode}
        <ValidatedForm
          id="pos-form"
          className="flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            const f = readForm(e.currentTarget);
            const payload = {
              title: String(f.get("title") ?? ""),
              titleEn: String(f.get("titleEn") ?? ""),
              jobDescription: String(f.get("jobDescription") ?? ""),
              note: String(f.get("note") ?? ""),
            };
            run(() =>
              editing ? updatePosition(editing.id, payload) : createPosition({ teamId: (dialog as { teamId: string }).teamId, ...payload }),
            );
          }}
        >
          <Field label={t("org.titleFa")}>
            <Input name="title" defaultValue={editing?.title} required />
          </Field>
          <Field label={t("org.titleEn")}>
            <Input name="titleEn" defaultValue={editing?.titleEn} dir="ltr" required />
          </Field>
          <Field label={t("org.jobDescription")}>
            <Textarea name="jobDescription" defaultValue={editing?.jobDescription ?? ""} />
          </Field>
          <Field label={t("org.note")}>
            <Textarea name="note" defaultValue={editing?.note ?? ""} className="min-h-16" />
          </Field>
        </ValidatedForm>
        <div className="flex justify-end gap-2 mt-4">
          <Button onClick={close}>{t("cancel")}</Button>
          <Button variant="primary" type="submit" form="pos-form" disabled={pending}>
            {t("save")}
          </Button>
        </div>
      </Modal>
    );
  }

  if (dialog.kind === "hire") {
    const replacement = dialog.mode === "REPLACEMENT";
    return (
      <Modal open title={replacement ? t("org.replacement") : t("org.startHiring")} onClose={close}>
        {errorNode}
        <ValidatedForm
          id="hire-form"
          className="flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            const f = readForm(e.currentTarget);
            const payload = {
              salaryRange: String(f.get("salaryRange") ?? ""),
              priority: String(f.get("priority") ?? "MEDIUM"),
              level: String(f.get("level") ?? ""),
            };
            run(() => (replacement ? requestReplacement(dialog.position.id, payload) : startHiring(dialog.position.id, payload)));
          }}
        >
          <div className="soul-surface px-3 py-2.5 text-[12px]">
            <span style={{ color: "var(--soul-text-muted)" }}>{t("ta.position")}: </span>
            <b>{dialog.position.title}</b>
            <span className="mx-2" style={{ color: "var(--soul-text-muted)" }}>·</span>
            <span style={{ color: "var(--soul-text-muted)" }}>{t("org.hiringReason")}: </span>
            <b>{replacement ? t("org.reasonReplacement") : t("org.reasonNew")}</b>
          </div>
          <Field label={t("org.salaryRange")}>
            <Input name="salaryRange" placeholder="۶۰ تا ۸۵ میلیون تومان" />
          </Field>
          <Field label={t("org.priority")}>
            <FormEnumSelect name="priority" defaultValue="MEDIUM" enumName="priority" />
          </Field>
          <Field label={t("ta.level")}>
            <FormEnumSelect name="level" defaultValue="Mid" enumName="workLevel" />
          </Field>
        </ValidatedForm>
        <div className="flex justify-end gap-2 mt-4">
          <Button onClick={close}>{t("cancel")}</Button>
          <Button variant="primary" type="submit" form="hire-form" disabled={pending}>
            {t("confirm")}
          </Button>
        </div>
      </Modal>
    );
  }

  if (dialog.kind === "assign") {
    return (
      <SelectEmployeeDialog
        position={dialog.position}
        employees={assignable}
        canViewProfile={canViewProfile}
        pending={pending}
        error={errorNode}
        onClose={close}
        onSelect={(employeeId) => run(() => assignEmployeeToPosition(dialog.position.id, employeeId))}
      />
    );
  }

  if (dialog.kind === "cancel") {
    return (
      <Modal open title={t("org.cancelHiring")} onClose={close}>
        {errorNode}
        <ValidatedForm
          id="cancel-form"
          onSubmit={(e) => {
            e.preventDefault();
            const f = readForm(e.currentTarget);
            run(() => cancelHiring(dialog.position.id, String(f.get("reason") ?? "")));
          }}
        >
          <Field label={t("org.cancelReason")}>
            <Textarea name="reason" defaultValue={t("org.cancelledByManagement")} />
          </Field>
        </ValidatedForm>
        <p className="text-[11.5px] mt-2" style={{ color: "var(--soul-text-muted)" }}>
          {t("ta.lockedNotice")}
        </p>
        <div className="flex justify-end gap-2 mt-4">
          <Button onClick={close}>{t("cancel")}</Button>
          <Button variant="danger" type="submit" form="cancel-form" disabled={pending}>
            {t("confirm")}
          </Button>
        </div>
      </Modal>
    );
  }

  return null;
}


/* ─────────────── Select an existing employee ─────────────── */

/**
 * Attaches someone who already exists in HR Operations to a seat. Only people
 * without a position appear here, and no profile is created — the record is
 * connected, not duplicated (Position Operations, Rule-08..14).
 */
function SelectEmployeeDialog({
  position,
  employees,
  canViewProfile,
  pending,
  error,
  onClose,
  onSelect,
}: {
  position: OrgPosition;
  employees: AssignableEmployee[];
  canViewProfile: boolean;
  pending: boolean;
  error: React.ReactNode;
  onClose: () => void;
  onSelect: (employeeId: string) => void;
}) {
  const { t, pick, num, locale, money } = useLocale();
  const [query, setQuery] = useState("");
  const [attempted, setAttempted] = useState(false);
  const [chosen, setChosen] = useState<string | null>(null);
  const [profile, setProfile] = useState<AssignableEmployee | null>(null);

  const visible = employees.filter((e) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return `${e.name} ${e.nameEn} ${e.email}`.toLowerCase().includes(q);
  });

  return (
    <Modal
      open
      width={620}
      title={`${t("org.selectEmployee")} — ${pick(position.title, position.titleEn)}`}
      onClose={onClose}
      footer={
        profile ? (
          <Button onClick={() => setProfile(null)}>{t("back")}</Button>
        ) : (
          <>
            <Button onClick={onClose}>{t("cancel")}</Button>
            <Button variant="primary" disabled={pending} onClick={() => chosen ? onSelect(chosen) : setAttempted(true)}>
              {t("org.assignToPosition")}
            </Button>
          </>
        )
      }
    >
      {error}

      {profile ? (
        // Shown in place rather than as a second dialog, so it cannot end up
        // trapped behind the modal it was opened from.
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-2.5">
            <Avatar name={pick(profile.name, profile.nameEn)} size={38} />
            <span className="flex flex-col min-w-0">
              <span className="text-[13.5px] font-semibold truncate">{pick(profile.name, profile.nameEn)}</span>
              <span className="text-[11px] truncate" dir="ltr" style={{ color: "var(--soul-text-muted)" }}>
                {profile.email}
              </span>
            </span>
          </div>
          <div className="soul-surface px-3 py-2.5 flex flex-col gap-0.5 text-[12px]">
            <ProfileLine label={t("hr.phone")} value={profile.phone} ltr />
            <ProfileLine label={t("hr.nationalId")} value={profile.nationalId} ltr />
            <ProfileLine label={t("hr.bankAccount")} value={profile.bankAccount} ltr />
            <ProfileLine label={t("hr.sheba")} value={profile.sheba} ltr />
            <ProfileLine label={t("ta.startDate")} value={profile.startDate ? formatDate(profile.startDate, locale) : null} />
            <ProfileLine label={t("ta.contractType")} value={enumLabel("employmentType", profile.contractType, locale)} />
            <ProfileLine label={t("ta.salary")} value={profile.salary ? money(profile.salary) : null} />
            <ProfileLine label="کد پرسنلی | Personnel no." value={profile.personnelNo} ltr />
          </div>
        </div>
      ) : (
        <>
          <div
            className="flex items-center gap-2 px-2.5 h-8 rounded-lg mb-3"
            style={{ background: "var(--soul-surface)", border: "1px solid var(--soul-border)" }}
          >
            <SearchIcon />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t("search")}
              className="bg-transparent border-0 outline-none text-[12px] w-full"
              style={{ color: "var(--soul-text)" }}
            />
          </div>

          {attempted && !chosen && <p className="soul-field-error" role="alert">{t("org.selectEmployee")}</p>}
          <p className="text-[11px] mb-2" style={{ color: "var(--soul-text-muted)" }}>
            {num(visible.length)} {t("org.assignableCount")}
          </p>

          {visible.length === 0 ? (
            <EmptyState title={t("org.noInactiveEmployees")} hint={t("org.noInactiveHint")} />
          ) : (
            <div aria-invalid={attempted && !chosen || undefined} className="flex flex-col gap-2 max-h-72 soul-scroll">
              {visible.map((e) => {
                const selected = chosen === e.id;
                return (
                  <div
                    key={e.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => setChosen(e.id)}
                    onKeyDown={(ev) => {
                      if (ev.key === "Enter" || ev.key === " ") {
                        ev.preventDefault();
                        setChosen(e.id);
                      }
                    }}
                    className="flex items-center gap-3 px-3 py-2.5 rounded-lg cursor-pointer transition-colors"
                    style={{
                      background: selected ? "var(--soul-primary-subtle)" : "var(--soul-surface)",
                      border: `1px solid ${selected ? "var(--soul-primary)" : "var(--soul-border)"}`,
                    }}
                  >
                    <Avatar name={pick(e.name, e.nameEn)} size={30} />
                    <span className="flex flex-col min-w-0 flex-1">
                      <span className="text-[12.5px] font-medium truncate-1">{pick(e.name, e.nameEn)}</span>
                      <span className="text-[10.5px] truncate-1" dir="ltr" style={{ color: "var(--soul-text-muted)" }}>
                        {e.email}
                      </span>
                    </span>
                    <Badge tone="DRAFT">{enumLabel("employeeStatus", "INACTIVE", locale)}</Badge>
                    {canViewProfile ? (
                      <Button
                        size="sm"
                        onClick={(ev) => {
                          ev.stopPropagation();
                          setProfile(e);
                        }}
                      >
                        {t("org.viewProfile")}
                      </Button>
                    ) : null}
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
    </Modal>
  );
}

function ProfileLine({ label, value, ltr }: { label: string; value: string | null | undefined; ltr?: boolean }) {
  return (
    <div className="flex items-baseline gap-2 py-0.5">
      <span style={{ color: "var(--soul-text-muted)" }}>{label}:</span>
      <span dir={ltr ? "ltr" : undefined} className="min-w-0 truncate">
        {value || "—"}
      </span>
    </div>
  );
}
