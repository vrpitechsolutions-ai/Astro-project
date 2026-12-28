import { lazy, Suspense, useEffect, useState } from 'react';
import { adminApi } from './api/adminApi';
import type { NavTab, UserProfile } from './data/mockData';
import { AdminDashboard } from './features/screens/AdminDashboard';
import Finance from './features/screens/Finance';
import Livecalls from './features/screens/Livecalls';

import Ranking from './features/screens/Ranking';
import Quotations from './features/screens/Quotations';
import PlatformSettings from './features/screens/PlatformSettings';
import UserListScreen from './features/screens/Userlist';
import Astrologers from './features/Astrologers-Page/Screens/Astrologers';
import type { Astrologer } from './features/Astrologers-Page/types/astrologer';
import { ApplicantReviewPage } from './features/screens/ApplicantReviewPage';
import { Sidebar } from './features/components/Sidebar';

const Level = lazy(() => import('./features/screens/Level'));
const AstrologerAlert = lazy(() => import('./features/screens/Astrologeralert'));
const AstrologerDetails = lazy(() => import('./features/screens/AstrologerDetails'));
const UserDetailScreen = lazy(() => import('./features/screens/Userdetails'));

type AppScreen = 'dashboard' | 'monitor' | 'finance' | 'ranking' | 'alerts' | 'levels' | 'astrologers' | 'detail-astrologer' | 'astrologer-details' | 'applicant-review' | 'users' | 'user-details' | 'quotations' | 'settings';
type FinanceTab = 'Overview' | 'Payouts' | 'GST';

export function App({ onLogout }: { onLogout: () => void }) {
  const [screen, setScreen] = useState<AppScreen>('monitor');
  const [financeTab, setFinanceTab] = useState<FinanceTab>('Overview');
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [selectedUser, setSelectedUser] = useState<UserProfile | null>(null);
  const [selectedAstrologer, setSelectedAstrologer] = useState<Astrologer | null>(null);
  const [selectedApplicantId, setSelectedApplicantId] = useState<string>('APP-1024');
  const [liveCount, setLiveCount] = useState(0);
  const [flaggedCount, setFlaggedCount] = useState(0);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const [userResult, monitor, alerts] = await Promise.all([
          adminApi.users(),
          adminApi.liveMonitor(),
          adminApi.alerts(),
        ]);
        if (cancelled) return;

        setUsers(userResult.items.map(toUserProfile));
        setLiveCount(monitor.totalLiveCalls);
        setFlaggedCount(alerts.total);
      } catch (err) {
        if (!cancelled) {
          setLoadError(err instanceof Error ? err.message : 'Failed to load admin data.');
          setUsers([]);
          setLiveCount(0);
          setFlaggedCount(0);
        }
      }
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  if (loadError) {
    return <p role="alert">{loadError}</p>;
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

  const showUserDetails = async (user: UserProfile) => {
    try {
      const detail = await adminApi.user(user.id);
      setSelectedUser(toUserProfile(detail));
    } catch {
      setSelectedUser(user);
    }
    setScreen('user-details');
  };

  const addUser = async (input: { name: string; mobile: string; city?: string }) => {
    const result = await adminApi.createUser(input);
    setUsers((current) => [toUserProfile(result.data), ...current]);
  };

  const showAstrologerDetails = (astrologer: Astrologer) => {
    setSelectedAstrologer(astrologer);
    setScreen('astrologer-details');
  };

  const openApplicantReview = (applicantId: string) => {
    setSelectedApplicantId(applicantId);
    setScreen('applicant-review');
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

  if (screen === 'astrologer-details' && selectedAstrologer) {
    return (
      <Suspense fallback={null}>
        <AstrologerDetails
          astrologer={selectedAstrologer}
          onNavigate={navigate}
          onLogout={onLogout}
          onAstrologerUpdated={setSelectedAstrologer}
        />
      </Suspense>
    );
  }

  if (screen === 'astrologers' || screen === 'detail-astrologer') {
    return (
      <div className="web-shell">
        <Sidebar
          liveCount={liveCount}
          flaggedCount={flaggedCount}
          activeTab={screen === 'detail-astrologer' ? 'astrologers' : screen}
          onNavigate={navigate}
        />
        <div className="web-workspace">
          <Astrologers
            onLogout={onLogout}
            onSelectAstrologer={showAstrologerDetails}
            onOpenApplicantReview={openApplicantReview}
          />
        </div>
      </div>
    );
  }

  if (screen === 'applicant-review') {
    return (
      <div className="web-shell">
        <Sidebar
          liveCount={liveCount}
          flaggedCount={flaggedCount}
          activeTab="applicant-review"
          onNavigate={navigate}
        />
        <div className="web-workspace">
          <ApplicantReviewPage
            applicantId={selectedApplicantId}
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
      onTabChange={setFinanceTab}
    />
  )
 
      : screen === 'quotations'
        ? <Quotations onBack={() => setScreen('dashboard')} onLogout={onLogout} liveCount={liveCount} />
        : screen === 'settings'
          ? <PlatformSettings onBack={() => setScreen('dashboard')} onLogout={onLogout} liveCount={liveCount} />
          : screen === 'users' || screen === 'user-details'
            ? (
              <UserListScreen
                users={users}
                liveCount={liveCount}
                onBack={() => setScreen('dashboard')}
                onLogout={onLogout}
                onViewUser={showUserDetails}
                onAddUser={addUser}
              />
            )
      : null;

  if (screen === 'ranking') {
    return <Ranking onNavigate={navigate} onLogout={onLogout} liveCount={liveCount} />;
  }

  function toUserProfile(raw: Record<string, unknown>): UserProfile {
    const id = String(raw.id ?? '');
    const name = String(raw.name ?? raw.mobile ?? 'Unknown user');
    const balance = Number(raw.walletBalance ?? 0);
    const status = String(raw.status ?? 'ACTIVE').toUpperCase();
    const count = raw._count as { consultations?: number } | undefined;
    const initials = name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join('')
      .toUpperCase() || 'U';

    return {
      id,
      name,
      city: String(raw.city ?? raw.mobile ?? '—'),
      calls: Number(count?.consultations ?? raw.calls ?? 0),
      balance: `₹${balance.toLocaleString('en-IN')}`,
      status:
        raw.isSpecialVideo === true
          ? 'special'
          : raw.isNewUserOffer === true
            ? 'new'
            : status === 'SUSPENDED'
              ? 'blocked'
              : balance < 20
                ? 'low-balance'
                : 'active',
      avatar: 'neutral',
      initials,
    };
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
        : screen === 'finance'
          ? 'finance'
          : screen === 'user-details'
            ? 'users'
            : screen === 'astrologer-details'
              ? 'astrologers'
            : screen}
      onNavigate={navigate}
      onLogout={onLogout}
    >
      {screenContent}
    </AdminDashboard>
  );
}

export default App;
