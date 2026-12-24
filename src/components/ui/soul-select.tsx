"use client";

import { createPortal } from "react-dom";
import { useLayoutEffect, useEffect, useId, useRef, useState } from "react";
import { useFieldError } from "./validated-form";
import { useLocale } from "@/i18n/client";
import { enumOptions, type EnumName } from "@/i18n/enums";
import { cn } from "@/lib/utils";
import { CheckIcon, ChevronDown } from "@/components/shell/icons";

export interface SelectOption {
  value: string;
  label: string;
  hint?: string;
  disabled?: boolean;
}

interface SoulSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  disabled?: boolean;
  error?: boolean;
  searchable?: boolean;
  loading?: boolean;
  size?: "sm" | "md";
  name?: string;
  required?: boolean;
  className?: string;
  ariaLabel?: string;
}

/**
 * The one select in the product. Options carry an internal value and an
 * already-localized label, so a raw enum never reaches the screen and the two
 * languages are never rendered together. Layout follows the document
 * direction, so it mirrors correctly in Persian.
 */
export function SoulSelect({
  value,
  onChange,
  options,
  placeholder,
  disabled,
  error,
  searchable,
  loading,
  size = "md",
  name,
  required,
  className,
  ariaLabel,
}: SoulSelectProps) {
  const { t } = useLocale();
  const { attrs, hint } = useFieldError(value ? undefined : name);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const popup = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const listId = useId();

  useLayoutEffect(() => {
    if (!open) return;
    const update = () => {
      const menu = popup.current, button = trigger.current;
      if (!button || !menu) return;
      const r = button.getBoundingClientRect();
      const vv = window.visualViewport;
      const x = vv?.offsetLeft ?? 0, y = vv?.offsetTop ?? 0;
      const w = vv?.width ?? window.innerWidth, h = vv?.height ?? window.innerHeight;
      const width = Math.min(w - 16, Math.max(r.width, Math.min(300, w - 16)));
      const left = document.dir === "rtl" ? r.right - width : r.left;
      const below = h + y - r.bottom - 12, above = r.top - y - 12;
      const up = below < Math.min(320, menu.scrollHeight) && above > below;
      const compact = Math.max(above, below) < 160;
      Object.assign(menu.style, {
        width: width + "px",
        left: Math.max(x + 8, Math.min(left, w + x - width - 8)) + "px",
        maxHeight: Math.max(60, Math.min(420, compact ? h - 16 : up ? above : below)) + "px",
      });
      const top = compact ? y + 8 : up ? r.top - menu.offsetHeight - 4 : r.bottom + 4;
      menu.style.top = Math.max(y + 8, Math.min(y + h - menu.offsetHeight - 8, top)) + "px";
    };
    update();
    const observer = new ResizeObserver(update);
    if (popup.current) observer.observe(popup.current);
    const vv = window.visualViewport;
    window.addEventListener("scroll", update, true);
    window.addEventListener("resize", update);
    vv?.addEventListener("resize", update);
    vv?.addEventListener("scroll", update);
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", update, true);
      window.removeEventListener("resize", update);
      vv?.removeEventListener("resize", update);
      vv?.removeEventListener("scroll", update);
    };
  }, [open, query]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (root.current && !root.current.contains(e.target as Node) && !popup.current?.contains(e.target as Node)) {
        setOpen(false);
        setQuery("");
      }
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  useEffect(() => {
    if (open && searchable) searchRef.current?.focus();
  }, [open, searchable]);

  const selected = options.find((o) => o.value === value);
  const visible =
    searchable && query.trim()
      ? options.filter((o) => o.label.toLowerCase().includes(query.trim().toLowerCase()))
      : options;

  useLayoutEffect(() => {
    if (!open) return;
    const list = popup.current?.querySelector("ul");
    const option = list?.children[active] as HTMLElement | undefined;
    if (!option || !list) return;
    const item = option.getBoundingClientRect(), box = list.getBoundingClientRect();
    if (item.top < box.top) list.scrollTop -= box.top - item.top;
    else if (item.bottom > box.bottom) list.scrollTop += item.bottom - box.bottom;
  }, [open, active]);

  const commit = (option: SelectOption) => {
    if (option.disabled) return;
    onChange(option.value);
    trigger.current?.focus({ preventScroll: true });
    setOpen(false);
    setQuery("");
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (disabled) return;
    if (open && (e.key === "Escape" || e.key === "Tab")) {
      e.stopPropagation();
      if (e.key === "Escape") e.preventDefault();
      trigger.current?.focus({ preventScroll: true });
      setQuery("");
      setOpen(false);
      return;
    }
    if (!open && (e.key === "Enter" || e.key === " " || e.key === "ArrowDown")) {
      e.preventDefault();
      setOpen(true);
      setActive(Math.max(0, visible.findIndex((o) => o.value === value)));
      return;
    }
    if (!open) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => Math.min(visible.length - 1, i + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(0, i - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (visible[active]) commit(visible[active]);
    }
  };

  const height = size === "sm" ? 30 : 34;
  const fontSize = size === "sm" ? 12 : 13;

  return (
    <div ref={root} className={cn("relative w-full", className)}>
      {/* A hidden native field keeps these usable inside plain <form> submits. */}
      {name ? <input type="hidden" disabled={disabled} name={name} value={value} required={required} /> : null}

      <button
        ref={trigger}
        type="button"
        disabled={disabled}
        {...attrs}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-label={ariaLabel}
        onClick={() => { setActive(Math.max(0, options.findIndex(o => o.value === value))); setQuery(""); setOpen(!open); }}
        onKeyDown={onKeyDown}
        className="w-full flex items-center gap-2 rounded-lg transition-colors text-start"
        style={{
          height,
          padding: "0 10px",
          fontSize,
          background: "var(--soul-surface)",
          border: `1px solid ${error ? "var(--soul-error)" : open ? "var(--soul-primary)" : "var(--soul-border)"}`,
          color: selected ? "var(--soul-text)" : "var(--soul-text-muted)",
          cursor: disabled ? "not-allowed" : "pointer",
          opacity: disabled ? 0.5 : 1,
          boxShadow: open ? "0 0 0 3px color-mix(in srgb, var(--soul-primary) 18%, transparent)" : undefined,
        }}
      >
        <span className="flex-1 truncate">{selected?.label ?? (value || placeholder || "—")}</span>
        {loading ? (
          <span style={{ color: "var(--soul-text-muted)" }}>…</span>
        ) : (
          <ChevronDown
            style={{
              color: "var(--soul-text-muted)",
              transform: open ? "rotate(180deg)" : undefined,
              transition: "transform .15s",
              flexShrink: 0,
            }}
          />
        )}
      </button>
      {hint}

      {open ? createPortal(
        <div ref={popup} data-soul-menu=""
          onMouseDown={e => e.stopPropagation()}
          className="fixed z-[240] overflow-hidden flex flex-col"
          style={{
            maxHeight: 420,
            background: "var(--soul-card)",
            border: "1px solid var(--soul-border-strong)",
            borderRadius: "var(--soul-radius-lg)",
            boxShadow: "var(--soul-shadow)",
          }}
        >
          {searchable ? (
            <div className="p-2" style={{ borderBottom: "1px solid var(--soul-border)" }}>
              <input
                ref={searchRef}
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActive(0);
                }}
                onKeyDown={onKeyDown}
                placeholder={t("search")}
                className="soul-input"
                style={{ height: 28, fontSize: 12 }}
              />
            </div>
          ) : null}

          <ul id={listId} role="listbox" className="soul-scroll min-h-0 p-1 overscroll-contain">
            {visible.length === 0 ? (
              <li className="px-3 py-3 text-center text-[12px]" style={{ color: "var(--soul-text-muted)" }}>
                {t("noResults")}
              </li>
            ) : (
              visible.map((option, i) => {
                const isSelected = option.value === value;
                const isActive = i === active;
                return (
                  <li key={option.value} role="option" aria-selected={isSelected}>
                    <button
                      type="button"
                      disabled={option.disabled}
                      onMouseMove={() => setActive(i)}
                      onClick={() => commit(option)}
                      className="w-full flex items-center gap-2 rounded-lg text-start transition-colors"
                      style={{
                        padding: "7px 10px",
                        fontSize,
                        fontWeight: isSelected ? 500 : 400,
                        background: isSelected
                          ? "color-mix(in srgb, var(--soul-primary) 14%, transparent)"
                          : isActive
                            ? "var(--soul-surface-hover)"
                            : "transparent",
                        color: option.disabled
                          ? "var(--soul-text-muted)"
                          : isSelected
                            ? "var(--soul-primary-hover)"
                            : "var(--soul-text)",
                        cursor: option.disabled ? "not-allowed" : "pointer",
                        opacity: option.disabled ? 0.45 : 1,
                      }}
                    >
                      <span className="flex-1 min-w-0">
                        <span className="block whitespace-normal break-words">{option.label}</span>
                        {option.hint ? (
                          <span className="block whitespace-normal break-words text-[10.5px]" style={{ color: "var(--soul-text-muted)" }}>
                            {option.hint}
                          </span>
                        ) : null}
                      </span>
                      {isSelected ? <CheckIcon style={{ color: "var(--soul-primary-hover)", flexShrink: 0 }} /> : null}
                    </button>
                  </li>
                );
              })
            )}
          </ul>
        </div>, document.body
      ) : null}
    </div>
  );
}

