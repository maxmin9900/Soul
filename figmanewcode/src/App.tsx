import { AppProvider, useApp } from './context/AppContext';
import { DataProvider } from './context/DataContext';
import { AppShell } from './components/shell/AppShell';
import { OrgWorkspace } from './workspaces/OrgWorkspace';
import TalentWorkspace from './workspaces/TalentWorkspace';
import HRWorkspace from './workspaces/HRWorkspace';
import ESSWorkspace from './workspaces/ESSWorkspace';
import SettingsWorkspace from './workspaces/SettingsWorkspace';
import ReportsWorkspace from './workspaces/ReportsWorkspace';

function WorkspaceRouter() {
  const { activeWorkspace } = useApp();
  if (activeWorkspace === 'org') return <OrgWorkspace />;
  if (activeWorkspace === 'talent') return <TalentWorkspace />;
  if (activeWorkspace === 'hr') return <HRWorkspace />;
  if (activeWorkspace === 'ess') return <ESSWorkspace />;
  if (activeWorkspace === 'settings') return <SettingsWorkspace />;
  if (activeWorkspace === 'reports') return <ReportsWorkspace />;
  return null;
}

export default function App() {
  return (
    <AppProvider>
      <DataProvider>
        <AppShell>
          <WorkspaceRouter />
        </AppShell>
      </DataProvider>
    </AppProvider>
  );
}
