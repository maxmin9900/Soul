import { notFound } from "next/navigation";
import { getBoardByToken } from "@/server/queries/ess";
import { EssWorkspace } from "@/components/ess/ess-workspace";
import { LocaleProvider } from "@/i18n/client";
import { getLocale } from "@/i18n/server";

/**
 * The unique, per-candidate profile link issued when the contract closes.
 * It is intentionally outside the authenticated shell: the new hire has no
 * account yet, and the token binds the page to one (candidate, position) pair.
 */
export default async function WelcomePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const board = await getBoardByToken(token);
  if (!board) notFound();

  const locale = await getLocale();
  return (
    <LocaleProvider locale={locale}>
      <div className="h-full flex flex-col" style={{ background: "var(--soul-bg)", color: "var(--soul-text)" }}>
        <header
          className="flex items-center gap-2.5 px-5 h-12 shrink-0"
          style={{ background: "var(--soul-elevated)", borderBottom: "1px solid var(--soul-border)" }}
        >
          <span
            className="flex items-center justify-center w-7 h-7 rounded-lg font-bold text-white"
            style={{ background: "var(--soul-primary)", fontSize: 10, letterSpacing: "0.05em" }}
          >
            SOUL
          </span>
          <span className="text-[13px] font-semibold">Soul</span>
        </header>
        <main className="flex-1 min-h-0 flex flex-col">
          <EssWorkspace board={board} token={token} />
        </main>
      </div>
    </LocaleProvider>
  );
}