/** Convenience wrapper for the common case: a select over one internal enum. */
export function EnumSelect({
  enumName,
  only,
  ...rest
}: Omit<SoulSelectProps, "options"> & { enumName: EnumName; only?: string[] }) {
  const { locale } = useLocale();
  const options = enumOptions(enumName, locale).filter((o) => !only || only.includes(o.value));
  return <SoulSelect {...rest} options={options} />;
}

/**
 * Uncontrolled variant for plain `<form>` submits: it owns its value and
 * mirrors it into a hidden input under `name`, the way a native select would.
 */
export function FormSelect({
  name,
  defaultValue = "",
  options,
  onValueChange,
  ...rest
}: Omit<SoulSelectProps, "value" | "onChange"> & {
  name: string;
  defaultValue?: string;
  options: SelectOption[];
  onValueChange?: (value: string) => void;
}) {
  const [value, setValue] = useState(defaultValue);
  return (
    <SoulSelect
      {...rest}
      name={name}
      options={options}
      value={value}
      onChange={(v) => {
        setValue(v);
        onValueChange?.(v);
      }}
    />
  );
}

/** Uncontrolled enum select — the most common form field in the product. */
export function FormEnumSelect({
  enumName,
  only,
  ...rest
}: Omit<SoulSelectProps, "value" | "onChange" | "options"> & {
  name: string;
  defaultValue?: string;
  enumName: EnumName;
  only?: string[];
  onValueChange?: (value: string) => void;
}) {
  const { locale } = useLocale();
  const options = enumOptions(enumName, locale).filter((o) => !only || only.includes(o.value));
  return <FormSelect {...rest} options={options} />;
}
