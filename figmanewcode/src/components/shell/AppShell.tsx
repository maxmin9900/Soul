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

const SIDEBAR_W = 224;
const RAIL_W = 56;
const TRANSITION = 'width 0.22s cubic-bezier(0.4,0,0.2,1), min-width 0.22s cubic-bezier(0.4,0,0.2,1)';
const FADE = 'opacity 0.15s ease, transform 0.15s ease';

export function AppShell({ children }: AppShellProps) {
  const { language, theme, setTheme, activeWorkspace, setActiveWorkspace, currentUser, setCurrentUser, allUsers } = useApp();
  const t = useT(language);
  const fa = language === 'fa';
  const dir = fa ? 'rtl' : 'ltr';

  const [collapsed, setCollapsed] = useState(false);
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

  // Chevron direction: points inward when expanded, outward when collapsed
  // LTR: expanded = left-pointing (←), collapsed = right-pointing (→)
  // RTL: expanded = right-pointing (→), collapsed = left-pointing (←)
  const chevronExpanded = dir === 'ltr' ? 'rotate(180deg)' : 'rotate(0deg)';
  const chevronCollapsed = dir === 'ltr' ? 'rotate(0deg)' : 'rotate(180deg)';

  return (
    <div
      className="flex h-full overflow-hidden"
      style={{ background: 'var(--soul-bg)', color: 'var(--soul-text)', direction: dir }}
    >
      {/* Sidebar */}
      <aside
        style={{
          background: 'var(--soul-sidebar)',
          borderInlineEnd: '1px solid var(--soul-border)',
          width: collapsed ? RAIL_W : SIDEBAR_W,
          minWidth: collapsed ? RAIL_W : SIDEBAR_W,
          transition: TRANSITION,
          display: 'flex',
          flexDirection: 'column',
          flexShrink: 0,
          height: '100%',
          position: 'relative',
          zIndex: 20,
          overflow: 'visible',
        }}
      >
        {/* Logo row */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            padding: collapsed ? '14px 0' : '14px 16px',
            borderBottom: '1px solid var(--soul-border)',
            justifyContent: collapsed ? 'center' : 'flex-start',
            transition: 'padding 0.22s cubic-bezier(0.4,0,0.2,1)',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              width: 28, height: 28, borderRadius: 8, flexShrink: 0,
              background: 'var(--soul-primary)', fontSize: 11,
              fontWeight: 700, color: '#fff', letterSpacing: '0.05em',
            }}
          >
            SOUL
          </div>
          <span
            style={{
              fontWeight: 600, fontSize: 14, color: 'var(--soul-text)',
              letterSpacing: '0.02em', whiteSpace: 'nowrap',
              opacity: collapsed ? 0 : 1,
              transform: collapsed ? 'translateX(-4px)' : 'translateX(0)',
              transition: FADE,
              pointerEvents: 'none',
              overflow: 'hidden',
              maxWidth: collapsed ? 0 : 120,
            }}
          >
            {fa ? 'soul' : 'Soul'}
          </span>
        </div>

        {/* Workspace nav */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2, padding: collapsed ? '8px 0' : 8, flex: 1, transition: 'padding 0.22s cubic-bezier(0.4,0,0.2,1)', overflowX: 'hidden' }}>
          {/* Section label */}
          <p
            style={{
              padding: collapsed ? 0 : '4px 8px 4px',
              fontSize: 10, fontWeight: 500, textTransform: 'uppercase',
              letterSpacing: '0.08em', color: 'var(--soul-text-muted)',
              whiteSpace: 'nowrap', opacity: collapsed ? 0 : 1,
              maxHeight: collapsed ? 0 : 24, overflow: 'hidden',
              transition: 'opacity 0.15s ease, max-height 0.2s ease, padding 0.2s ease',
            }}
          >
            {fa ? 'فضاهای کاری' : 'Workspaces'}
          </p>

          {workspaces.map(ws => {
            const active = activeWorkspace === ws.id;
            return (
              <button
                key={ws.id}
                onClick={() => setActiveWorkspace(ws.id)}
                title={collapsed ? (fa ? ws.labelFa : ws.label) : undefined}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: collapsed ? '9px 0' : '8px 10px',
                  justifyContent: collapsed ? 'center' : 'flex-start',
                  borderRadius: 8,
                  width: '100%',
                  border: 'none',
                  cursor: 'pointer',
                  background: active ? 'var(--soul-primary-subtle)' : 'transparent',
                  color: active ? 'var(--soul-primary-hover)' : 'var(--soul-text-secondary)',
                  fontWeight: active ? 500 : 400,
                  fontSize: 13,
                  textAlign: dir === 'rtl' ? 'right' : 'left',
                  transition: 'background 0.15s, color 0.15s, padding 0.22s cubic-bezier(0.4,0,0.2,1)',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  position: 'relative',
                }}
              >
                {/* Active indicator bar */}
                {active && (
                  <span
                    style={{
                      position: 'absolute',
                      [dir === 'rtl' ? 'right' : 'left']: 0,
                      top: '20%', bottom: '20%',
                      width: 3, borderRadius: 2,
                      background: 'var(--soul-primary)',
                    }}
                  />
                )}
                <span style={{ flexShrink: 0, display: 'flex', alignItems: 'center', color: active ? 'var(--soul-primary)' : 'var(--soul-text-muted)' }}>
                  <WorkspaceIcon id={ws.id} />
                </span>
                <span
                  style={{
                    opacity: collapsed ? 0 : 1,
                    maxWidth: collapsed ? 0 : 160,
                    overflow: 'hidden',
                    transition: FADE,
                    pointerEvents: 'none',
                  }}
                >
                  {fa ? ws.labelFa : ws.label}
                </span>
              </button>
            );
          })}
        </div>

        {/* Bottom controls */}
        <div
          style={{
            padding: collapsed ? '12px 0' : 12,
            display: 'flex', flexDirection: 'column', gap: 4,
            borderTop: '1px solid var(--soul-border)',
            transition: 'padding 0.22s cubic-bezier(0.4,0,0.2,1)',
            overflow: 'hidden',
          }}
        >
          {/* Theme toggle */}
          <button
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            title={collapsed ? (theme === 'dark' ? (fa ? 'پوسته روشن' : 'Light mode') : (fa ? 'پوسته تاریک' : 'Dark mode')) : undefined}
            style={{
              display: 'flex', alignItems: 'center',
              gap: 8,
              padding: collapsed ? '8px 0' : '8px 10px',
              justifyContent: collapsed ? 'center' : 'flex-start',
              borderRadius: 8, border: 'none', cursor: 'pointer',
              width: '100%', background: 'transparent',
              color: 'var(--soul-text-secondary)', fontSize: 12,
              transition: 'background 0.15s, padding 0.22s cubic-bezier(0.4,0,0.2,1)',
              whiteSpace: 'nowrap', overflow: 'hidden',
            }}
          >
            <span style={{ flexShrink: 0, display: 'flex', alignItems: 'center' }}>
              {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
            </span>
            <span style={{ opacity: collapsed ? 0 : 1, maxWidth: collapsed ? 0 : 140, overflow: 'hidden', transition: FADE, pointerEvents: 'none' }}>
              {theme === 'dark' ? (fa ? 'پوسته روشن' : 'Light mode') : (fa ? 'پوسته تاریک' : 'Dark mode')}
            </span>
          </button>

          {/* User profile / role switcher */}
          <div style={{ position: 'relative' }}>
            <button
              onClick={() => setRoleSwitcherOpen(v => !v)}
              title={collapsed ? (fa ? currentUser.nameFa : currentUser.name) : undefined}
              style={{
                display: 'flex', alignItems: 'center',
                gap: 8,
                padding: collapsed ? '6px 0' : '6px 10px',
                justifyContent: collapsed ? 'center' : 'flex-start',
                borderRadius: 8, width: '100%', cursor: 'pointer',
                background: roleSwitcherOpen ? 'var(--soul-primary-subtle)' : 'var(--soul-surface)',
                border: `1px solid ${roleSwitcherOpen ? 'var(--soul-primary)' : 'transparent'}`,
                transition: 'background 0.15s, padding 0.22s cubic-bezier(0.4,0,0.2,1)',
                overflow: 'hidden', whiteSpace: 'nowrap',
              }}
            >
              <div style={{
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                width: 28, height: 28, borderRadius: '50%',
                background: 'var(--soul-primary)', color: '#fff',
                fontSize: 11, fontWeight: 600, flexShrink: 0,
              }}>
                {currentUser.initials}
              </div>
              <div style={{
                display: 'flex', flexDirection: 'column', flex: 1, minWidth: 0,
                textAlign: dir === 'rtl' ? 'right' : 'left',
                opacity: collapsed ? 0 : 1, maxWidth: collapsed ? 0 : 140,
                overflow: 'hidden', transition: FADE, pointerEvents: 'none',
              }}>
                <span style={{ fontSize: 12, fontWeight: 500, color: 'var(--soul-text)', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {fa ? currentUser.nameFa : currentUser.name}
                </span>
                <span style={{ fontSize: 10, color: 'var(--soul-text-muted)', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {fa ? currentUser.positionTitleFa : currentUser.positionTitle}
                </span>
              </div>
              <svg
                width="10" height="10" viewBox="0 0 24 24" fill="none"
                stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"
                style={{
                  color: 'var(--soul-text-muted)', flexShrink: 0,
                  transform: roleSwitcherOpen ? 'rotate(180deg)' : 'none',
                  transition: 'transform 0.2s',
                  opacity: collapsed ? 0 : 1,
                  maxWidth: collapsed ? 0 : 16,
                  overflow: 'hidden',
                  pointerEvents: 'none',
                }}
              >
                <path d="M6 9l6 6 6-6" />
              </svg>
            </button>

            {roleSwitcherOpen && (
              <div
                className="animate-fade-in"
                style={{
                  position: 'absolute', bottom: '100%', marginBottom: 4,
                  [dir === 'rtl' ? 'right' : 'left']: 0,
                  width: SIDEBAR_W - 24,
                  borderRadius: 12, overflow: 'hidden', zIndex: 50,
                  background: 'var(--soul-card)',
                  border: '1px solid var(--soul-border-strong)',
                  boxShadow: 'var(--soul-shadow)',
                }}
              >
                <p style={{ padding: '8px 12px', fontSize: 9, fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--soul-text-muted)', borderBottom: '1px solid var(--soul-border)' }}>
                  {fa ? 'تغییر نقش' : 'Switch Role'}
                </p>
                {allUsers.map(u => (
                  <button
                    key={u.id}
                    onClick={() => { setCurrentUser(u); setRoleSwitcherOpen(false); }}
                    style={{
                      display: 'flex', alignItems: 'center', gap: 8,
                      padding: '8px 12px', width: '100%', border: 'none',
                      cursor: 'pointer', textAlign: dir === 'rtl' ? 'right' : 'left',
                      background: currentUser.id === u.id ? 'var(--soul-primary-subtle)' : 'transparent',
                      transition: 'background 0.1s',
                    }}
                  >
                    <div style={{
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      width: 24, height: 24, borderRadius: '50%', color: '#fff',
                      fontWeight: 600, fontSize: 9, flexShrink: 0,
                      background: currentUser.id === u.id ? 'var(--soul-primary)' : 'var(--soul-text-muted)',
                    }}>
                      {u.initials}
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minWidth: 0 }}>
                      <span style={{ fontSize: 12, fontWeight: 500, color: currentUser.id === u.id ? 'var(--soul-primary)' : 'var(--soul-text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {fa ? u.nameFa : u.name}
                      </span>
                      <span style={{ fontSize: 9, color: 'var(--soul-text-muted)' }}>{u.role}</span>
                    </div>
                    {currentUser.id === u.id && <span style={{ fontSize: 10, color: 'var(--soul-primary)' }}>✓</span>}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Collapse toggle — centered on the border line */}
        <button
          onClick={() => setCollapsed(c => !c)}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          style={{
            position: 'absolute',
            top: '50%',
            transform: 'translateY(-50%)',
            [dir === 'rtl' ? 'left' : 'right']: -14,
            width: 28,
            height: 28,
            borderRadius: '50%',
            border: '1px solid var(--soul-border)',
            background: 'var(--soul-card)',
            boxShadow: '0 2px 8px rgba(0,0,0,0.22)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            zIndex: 30,
            color: 'var(--soul-text-muted)',
            transition: 'background 0.15s, color 0.15s, box-shadow 0.15s, border-color 0.15s',
          }}
          onMouseEnter={e => {
            const b = e.currentTarget as HTMLButtonElement;
            b.style.background = 'var(--soul-primary)';
            b.style.color = '#fff';
            b.style.borderColor = 'var(--soul-primary)';
            b.style.boxShadow = '0 2px 12px rgba(0,0,0,0.30)';
          }}
          onMouseLeave={e => {
            const b = e.currentTarget as HTMLButtonElement;
            b.style.background = 'var(--soul-card)';
            b.style.color = 'var(--soul-text-muted)';
            b.style.borderColor = 'var(--soul-border)';
            b.style.boxShadow = '0 2px 8px rgba(0,0,0,0.22)';
          }}
        >
          <svg
            width="11" height="11" viewBox="0 0 24 24"
            fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"
            style={{
              transform: collapsed ? chevronCollapsed : chevronExpanded,
              transition: 'transform 0.22s cubic-bezier(0.4,0,0.2,1)',
            }}
          >
            <path d="M15 18l-6-6 6-6" />
          </svg>
        </button>
      </aside>

      {/* Main area */}
      <div
        style={{
          display: 'flex', flexDirection: 'column', flex: 1,
          minWidth: 0, height: '100%', overflow: 'hidden',
        }}
      >
        {/* Top bar */}
        <header
          style={{
            display: 'flex', alignItems: 'center', gap: 12,
            padding: '0 20px', height: 48, flexShrink: 0,
            background: 'var(--soul-elevated)',
            borderBottom: '1px solid var(--soul-border)',
          }}
        >
          {/* Search */}
          <div
            style={{
              display: 'flex', alignItems: 'center', gap: 8,
              padding: '0 12px', height: 28, borderRadius: 8,
              flex: 1, maxWidth: 280,
              background: 'var(--soul-surface)',
              border: '1px solid var(--soul-border)',
            }}
          >
            <SearchIcon />
            <span style={{ fontSize: 12, color: 'var(--soul-text-muted)' }}>{t('search')}</span>
          </div>

          <div style={{ flex: 1 }} />

          {/* Notifications */}
          <button
            onClick={() => setNotifOpen(!notifOpen)}
            style={{
              position: 'relative', display: 'flex', alignItems: 'center',
              justifyContent: 'center', width: 28, height: 28, borderRadius: 8,
              border: 'none', cursor: 'pointer',
              color: 'var(--soul-text-secondary)', background: 'transparent',
            }}
          >
            <BellIcon />
            <span style={{
              position: 'absolute', top: 2, right: 2,
              width: 6, height: 6, borderRadius: '50%',
              background: 'var(--soul-primary)',
            }} />
          </button>

          {/* Settings */}
          <button
            onClick={() => setSettingsOpen(!settingsOpen)}
            style={{
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              width: 28, height: 28, borderRadius: 8, border: 'none', cursor: 'pointer',
              color: 'var(--soul-text-secondary)', background: 'transparent',
            }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="3" />
              <path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z" />
            </svg>
          </button>
        </header>

        {/* Workspace content */}
        <main style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
          {children}
        </main>
      </div>

      {/* Notifications panel */}
      {notifOpen && (
        <div
          className="animate-fade-in"
          style={{
            position: 'fixed', top: 56, insetInlineEnd: 16,
            width: 288, borderRadius: 12, zIndex: 50, overflow: 'hidden',
            background: 'var(--soul-card)',
            border: '1px solid var(--soul-border)',
            boxShadow: 'var(--soul-shadow)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 16px', borderBottom: '1px solid var(--soul-border)' }}>
            <span style={{ fontSize: 13, fontWeight: 600 }}>{t('notifications')}</span>
            <button onClick={() => setNotifOpen(false)} style={{ color: 'var(--soul-text-muted)', background: 'none', border: 'none', cursor: 'pointer', fontSize: 16, lineHeight: 1 }}>×</button>
          </div>
          {[
            { text: fa ? 'مدیر مالی درخواست HR-024 را تایید کرد' : 'CFO approved HR-024 request', time: '2m ago' },
            { text: fa ? '۲۳ رزومه برای مدیر بازاریابی دریافت شد' : '23 resumes received for Marketing Director', time: '1h ago' },
            { text: fa ? 'مصاحبه مهدی زمانی تایید شد' : 'Mehdi Zamani interview completed — Pass', time: '3h ago' },
          ].map((n, i) => (
            <div key={i} style={{ padding: '10px 16px', fontSize: 12, borderBottom: '1px solid var(--soul-border)' }}>
              <p style={{ color: 'var(--soul-text)' }}>{n.text}</p>
              <p style={{ marginTop: 2, color: 'var(--soul-text-muted)' }}>{n.time}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
