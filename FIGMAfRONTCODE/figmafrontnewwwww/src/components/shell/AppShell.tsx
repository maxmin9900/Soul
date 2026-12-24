import { useState, ReactNode } from 'react';
import { useApp } from '../../context/AppContext';
import { useT } from '../../i18n/translations';

const WorkspaceIcon = ({ id }: { id: string }) => {
  if (id === 'org') return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <rect x="8" y="2" width="8" height="6" rx="1" />
      <rect x="1" y="16" width="6" height="6" rx="1" />
      <rect x="9" y="16" width="6" height="6" rx="1" />
      <rect x="17" y="16" width="6" height="6" rx="1" />
      <path d="M4 16V13a1 1 0 011-1h14a1 1 0 011 1v3" />
      <path d="M12 8v4" />
    </svg>
  );
  if (id === 'talent') return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 00-3-3.87" />
      <path d="M16 3.13a4 4 0 010 7.75" />
    </svg>
  );
  if (id === 'hr') return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 11l3 3L22 4" />
      <path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11" />
    </svg>
  );
  if (id === 'ess') return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  );
  if (id === 'reports') return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <line x1="18" y1="20" x2="18" y2="10" />
      <line x1="12" y1="20" x2="12" y2="4" />
      <line x1="6" y1="20" x2="6" y2="14" />
    </svg>
  );
  if (id === 'settings') return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z" />
    </svg>
  );
  return null;
};

const BellIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9" />
    <path d="M13.73 21a2 2 0 01-3.46 0" />
  </svg>
);

const SearchIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="11" cy="11" r="8" />
    <path d="M21 21l-4.35-4.35" />
  </svg>
);

const SunIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="5" />
    <path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" />
  </svg>
);

const MoonIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z" />
  </svg>
);

interface AppShellProps {
  children: ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  const { language, setLanguage, theme, setTheme, activeWorkspace, setActiveWorkspace, currentUser, setCurrentUser, allUsers } = useApp();
  const t = useT(language);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [roleSwitcherOpen, setRoleSwitcherOpen] = useState(false);

  const workspaces = [
    { id: 'org' as const, label: t('organization'), labelFa: 'سازمان' },
    { id: 'talent' as const, label: t('talentAcquisition'), labelFa: 'جذب نیرو' },
    { id: 'hr' as const, label: 'HR Operations', labelFa: 'عملیات منابع انسانی' },
    { id: 'ess' as const, label: 'Self-Service', labelFa: 'سلف‌سرویس' },
    { id: 'reports' as const, label: 'Reports', labelFa: 'گزارش‌ها' },
    { id: 'settings' as const, label: 'Settings', labelFa: 'تنظیمات' },
  ];

