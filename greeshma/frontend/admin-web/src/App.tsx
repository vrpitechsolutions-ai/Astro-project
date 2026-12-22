import { lazy, Suspense, useState } from 'react';
import type { NavTab } from './data/mockData';
import { AdminDashboard } from './features/screens/AdminDashboard';
import Finance from './features/screens/Finance';
import Livecalls from './features/screens/Livecalls';
import PayoutsDue from './features/screens/PayoutsDue';
import Ranking from './features/screens/Ranking';

const Level = lazy(() => import('./features/screens/Level'));
const AstrologerAlert = lazy(() => import('./features/screens/Astrologeralert'));
const AstrologerDetails = lazy(() => import('./features/screens/AstrologerDetails'));

type AppScreen = 'dashboard' | 'monitor' | 'finance' | 'payouts' | 'ranking' | 'alerts' | 'levels' | 'astrologers';
type FinanceTab = 'Overview' | 'Payouts' | 'GST';

export function App() {
  const [screen, setScreen] = useState<AppScreen>(() =>
    window.location.pathname === '/levels' ? 'levels' : 'dashboard',
  );
  const [financeTab, setFinanceTab] = useState<FinanceTab>('Overview');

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
    } else if (tab === 'alerts') {
      setScreen('alerts');
    } else if (tab === 'levels') {
      setScreen('levels');
    } else if (tab === 'astrologers') {
      setScreen('astrologers');
    }
  };

  if (screen === 'astrologers') {
    return (
      <Suspense fallback={null}>
        <AstrologerDetails onNavigate={navigate} />
      </Suspense>
    );
  }

  if (screen === 'levels') {
    return (
      <Suspense fallback={null}>
        <Level onNavigate={navigate} />
      </Suspense>
    );
  }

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

  if (screen === 'alerts') {
    return (
      <Suspense fallback={null}>
        <AstrologerAlert onNavigate={navigate} />
      </Suspense>
    );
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
