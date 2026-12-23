import { lazy, Suspense, useState } from 'react';
import { USER_PROFILES, type NavTab, type UserProfile } from './data/mockData';
import { AdminDashboard } from './Features/screens/AdminDashboard';
import Finance from './Features/screens/Finance';
import Livecalls from './Features/screens/Livecalls';
import PayoutsDue from './Features/screens/PayoutsDue';
import Ranking from './Features/screens/Ranking';
import Quotations from './Features/screens/Quotations';
import PlatformSettings from './Features/screens/PlatformSettings';
import UserListScreen from './features/screens/Userlist';

const Level = lazy(() => import('./Features/screens/Level'));
const AstrologerAlert = lazy(() => import('./Features/screens/Astrologeralert'));
const AstrologerDetails = lazy(() => import('./Features/screens/AstrologerDetails'));
const UserDetailScreen = lazy(() => import('./Features/screens/Userdetails'));

type AppScreen = 'dashboard' | 'monitor' | 'finance' | 'payouts' | 'ranking' | 'alerts' | 'levels' | 'astrologers' | 'users' | 'user-details' | 'quotations' | 'settings';
type FinanceTab = 'Overview' | 'Payouts' | 'GST';

export function App({ onLogout }: { onLogout: () => void }) {
  const [screen, setScreen] = useState<AppScreen>('monitor');
  const [financeTab, setFinanceTab] = useState<FinanceTab>('Overview');
  const [selectedUser, setSelectedUser] = useState<UserProfile | null>(null);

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
    } else if (tab === 'users') {
      setScreen('users');
    } else if (tab === 'quotations' || tab === 'settings') {
      setScreen(tab);
    }
  };

  const showUserDetails = (user: UserProfile) => {
    setSelectedUser(user);
    setScreen('user-details');
  };

  const backToUsers = () => {
    setSelectedUser(null);
    setScreen('users');
  };

  if (screen === 'user-details' && selectedUser) {
    return (
      <Suspense fallback={null}>
        <UserDetailScreen
          user={selectedUser}
          onNavigate={navigate}
          onBack={backToUsers}
          onLogout={onLogout}
        />
      </Suspense>
    );
  }

  if (screen === 'astrologers') {
    return (
      <Suspense fallback={null}>
        <AstrologerDetails onNavigate={navigate} onLogout={onLogout} />
      </Suspense>
    );
  }

  if (screen === 'levels') {
    return (
      <Suspense fallback={null}>
        <Level onNavigate={navigate} onLogout={onLogout} />
      </Suspense>
    );
  }

  const screenContent = screen === 'finance'
    ? (
      <Finance
        activeTab={financeTab}
        onLogout={onLogout}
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
          onLogout={onLogout}
          onBack={() => {
            setScreen('finance');
            setFinanceTab('Overview');
          }}
        />
      )
      : screen === 'quotations'
        ? <Quotations onBack={() => setScreen('dashboard')} onLogout={onLogout} />
        : screen === 'settings'
          ? <PlatformSettings onBack={() => setScreen('dashboard')} onLogout={onLogout} />
          : screen === 'users' || screen === 'user-details'
            ? (
              <UserListScreen
                users={USER_PROFILES}
                onLogout={onLogout}
                onViewUser={showUserDetails}
              />
            )
      : null;

  if (screen === 'ranking') {
    return <Ranking onNavigate={navigate} onLogout={onLogout} />;
  }

  if (screen === 'alerts') {
    return (
      <Suspense fallback={null}>
        <AstrologerAlert onNavigate={navigate} onLogout={onLogout} />
      </Suspense>
    );
  }

  if (screen === 'monitor') {
    return <Livecalls onNavigate={navigate} onLogout={onLogout} />;
  }

  return (
    <AdminDashboard
      activeNav={screen === 'dashboard'
        ? 'dashboard'
        : screen === 'finance' || screen === 'payouts'
          ? 'finance'
          : screen === 'user-details'
            ? 'users'
            : screen}
      onNavigate={navigate}
      onLogout={onLogout}
    >
      {screenContent}
    </AdminDashboard>
  );
}

export default App;
