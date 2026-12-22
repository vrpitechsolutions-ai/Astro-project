import { lazy, Suspense, useState } from 'react';
import type { NavTab } from './data/mockData';
import { AdminDashboard } from './Features/screens/AdminDashboard';
import Finance from './Features/screens/Finance';
import Livecalls from './Features/screens/Livecalls';
import PayoutsDue from './Features/screens/PayoutsDue';
import Ranking from './Features/screens/Ranking';
import Quotations from './Features/screens/Quotations';
import PlatformSettings from './Features/screens/PlatformSettings';

const Level = lazy(() => import('./Features/screens/Level'));
const AstrologerAlert = lazy(() => import('./Features/screens/Astrologeralert'));
const AstrologerDetails = lazy(() => import('./Features/screens/AstrologerDetails'));

type AppScreen = 'dashboard' | 'monitor' | 'finance' | 'payouts' | 'ranking' | 'alerts' | 'levels' | 'astrologers' | 'quotations' | 'settings';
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
    } else if (tab === 'quotations' || tab === 'settings') {
      setScreen(tab);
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
      : screen === 'quotations'
        ? <Quotations onBack={() => setScreen('dashboard')} />
        : screen === 'settings'
          ? <PlatformSettings onBack={() => setScreen('dashboard')} />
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
      activeNav={screen === 'dashboard'
        ? 'dashboard'
        : screen === 'finance' || screen === 'payouts'
          ? 'finance'
          : screen}
      onNavigate={navigate}
    >
      {screenContent}
    </AdminDashboard>
  );
}

export default App;
