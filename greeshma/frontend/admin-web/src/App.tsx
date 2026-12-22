import { useState } from 'react';
import type { NavTab } from './data/mockData';
import { AdminDashboard } from './features/screens/AdminDashboard';
import Finance from './features/screens/Finance';
import PayoutsDue from './features/screens/PayoutsDue';

type AppScreen = 'dashboard' | 'finance' | 'payouts';
type FinanceTab = 'Overview' | 'Payouts' | 'GST';

export function App() {
  const [screen, setScreen] = useState<AppScreen>('dashboard');
  const [financeTab, setFinanceTab] = useState<FinanceTab>('Overview');

  const navigate = (tab: NavTab) => {
    if (tab === 'dashboard') {
      setScreen('dashboard');
    } else if (tab === 'finance') {
      setScreen('finance');
      setFinanceTab('Overview');
    }
  };

  const screenContent = screen === 'finance'
    ? (
      <Finance
        activeTab={financeTab}
        onTabChange={(tab) => {
          if (tab === 'Payouts') {
            setFinanceTab(tab);
            setScreen('payouts');
            return;
          }
          setFinanceTab(tab);
        }}
      />
    )
    : screen === 'payouts'
      ? (
        <PayoutsDue
          onBack={() => {
            setScreen('finance');
            setFinanceTab('Overview');
          }}
        />
      )
      : null;

  return (
    <AdminDashboard
      activeNav={screen === 'dashboard' ? 'dashboard' : 'finance'}
      onNavigate={navigate}
    >
      {screenContent}
    </AdminDashboard>
  );
}

export default App;
