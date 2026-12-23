import { lazy, Suspense, useState } from 'react';
import {
  RATING_DROP_ASTROLOGERS,
  USER_PROFILES,
  type NavTab,
  type UserProfile,
} from './data/mockData';
import { AdminDashboard } from './features/screens/AdminDashboard';
import Finance from './features/screens/Finance';
import Livecalls from './features/screens/Livecalls';
import PayoutsDue from './features/screens/PayoutsDue';
import Ranking from './features/screens/Ranking';
import Quotations from './features/screens/Quotations';
import PlatformSettings from './features/screens/PlatformSettings';
import UserListScreen from './features/screens/Userlist';
import Astrologers from './features/Astrologers-Page/Screens/Astrologers';
import { ApplicantReviewPage } from './features/screens/ApplicantReviewPage';
import { Sidebar } from './features/components/Sidebar';

const Level = lazy(() => import('./features/screens/Level'));
const AstrologerAlert = lazy(() => import('./features/screens/Astrologeralert'));
const AstrologerDetails = lazy(() => import('./features/screens/AstrologerDetails'));
const UserDetailScreen = lazy(() => import('./features/screens/Userdetails'));

type AppScreen = 'dashboard' | 'monitor' | 'finance' | 'payouts' | 'ranking' | 'alerts' | 'levels' | 'astrologers' | 'detail-astrologer' | 'applicant-review' | 'users' | 'user-details' | 'quotations' | 'settings';
type FinanceTab = 'Overview' | 'Payouts' | 'GST';

export function App({ onLogout }: { onLogout: () => void }) {
  const [screen, setScreen] = useState<AppScreen>('monitor');
  const [financeTab, setFinanceTab] = useState<FinanceTab>('Overview');
  const [selectedUser, setSelectedUser] = useState<UserProfile | null>(USER_PROFILES[0] ?? null);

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
    } else if (tab === 'detail-astrologer') {
      setScreen('detail-astrologer');
    } else if (tab === 'applicant-review') {
      setScreen('applicant-review');
    } else if (tab === 'users') {
      setScreen('users');
    } else if (tab === 'user-details') {
      setScreen('user-details');
    } else if (tab === 'quotations' || tab === 'settings') {
      setScreen(tab);
    }
  };

  const showUserDetails = (user: UserProfile) => {
    setSelectedUser(user);
    setScreen('user-details');
  };

  if (screen === 'user-details' && selectedUser) {
    return (
      <Suspense fallback={null}>
        <UserDetailScreen
          user={selectedUser}
          onNavigate={navigate}
          onLogout={onLogout}
        />
      </Suspense>
    );
  }

  if (screen === 'astrologers') {
    return (
      <div className="web-shell">
        <Sidebar
          liveCount={86}
          flaggedCount={RATING_DROP_ASTROLOGERS.length}
          activeTab="astrologers"
          onNavigate={navigate}
        />
        <div className="web-workspace">
          <Astrologers />
        </div>
      </div>
    );
  }

  if (screen === 'detail-astrologer') {
    return (
      <Suspense fallback={null}>
        <AstrologerDetails onNavigate={navigate} onLogout={onLogout} />
      </Suspense>
    );
  }

  if (screen === 'applicant-review') {
    return (
      <div className="web-shell">
        <Sidebar
          liveCount={86}
          flaggedCount={RATING_DROP_ASTROLOGERS.length}
          activeTab="applicant-review"
          onNavigate={navigate}
        />
        <div className="web-workspace">
          {/* TODO: pass the applicant chosen on the Astrologers screen instead of the mock id. */}
          <ApplicantReviewPage
            applicantId="APP-1024"
            sidebarWidth={0}
            onBack={() => setScreen('astrologers')}
            onLogout={onLogout}
          />
        </div>
      </div>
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
            ? 'user-details'
            : screen}
      onNavigate={navigate}
      onLogout={onLogout}
    >
      {screenContent}
    </AdminDashboard>
  );
}

export default App;
