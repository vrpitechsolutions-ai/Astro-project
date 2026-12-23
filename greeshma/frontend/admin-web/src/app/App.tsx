import { useEffect, useState } from 'react';
import '../screens/style.css';
import AdminLayout from '../screens/AdminLayout';
import DashboardScreen from '../screens/DashboardScreen';
import UserDetailScreen, { type UserProfile } from '../screens/UserDetailScreen';
import UserListScreen from '../screens/UserListScreen';

const users: UserProfile[] = [
  { id: 'USR-4080', name: 'Priya S.', initials: 'PS', city: 'Bengaluru', calls: 14, balance: '₹1,240', status: 'active', avatar: 'mint', videoAccessEnabled: false },
  { id: 'USR-4081', name: 'Anil R.', initials: 'AR', city: 'Pune', calls: 6, balance: '₹35', status: 'low-balance', avatar: 'neutral', videoAccessEnabled: false },
  {
    id: 'USR-4082',
    name: 'Kavya M.',
    initials: 'KM',
    city: 'Hyderabad',
    calls: 22,
    balance: '₹2,800',
    status: 'special',
    avatar: 'yellow',
    phone: '+91 98490 21450',
    totalSpend: '₹14,620',
    videoAccessEnabled: true,
    memberSince: '14 Mar 2025',
    preferredLanguage: 'Telugu / English',
    topAstrologer: 'Acharya Ravi',
    consultationSummaries: [
      {
        astrologer: 'Sri Kiran',
        type: 'Video',
        duration: '11:20',
        date: 'Today',
        summary: 'Career transition & Saturn transit query. No policy flags or restricted advice detected.',
      },
      {
        astrologer: 'Acharya Ravi',
        type: 'Audio',
        duration: '09:45',
        date: '18 Dec',
        summary: 'Kundli matching follow-up. Call quality 96%; user rated 5.0 stars.',
      },
    ],
  },
  { id: 'USR-4083', name: 'Rohan V.', initials: 'RV', city: 'Mumbai', calls: 1, balance: '₹420', status: 'new', avatar: 'neutral', videoAccessEnabled: false },
  { id: 'USR-4084', name: 'Meera N.', initials: 'MN', city: 'Chennai', calls: 3, balance: '₹0', status: 'blocked', avatar: 'pink', videoAccessEnabled: false },
];

export default function App() {
  const [pathname, setPathname] = useState(() => window.location.pathname);

  const navigate = (path: string) => {
    window.history.pushState(null, '', path);
    setPathname(path);
  };

  useEffect(() => {
    if (window.location.pathname === '/') {
      window.history.replaceState(null, '', '/dashboard');
      setPathname('/dashboard');
    }

    const handlePopState = () => setPathname(window.location.pathname);
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const userMatch = pathname.match(/^\/users\/([^/]+)$/);
  const selectedUser = userMatch ? users.find((user) => user.id === userMatch[1]) : undefined;
  const isDashboard = pathname === '/' || pathname === '/dashboard';
  const isUsersPage = pathname === '/users';
  const activePage: 'dashboard' | 'users' | 'astrologers' | 'finance' | 'settings' =
    isDashboard ? 'dashboard' :
    pathname === '/astrologers' ? 'astrologers' :
    pathname === '/finance' ? 'finance' :
    pathname === '/settings' ? 'settings' : 'users';

  let page;
  if (isDashboard) {
    page = (
      <DashboardScreen
        users={users}
        onSelectUser={(id) => navigate(`/users/${id}`)}
        onViewUsers={() => navigate('/users')}
      />
    );
  } else if (isUsersPage) {
    page = <UserListScreen users={users} onSelectUser={(id) => navigate(`/users/${id}`)} />;
  } else if (selectedUser) {
    page = <UserDetailScreen key={selectedUser.id} user={selectedUser} onBack={() => navigate('/users')} />;
  } else if (pathname === '/astrologers') {
    page = (
      <main>
        <h1>Astrologer Management &amp; Ranking</h1>
        <p>Approve pending applicants, assign levels (Associate / Senior / Expert), and monitor priority scores (40% Rating, 20% Avg 8m, 20% Calls, 20% Repeat).</p>
      </main>
    );
  } else if (pathname === '/finance') {
    page = (
      <main>
        <h1>Finance, GST &amp; Payouts</h1>
        <p>Total GST Collected (18% from users): <strong>Rs 34,200</strong></p>
        <button type="button">Export Monthly GST CSV</button>
      </main>
    );
  } else if (pathname === '/settings') {
    page = (
      <main>
        <h1>Rates, Slabs &amp; Video Access</h1>
        <p>Base Rate: Rs 10/min | Split: 50/50 | GST: 18% | New User Offer: 5 min @ Rs 5</p>
      </main>
    );
  } else {
    page = (
      <main className="user-detail-page">
        <header className="detail-header">
          <button className="back-button" type="button" aria-label="Back to users" onClick={() => navigate('/users')}>←</button>
          <div className="detail-heading"><h1>User not found</h1></div>
          <span className="admin-badge">ADMIN</span>
        </header>
      </main>
    );
  }

  return (
    <AdminLayout activePage={activePage} onNavigate={navigate}>
      {page}
    </AdminLayout>
  );
}
