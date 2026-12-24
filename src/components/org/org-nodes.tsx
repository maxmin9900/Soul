"use client";

import type { OrgDepartment, OrgPosition, OrgTeam } from "@/server/queries/org";
import { useLocale } from "@/i18n/client";
import { Avatar } from "@/components/ui/kit";
import { ChevronDown, EditIcon, MoreIcon, PlusIcon, TrashIcon } from "@/components/shell/icons";
import { cn } from "@/lib/utils";

export const NODE_WIDTH = 268;

const STATUS_DOT: Record<string, string> = { FILLED: "dot-filled", HIRING: "dot-hiring", VACANT: "dot-vacant" };
const STATUS_RAIL: Record<string, string> = { FILLED: "node-filled", HIRING: "node-hiring", VACANT: "node-vacant" };

/* ─────────────── Position row ─────────────── */

export function PositionRow({
  position,
  eyebrow,
  onOpen,
  onMenu,
  highlighted,
  matched,
}: {
  position: OrgPosition;
  eyebrow?: string;
  onOpen: (p: OrgPosition) => void;
  onMenu: (p: OrgPosition, anchor: HTMLElement) => void;
  highlighted?: boolean;
  /** True when this row satisfies the current search. */
  matched?: boolean;
}) {
  const { pick, t } = useLocale();
  const filled = position.status === "FILLED" && position.employee;

  return (
    <div
      className={cn(
        "flex items-center gap-2.5 px-2.5 py-2 rounded-lg cursor-pointer transition-colors",
        STATUS_RAIL[position.status],
      )}
      style={{
        background: matched
          ? "rgba(245,158,11,0.16)"
          : highlighted
            ? "var(--soul-primary-subtle)"
            : "var(--soul-surface)",
        outline: matched
          ? "1px solid var(--soul-hiring)"
          : highlighted
            ? "1px solid var(--soul-primary)"
            : undefined,
      }}
      onClick={() => onOpen(position)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onOpen(position);
        }
      }}
    >
      {filled ? (
        <Avatar name={pick(position.employee!.name, position.employee!.nameEn)} size={26} />
      ) : (
        <span
          className="inline-flex items-center justify-center rounded-full shrink-0"
          style={{
            width: 26,
            height: 26,
            border: `1.5px dashed ${position.status === "HIRING" ? "var(--soul-hiring)" : "var(--soul-vacant)"}`,
            color: position.status === "HIRING" ? "var(--soul-hiring)" : "var(--soul-vacant)",
            fontSize: 11,
          }}
        >
          {position.status === "HIRING" ? "…" : "+"}
        </span>
      )}

      <span className="flex flex-col min-w-0 flex-1 gap-0.5">
        {eyebrow ? (
          <span className="uppercase tracking-wider" style={{ fontSize: 8.5, color: "var(--soul-text-muted)" }}>
            {eyebrow}
          </span>
        ) : null}
        <span className="text-[11.5px] font-medium truncate-1">{pick(position.title, position.titleEn)}</span>
        <span className="text-[10px] truncate-1" style={{ color: "var(--soul-text-muted)" }}>
          {filled
            ? pick(position.employee!.name, position.employee!.nameEn)
            : position.status === "HIRING"
              ? `${t("status.HIRING")}…`
              : t("status.VACANT")}
        </span>
      </span>

      <span className={cn("status-dot", STATUS_DOT[position.status])} />

      <button
        type="button"
        aria-label={t("actions")}
        className="p-1 rounded hover:bg-white/10 shrink-0"
        style={{ color: "var(--soul-text-muted)" }}
        onClick={(e) => {
          e.stopPropagation();
          onMenu(position, e.currentTarget);
        }}
      >
        <MoreIcon />
      </button>
    </div>
  );
}

/* ─────────────── CEO ─────────────── */

