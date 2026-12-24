import { createContext, useContext, useState, useEffect, ReactNode } from 'react';

export type Theme = 'dark' | 'light';
export type Language = 'en' | 'fa';
export type WorkspaceId = 'org' | 'talent' | 'hr' | 'ess' | 'settings' | 'reports';
export type UserRole = 'CEO' | 'HR' | 'DeptManager' | 'Employee';

export interface CurrentUser {
  id: string;
  name: string;
  nameFa: string;
  role: UserRole;
  initials: string;
  deptId?: string; // relevant for DeptManager
  positionTitle: string;
  positionTitleFa: string;
}

const USERS: CurrentUser[] = [
  { id: 'u-ceo', name: 'Arash Karimi', nameFa: 'آرش کریمی', role: 'CEO', initials: 'AK', positionTitle: 'Chief Executive Officer', positionTitleFa: 'مدیرعامل' },
  { id: 'u-hr', name: 'Sara Nazari', nameFa: 'سارا نظری', role: 'HR', initials: 'SN', positionTitle: 'HR Director', positionTitleFa: 'مدیر منابع انسانی' },
  { id: 'u-dm', name: 'Sina Ahmadi', nameFa: 'سینا احمدی', role: 'DeptManager', initials: 'SA', deptId: 'dept-eng', positionTitle: 'CTO', positionTitleFa: 'مدیر فناوری' },
  { id: 'u-emp', name: 'Reza Moradi', nameFa: 'رضا مرادی', role: 'Employee', initials: 'RM', deptId: 'dept-eng', positionTitle: 'React Developer', positionTitleFa: 'توسعه‌دهنده React' },
];

interface AppContextValue {
  theme: Theme;
  setTheme: (t: Theme) => void;
  language: Language;
  setLanguage: (l: Language) => void;
  dir: 'ltr' | 'rtl';
  activeWorkspace: WorkspaceId;
  setActiveWorkspace: (w: WorkspaceId) => void;
  currentUser: CurrentUser;
  setCurrentUser: (u: CurrentUser) => void;
  allUsers: CurrentUser[];
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>('dark');
  const [language, setLanguage] = useState<Language>('en');
  const [activeWorkspace, setActiveWorkspace] = useState<WorkspaceId>('org');
  const [currentUser, setCurrentUser] = useState<CurrentUser>(USERS[0]);

  const dir = language === 'fa' ? 'rtl' : 'ltr';

  useEffect(() => {
    document.documentElement.classList.toggle('soul-light', theme === 'light');
  }, [theme]);

  useEffect(() => {
    document.documentElement.dir = dir;
    document.documentElement.lang = language;
  }, [dir, language]);

  return (
    <AppContext.Provider value={{ theme, setTheme, language, setLanguage, dir, activeWorkspace, setActiveWorkspace, currentUser, setCurrentUser, allUsers: USERS }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