  return (
    <div
      className="flex h-full overflow-hidden"
      style={{ background: 'var(--soul-bg)', color: 'var(--soul-text)' }}
    >
      {/* Sidebar */}
      <aside
        className="soul-sidebar flex flex-col shrink-0 w-56 h-full z-20"
        style={{ background: 'var(--soul-sidebar)', borderInlineEnd: '1px solid var(--soul-border)' }}
      >
        {/* Logo */}
        <div className="flex items-center gap-2.5 px-4 py-4" style={{ borderBottom: '1px solid var(--soul-border)' }}>
          <div
            className="flex items-center justify-center w-7 h-7 rounded-lg font-bold text-xs text-white"
            style={{ background: 'var(--soul-primary)', fontSize: '11px', letterSpacing: '0.05em' }}
          >
            SOUL
          </div>
          <span className="font-semibold text-sm" style={{ color: 'var(--soul-text)', letterSpacing: '0.02em' }}>
            {language === 'fa' ? 'soul' : 'Soul'}
          </span>
        </div>

        {/* Workspace Nav */}
        <div className="flex flex-col gap-0.5 p-2 flex-1">
          <p className="px-2 py-1.5 text-xs font-medium uppercase tracking-wider" style={{ color: 'var(--soul-text-muted)', fontSize: '10px' }}>
            {language === 'fa' ? 'فضاهای کاری' : 'Workspaces'}
          </p>
          {workspaces.map(ws => (
            <button
              key={ws.id}
              onClick={() => setActiveWorkspace(ws.id)}
              className="flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-sm transition-all w-full text-start"
              style={{
                background: activeWorkspace === ws.id ? 'var(--soul-primary-subtle)' : 'transparent',
                color: activeWorkspace === ws.id ? 'var(--soul-primary-hover)' : 'var(--soul-text-secondary)',
                fontWeight: activeWorkspace === ws.id ? '500' : '400',
              }}
            >
              <WorkspaceIcon id={ws.id} />
              <span>{language === 'fa' ? ws.labelFa : ws.label}</span>
            </button>
          ))}
        </div>

        {/* Bottom controls */}
        <div className="p-3 flex flex-col gap-1" style={{ borderTop: '1px solid var(--soul-border)' }}>
          {/* Language toggle */}
          <button
            onClick={() => setLanguage(language === 'en' ? 'fa' : 'en')}
            className="flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs w-full transition-colors"
            style={{ color: 'var(--soul-text-secondary)', background: 'transparent' }}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <path d="M2 12h20M12 2a15.3 15.3 0 014 10 15.3 15.3 0 01-4 10 15.3 15.3 0 01-4-10 15.3 15.3 0 014-10z" />
            </svg>
            <span>{language === 'en' ? 'فارسی' : 'English'}</span>
          </button>

          {/* Theme toggle */}
          <button
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            className="flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs w-full transition-colors"
            style={{ color: 'var(--soul-text-secondary)', background: 'transparent' }}
          >
            {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
            <span>{theme === 'dark' ? (language === 'fa' ? 'پوسته روشن' : 'Light mode') : (language === 'fa' ? 'پوسته تاریک' : 'Dark mode')}</span>
          </button>

          {/* User profile / role switcher */}
          <div className="relative mt-1">
            <button
              onClick={() => setRoleSwitcherOpen(v => !v)}
              className="flex items-center gap-2 px-2.5 py-2 rounded-lg w-full transition-colors"
              style={{ background: roleSwitcherOpen ? 'var(--soul-primary-subtle)' : 'var(--soul-surface)', border: `1px solid ${roleSwitcherOpen ? 'var(--soul-primary)' : 'transparent'}` }}
            >
              <div className="flex items-center justify-center w-7 h-7 rounded-full text-white text-xs font-semibold shrink-0" style={{ background: 'var(--soul-primary)' }}>
                {currentUser.initials}
              </div>
              <div className="flex flex-col overflow-hidden flex-1 text-start">
                <span className="text-xs font-medium truncate" style={{ color: 'var(--soul-text)' }}>
                  {language === 'fa' ? currentUser.nameFa : currentUser.name}
                </span>
                <span className="text-xs truncate" style={{ color: 'var(--soul-text-muted)', fontSize: '10px' }}>
                  {language === 'fa' ? currentUser.positionTitleFa : currentUser.positionTitle}
                </span>
              </div>
              <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" style={{ color: 'var(--soul-text-muted)', flexShrink: 0, transform: roleSwitcherOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }}>
                <path d="M6 9l6 6 6-6" />
              </svg>
            </button>
            {roleSwitcherOpen && (
              <div className="absolute bottom-full mb-1 start-0 end-0 rounded-xl overflow-hidden z-50 animate-fade-in" style={{ background: 'var(--soul-card)', border: '1px solid var(--soul-border-strong)', boxShadow: 'var(--soul-shadow)' }}>
                <p className="px-3 py-2 text-xs font-medium uppercase tracking-wider" style={{ color: 'var(--soul-text-muted)', fontSize: '9px', borderBottom: '1px solid var(--soul-border)' }}>
                  {language === 'fa' ? 'تغییر نقش' : 'Switch Role'}
                </p>
                {allUsers.map(u => (
                  <button key={u.id} onClick={() => { setCurrentUser(u); setRoleSwitcherOpen(false); }}
                    className="flex items-center gap-2 px-3 py-2.5 w-full text-start transition-colors"
                    style={{ background: currentUser.id === u.id ? 'var(--soul-primary-subtle)' : 'transparent' }}>
                    <div className="flex items-center justify-center w-6 h-6 rounded-full text-white font-semibold shrink-0" style={{ background: currentUser.id === u.id ? 'var(--soul-primary)' : 'var(--soul-text-muted)', fontSize: '9px' }}>
                      {u.initials}
                    </div>
                    <div className="flex flex-col flex-1 min-w-0">
                      <span className="text-xs font-medium truncate" style={{ color: currentUser.id === u.id ? 'var(--soul-primary)' : 'var(--soul-text)' }}>
                        {language === 'fa' ? u.nameFa : u.name}
                      </span>
                      <span style={{ fontSize: '9px', color: 'var(--soul-text-muted)' }}>{u.role}</span>
                    </div>
                    {currentUser.id === u.id && <span style={{ fontSize: '10px', color: 'var(--soul-primary)' }}>✓</span>}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </aside>

      {/* Main area */}
      <div className="flex flex-col flex-1 min-w-0 h-full overflow-hidden">
        {/* Top bar */}
        <header
          className="flex items-center gap-3 px-5 h-12 shrink-0"
          style={{ background: 'var(--soul-elevated)', borderBottom: '1px solid var(--soul-border)' }}
        >
          {/* Search */}
          <div
            className="flex items-center gap-2 px-3 h-7 rounded-lg flex-1 max-w-xs"
            style={{ background: 'var(--soul-surface)', border: '1px solid var(--soul-border)' }}
          >
            <SearchIcon />
            <span className="text-xs" style={{ color: 'var(--soul-text-muted)' }}>{t('search')}</span>
          </div>

          <div className="flex-1" />

          {/* Notifications */}
          <button
            onClick={() => setNotifOpen(!notifOpen)}
            className="relative flex items-center justify-center w-7 h-7 rounded-lg transition-colors"
            style={{ color: 'var(--soul-text-secondary)', background: 'transparent' }}
          >
            <BellIcon />
            <span
              className="absolute top-0.5 end-0.5 w-1.5 h-1.5 rounded-full"
              style={{ background: 'var(--soul-primary)' }}
            />
          </button>

          {/* Settings */}
          <button
            onClick={() => setSettingsOpen(!settingsOpen)}
            className="flex items-center justify-center w-7 h-7 rounded-lg transition-colors"
            style={{ color: 'var(--soul-text-secondary)', background: 'transparent' }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="3" />
              <path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z" />
            </svg>
          </button>
        </header>

        {/* Workspace content */}
        <main className="flex-1 overflow-hidden flex flex-col">
          {children}
        </main>
      </div>

      {/* Notifications panel */}
      {notifOpen && (
        <div
          className="fixed top-12 end-4 w-72 rounded-xl z-50 animate-fade-in overflow-hidden"
          style={{ background: 'var(--soul-card)', border: '1px solid var(--soul-border)', boxShadow: 'var(--soul-shadow)' }}
        >
          <div className="flex items-center justify-between px-4 py-3" style={{ borderBottom: '1px solid var(--soul-border)' }}>
            <span className="text-sm font-semibold">{t('notifications')}</span>
            <button onClick={() => setNotifOpen(false)} style={{ color: 'var(--soul-text-muted)' }}>×</button>
          </div>
          {[
            { text: language === 'fa' ? 'مدیر مالی درخواست HR-024 را تایید کرد' : 'CFO approved HR-024 request', time: '2m ago' },
            { text: language === 'fa' ? '۲۳ رزومه برای مدیر بازاریابی دریافت شد' : '23 resumes received for Marketing Director', time: '1h ago' },
            { text: language === 'fa' ? 'مصاحبه مهدی زمانی تایید شد' : 'Mehdi Zamani interview completed — Pass', time: '3h ago' },
          ].map((n, i) => (
            <div key={i} className="px-4 py-3 text-xs" style={{ color: 'var(--soul-text-secondary)', borderBottom: '1px solid var(--soul-border)' }}>
              <p style={{ color: 'var(--soul-text)' }}>{n.text}</p>
              <p className="mt-1" style={{ color: 'var(--soul-text-muted)' }}>{n.time}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