export function CeoCard({ ceo, onOpen }: { ceo: OrgPosition; onOpen: (p: OrgPosition) => void }) {
  const { pick, t } = useLocale();
  return (
    <button
      type="button"
      onClick={() => onOpen(ceo)}
      className="flex items-center gap-3 px-4 py-3 rounded-xl text-start transition-transform hover:-translate-y-0.5"
      style={{
        width: NODE_WIDTH,
        background: "linear-gradient(120deg, #83143d 0%, #c81048 100%)",
        boxShadow: "0 8px 30px -10px rgba(131,20,61,0.35)",
      }}
    >
      <Avatar
        name={ceo.employee ? pick(ceo.employee.name, ceo.employee.nameEn) : "?"}
        size={34}
        color="rgba(255,255,255,0.22)"
      />
      <span className="flex flex-col min-w-0">
        <span className="uppercase tracking-wider" style={{ fontSize: 8.5, color: "rgba(255,255,255,0.75)" }}>
          {t("role.CEO")}
        </span>
        <span className="text-[13px] font-semibold text-white truncate-1">{pick(ceo.title, ceo.titleEn)}</span>
        <span className="text-[11px] truncate-1" style={{ color: "rgba(255,255,255,0.8)" }}>
          {ceo.employee ? pick(ceo.employee.name, ceo.employee.nameEn) : t("org.noEmployee")}
        </span>
      </span>
    </button>
  );
}

/* ─────────────── Department ─────────────── */

export function DepartmentCard({
  dept,
  collapsed,
  canManage,
  onToggle,
  onEdit,
  onDelete,
  onAddTeam,
  onOpenPosition,
  onPositionMenu,
  selectedPositionId,
  highlightIds,
}: {
  dept: OrgDepartment;
  collapsed: boolean;
  canManage: boolean;
  onToggle: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onAddTeam: () => void;
  onOpenPosition: (p: OrgPosition) => void;
  onPositionMenu: (p: OrgPosition, anchor: HTMLElement) => void;
  selectedPositionId: string | null;
  highlightIds: Set<string> | null;
}) {
  const { pick, t, num } = useLocale();
  const headName = dept.head?.employee ? pick(dept.head.employee.name, dept.head.employee.nameEn) : null;

  return (
    <div
      className="soul-card overflow-hidden"
      style={{ width: NODE_WIDTH, borderTop: `2px solid ${dept.color}` }}
    >
      <div className="px-3 pt-2.5 pb-2">
        <div className="flex items-start gap-2">
          <span
            className="inline-flex items-center justify-center rounded-lg shrink-0 mt-0.5"
            style={{ width: 24, height: 24, background: `${dept.color}22`, color: dept.color }}
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
              <path d="M3 21h18M5 21V7l7-4 7 4v14M9 21v-5h6v5" />
            </svg>
          </span>
          <span className="flex flex-col min-w-0 flex-1">
            <span className="uppercase tracking-wider" style={{ fontSize: 8.5, color: dept.color }}>
              {t("org.department")}
            </span>
            <span className="text-[13px] font-semibold truncate-1">{pick(dept.name, dept.nameEn)}</span>
            {headName ? (
              <span className="text-[10px] truncate-1" style={{ color: "var(--soul-text-muted)" }}>
                {headName}
              </span>
            ) : null}
          </span>
          <span className="flex items-center gap-0.5 shrink-0">
            {canManage ? (
              <>
                <IconBtn label={t("edit")} onClick={onEdit}>
                  <EditIcon />
                </IconBtn>
                <IconBtn label={t("delete")} onClick={onDelete} danger>
                  <TrashIcon />
                </IconBtn>
              </>
            ) : null}
            <IconBtn label={collapsed ? t("next") : t("back")} onClick={onToggle}>
              <ChevronDown style={{ transform: collapsed ? "rotate(-90deg)" : undefined, transition: "transform .2s" }} />
            </IconBtn>
          </span>
        </div>

        <div className="flex items-center gap-2 flex-wrap mt-2 text-[10px]" style={{ color: "var(--soul-text-muted)" }}>
          <span>
            <b style={{ color: "var(--soul-text-secondary)" }}>{num(dept.teams.length)}</b> {t("org.teams")}
          </span>
          <span style={{ color: "var(--soul-filled)" }}>
            <b>{num(`${dept.stats.filled}/${dept.stats.total}`)}</b> {t("org.filled")}
          </span>
          {dept.stats.vacant > 0 ? (
            <span style={{ color: "var(--soul-vacant)" }}>
              <b>{num(dept.stats.vacant)}</b> {t("org.vacant")}
            </span>
          ) : null}
          {dept.stats.hiring > 0 ? (
            <span style={{ color: "var(--soul-hiring)" }}>
              <b>{num(dept.stats.hiring)}</b> {t("org.hiring")}
            </span>
          ) : null}
        </div>
      </div>

      {dept.head ? (
        <div className="px-2.5 pb-2.5 pt-1" style={{ borderTop: "1px solid var(--soul-border)" }}>
          <p className="uppercase tracking-wider mb-1.5 mt-1.5" style={{ fontSize: 8.5, color: "var(--soul-text-muted)" }}>
            {t("org.departmentHead")}
          </p>
          <PositionRow
            position={dept.head}
            onOpen={onOpenPosition}
            onMenu={onPositionMenu}
            highlighted={selectedPositionId === dept.head.id}
            matched={highlightIds?.has(dept.head.id)}
          />
        </div>
      ) : null}

      {canManage ? (
        <button
          type="button"
          onClick={onAddTeam}
          className="w-full flex items-center justify-center gap-1.5 py-2 text-[11px] transition-colors hover:bg-white/5"
          style={{ borderTop: "1px solid var(--soul-border)", color: "var(--soul-text-secondary)" }}
        >
          <PlusIcon /> {t("org.addTeam")}
        </button>
      ) : null}
    </div>
  );
}

