"use client";

import Link from "next/link";
import { useEffect } from "react";

/**
 * The last line of defence. Next's own fallback is an untranslated
 * "a server error occurred", which tells the reader nothing and does not match
 * the product. This keeps the person inside Soul, in their own language,
 * with a way out.
 *
 * It cannot use the locale provider: an error thrown while the layout renders
 * takes that provider with it, so both languages are shown together.
 */
export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("soul:app-error", error.digest ?? "", error.message);
  }, [error]);

  return (
    <div className="flex-1 flex items-center justify-center p-6" style={{ background: "var(--soul-bg)", color: "var(--soul-text)" }}>
      <div className="soul-card p-6 w-full max-w-sm flex flex-col items-center gap-3 text-center">
        <span
          className="w-11 h-11 rounded-full flex items-center justify-center text-[18px]"
          style={{ background: "rgba(239,68,68,0.12)", color: "#f87171" }}
        >
          !
        </span>
        <div>
          <p className="text-[14px] font-semibold">این صفحه باز نشد</p>
          <p className="text-[12.5px] mt-0.5" dir="ltr" style={{ color: "var(--soul-text-muted)" }}>
            This page could not be opened
          </p>
        </div>
        <p className="text-[12px] leading-6" style={{ color: "var(--soul-text-secondary)" }}>
          خطایی رخ داد. دوباره تلاش کنید؛ اگر باز هم تکرار شد، کد زیر را به پشتیبانی بدهید.
        </p>
        {error.digest ? (
          <code className="text-[11px] px-2 py-1 rounded" dir="ltr" style={{ background: "var(--soul-surface)", color: "var(--soul-text-muted)" }}>
            {error.digest}
          </code>
        ) : null}
        <div className="flex items-center gap-2 mt-1">
          <button type="button" onClick={reset} className="soul-btn soul-btn-primary h-8 px-4 text-[12.5px]">
            تلاش دوباره
          </button>
          <Link href="/" className="soul-btn soul-btn-ghost h-8 px-4 text-[12.5px]">
            بازگشت به خانه
          </Link>
        </div>
      </div>
    </div>
  );
}
