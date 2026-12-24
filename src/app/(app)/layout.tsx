import { getSession } from "@/server/auth";
import { notificationFeed } from "@/server/queries/notifications";
import { AppShell } from "@/components/shell/app-shell";
import { LocaleProvider } from "@/i18n/client";
import { getLocale } from "@/i18n/server";
import { visibleWorkspaces } from "@/lib/permissions";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await getSession();
  // The index is public. Each private page checks requireSession before loading its data.
  if (!user) return children;

  const locale = await getLocale();

  const notifications = await notificationFeed(user);

  return (
    <LocaleProvider locale={locale}>
      <AppShell
        user={user}
        workspaces={visibleWorkspaces(user.role)}
        key={user.userId} initialFeed={notifications}
      >
        {children}
      </AppShell>
    </LocaleProvider>
  );
}
