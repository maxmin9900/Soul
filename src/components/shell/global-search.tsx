"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useLocale } from "@/i18n/client";
import { globalSearch, type SearchHit } from "@/server/actions/search";
import { Badge } from "@/components/ui/kit";
import { SearchIcon } from "./icons";

const KIND_LABEL: Record<SearchHit["kind"], { fa: string; en: string }> = {
  position: { fa: "جایگاه", en: "Position" },
  employee: { fa: "کارمند", en: "Employee" },
  request: { fa: "درخواست جذب", en: "Hiring request" },
  candidate: { fa: "متقاضی", en: "Candidate" },
};

/** Top-bar search across positions, people, requests and candidates. */
export function GlobalSearch({ revision }: { revision: string }) {
  const lastRevision = useRef(revision);
  const { t, pick, locale } = useLocale();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<SearchHit[]>([]);
  const [busy, setBusy] = useState(false);
  const [page, setPage] = useState(0);
  const [more, setMore] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // Ctrl/⌘-K opens it from anywhere; Escape closes.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen(true);
      }
      if (e.key === "Escape") { setPage(0); setOpen(false); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  const term = query.trim();
  const tooShort = term.length < 2;

  // Debounced so typing does not fire a request per keystroke.
  useEffect(() => {
    if (!open || term.length < 2) return;
    if (lastRevision.current !== revision) {
      lastRevision.current = revision;
      setHits([]);
      if (page > 0) { setPage(0); return; }
    }
    let cancelled = false;
    const id = setTimeout(async () => {
      setBusy(true);
      try {
        const found = await globalSearch(term, page);
        if (!cancelled) {
          setHits(prev => page === 0 ? found : [...prev, ...found]);
          setMore(found.some(hit => found.filter(x => x.kind === hit.kind).length === 15));
        }
      } finally {
        if (!cancelled) setBusy(false);
      }
    }, 220);
    return () => {
      cancelled = true;
      clearTimeout(id);
    };
  }, [term, open, page, revision]);

  // Results for a term the user has since shortened are simply not shown,
  // rather than cleared from state inside the effect.
  const visible = tooShort ? [] : hits;

  const go = (hit: SearchHit) => {
    setOpen(false);
    setPage(0); setQuery("");
    router.push(hit.href);
  };

  return (
    <>
      <button
        type="button"
        aria-label={t("search")}
        onClick={() => setOpen(true)}
        className="search-trigger flex items-center gap-2 px-3 h-7 rounded-lg min-w-0 flex-1 max-w-xs transition-colors hover:bg-white/5"
        style={{ background: "var(--soul-surface)", border: "1px solid var(--soul-border)", color: "var(--soul-text-muted)" }}
      >
        <SearchIcon />
        <span className="text-xs truncate"><span className="short-hint">{t("search")}</span><span className="long-hint">{pick("جست‌وجوی افراد و جایگاه‌ها…","Search for people or positions…")}</span></span>
        <span className="flex-1" />
        <kbd className="hidden sm:inline whitespace-nowrap text-[10px] px-1 rounded" style={{ background: "var(--soul-border)", color: "var(--soul-text-muted)" }}>
          Ctrl K
        </kbd>
      </button>

      {open ? (
        <div
          className="fixed inset-0 z-[120] flex items-start justify-center pt-[min(10dvh,6rem)] px-4"
          style={{ background: "rgba(0,0,0,0.55)" }}
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) { setPage(0); setOpen(false); }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={t("search")}
            className="w-full max-h-[85dvh] max-w-lg rounded-xl overflow-hidden animate-fade-in flex flex-col"
            style={{ background: "var(--soul-card)", border: "1px solid var(--soul-border-strong)", boxShadow: "var(--soul-shadow)" }}
          >
            <div className="flex items-center gap-2.5 px-4 h-12 shrink-0" style={{ borderBottom: "1px solid var(--soul-border)" }}>
              <SearchIcon />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => { setPage(0); setHits([]); setMore(false); setQuery(e.target.value); }}
                placeholder={t("search")}
                className="bg-transparent border-0 outline-none text-[13px] min-w-0 flex-1"
                style={{ color: "var(--soul-text)" }}
              />
              {busy ? (
                <span className="text-[11px]" style={{ color: "var(--soul-text-muted)" }}>
                  …
                </span>
              ) : null}
            </div>

            <div className="max-h-[66dvh] min-h-0 soul-scroll">
              {tooShort ? (
                <p className="px-4 py-8 text-center text-[12px]" style={{ color: "var(--soul-text-muted)" }}>
                  {locale === "fa" ? "برای جستجو حداقل دو حرف بنویسید." : "Type at least two characters."}
                </p>
              ) : visible.length === 0 && !busy ? (
                <p className="px-4 py-8 text-center text-[12px]" style={{ color: "var(--soul-text-muted)" }}>
                  {t("noResults")}
                </p>
              ) : (
                visible.map((hit) => (
                  <button
                    key={`${hit.kind}-${hit.id}`}
                    type="button"
                    onClick={() => go(hit)}
                    className="w-full flex items-center gap-3 px-4 py-2.5 text-start transition-colors hover:bg-white/5"
                    style={{ borderBottom: "1px solid var(--soul-border)" }}
                  >
                    <span className="flex flex-col min-w-0 flex-1">
                      <span className="text-[12.5px] whitespace-normal break-words">{pick(hit.title, hit.titleEn)}</span>
                      <span className="text-[10.5px] whitespace-normal break-words" style={{ color: "var(--soul-text-muted)" }}>
                        {locale === "fa" ? KIND_LABEL[hit.kind].fa : KIND_LABEL[hit.kind].en} · {pick(hit.subtitle, hit.subtitleEn)}
                      </span>
                    </span>
                    {hit.badge ? <Badge tone="DRAFT">{hit.badge}</Badge> : null}
                  </button>
                ))
              )}
              {more && !tooShort && <button type="button" className="w-full p-3 text-xs text-primary" disabled={busy}
                onClick={() => { setBusy(true); setPage(i => i + 1); }}>
                {locale === "fa" ? "نمایش موارد بیشتر" : "Show more"}
              </button>}
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
