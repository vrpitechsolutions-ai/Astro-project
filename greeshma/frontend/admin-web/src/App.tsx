import { lazy, Suspense, useState } from 'react';
import type { NavTab } from './data/mockData';
import { AdminDashboard } from './features/screens/AdminDashboard';
import Finance from './features/screens/Finance';
import Livecalls from './features/screens/Livecalls';
import PayoutsDue from './features/screens/PayoutsDue';
import Ranking from './features/screens/Ranking';

const Levels = lazy(() => import('./features/screens/Levels'));

type AppScreen = 'dashboard' | 'monitor' | 'finance' | 'payouts' | 'ranking';
type FinanceTab = 'Overview' | 'Payouts' | 'GST';

export function App() {
  const [screen, setScreen] = useState<AppScreen>('dashboard');
  const [financeTab, setFinanceTab] = useState<FinanceTab>('Overview');

  if (window.location.pathname === '/levels') {
    return (
      <Suspense fallback={null}>
        <Levels />
      </Suspense>
    );
  }

  const navigate = (tab: NavTab) => {
    if (tab === 'dashboard') {
      setScreen('dashboard');
    } else if (tab === 'monitor') {
      setScreen('monitor');
    } else if (tab === 'finance') {
      setScreen('finance');
      setFinanceTab('Overview');
    } else if (tab === 'rankings') {
      setScreen('ranking');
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

  if (screen === 'ranking') {
    return <Ranking onNavigate={navigate} />;
  }

  if (screen === 'monitor') {
    return <Livecalls onNavigate={navigate} />;
  }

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