/* ─────────────── Team ─────────────── */

export function TeamCard({
  team,
  color,
  canManage,
  onEdit,
  onDelete,
  onAddPosition,
  onOpenPosition,
  onPositionMenu,
  selectedPositionId,
  highlightIds,
}: {
  team: OrgTeam;
  color: string;
  canManage: boolean;
  onEdit: () => void;
  onDelete: () => void;
  onAddPosition: () => void;
  onOpenPosition: (p: OrgPosition) => void;
  onPositionMenu: (p: OrgPosition, anchor: HTMLElement) => void;
  selectedPositionId: string | null;
  highlightIds: Set<string> | null;
}) {
  const { pick, t, num } = useLocale();
  const all = [...(team.lead ? [team.lead] : []), ...team.positions];
  const filled = all.filter((p) => p.status === "FILLED").length;

  return (
    <div className="soul-card overflow-hidden" style={{ width: NODE_WIDTH }}>
      <div className="flex items-center gap-2 px-3 py-2.5">
        <span
          className="uppercase tracking-wider px-1.5 py-0.5 rounded shrink-0"
          style={{ fontSize: 8, background: `${color}22`, color }}
        >
          {t("org.team")}
        </span>
        <span className="flex flex-col min-w-0 flex-1">
          <span className="text-[12.5px] font-semibold truncate-1">{pick(team.name, team.nameEn)}</span>
          <span className="text-[10px]" style={{ color: "var(--soul-text-muted)" }}>
            {num(`${filled}/${all.length}`)} {t("org.members")}
          </span>
        </span>
        {canManage ? (
          <span className="flex items-center gap-0.5 shrink-0">
            <IconBtn label={t("edit")} onClick={onEdit}>
              <EditIcon />
            </IconBtn>
            <IconBtn label={t("delete")} onClick={onDelete} danger>
              <TrashIcon />
            </IconBtn>
          </span>
        ) : null}
      </div>

      <div className="px-2.5 pb-2.5 flex flex-col gap-1.5" style={{ borderTop: "1px solid var(--soul-border)" }}>
        {team.lead ? (
          <>
            <p className="uppercase tracking-wider mt-2 mb-0.5" style={{ fontSize: 8.5, color: "var(--soul-text-muted)" }}>
              {t("org.teamLead")}
            </p>
            <PositionRow
              position={team.lead}
              onOpen={onOpenPosition}
              onMenu={onPositionMenu}
              highlighted={selectedPositionId === team.lead.id}
              matched={highlightIds?.has(team.lead.id)}
            />
          </>
        ) : null}

        {team.positions.length > 0 ? <div className="h-1" /> : null}
        {team.positions.map((p) => (
          <PositionRow
            key={p.id}
            position={p}
            onOpen={onOpenPosition}
            onMenu={onPositionMenu}
            highlighted={selectedPositionId === p.id}
            matched={highlightIds?.has(p.id)}
          />
        ))}
      </div>

      {canManage ? (
        <button
          type="button"
          onClick={onAddPosition}
          className="w-full flex items-center justify-center gap-1.5 py-2 text-[11px] transition-colors hover:bg-white/5"
          style={{ borderTop: "1px solid var(--soul-border)", color: "var(--soul-text-secondary)" }}
        >
          <PlusIcon /> {t("org.addPosition")}
        </button>
      ) : null}
    </div>
  );
}

function IconBtn({
  children,
  label,
  onClick,
  danger,
}: {
  children: React.ReactNode;
  label: string;
  onClick: () => void;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      className="p-1 rounded hover:bg-white/10 transition-colors"
      style={{ color: danger ? "#f87171" : "var(--soul-text-muted)" }}
    >
      {children}
    </button>
  );
}
