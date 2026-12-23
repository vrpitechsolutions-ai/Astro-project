import type { UserProfile } from './UserDetailScreen';
import './dashboard.css';

type Props = {
  users: UserProfile[];
  onSelectUser: (id: string) => void;
  onViewUsers: () => void;
};

export default function DashboardScreen({ users, onSelectUser, onViewUsers }: Props) {
  const totalConsultations = users.reduce((total, user) => total + user.calls, 0);
  const specialUsers = users.filter((user) => user.status === 'special').length;
  const newUsers = users.filter((user) => user.status === 'new').length;

  const metrics = [
    { label: 'Total users', value: users.length, detail: 'Registered accounts' },
    { label: 'Consultations', value: totalConsultations, detail: 'Across listed users' },
    { label: 'Special customers', value: specialUsers, detail: 'Video access enabled' },
    { label: 'New users', value: newUsers, detail: 'Recently joined' },
    { label: 'Active users', value: '12,480', detail: 'Platform total' },
    { label: 'Live calls', value: '86', detail: 'Currently in progress' },
    { label: 'Revenue today', value: 'Rs 1.9L', detail: 'Today' },
    { label: 'GST collected', value: 'Rs 34k', detail: 'Today' },
  ];

  return (
    <main className="dashboard-page">
      <header className="dashboard-heading">
        <div>
          <p className="dashboard-eyebrow">OVERVIEW</p>
          <h1>Dashboard</h1>
          <p>Monitor your AstroConnect platform at a glance.</p>
        </div>
        <span className="admin-badge">ADMIN</span>
      </header>

      <section className="dashboard-metrics" aria-label="Platform overview">
        {metrics.map((metric) => (
          <article className="dashboard-metric-card" key={metric.label}>
            <span>{metric.label}</span>
            <strong>{metric.value.toLocaleString()}</strong>
            <p>{metric.detail}</p>
          </article>
        ))}
      </section>

      <section className="dashboard-recent-card" aria-labelledby="recent-users-title">
        <div className="dashboard-section-heading">
          <div>
            <h2 id="recent-users-title">Users</h2>
            <p>Recently active accounts</p>
          </div>
          <button className="dashboard-view-all" type="button" onClick={onViewUsers}>View all users</button>
        </div>
        <div className="dashboard-recent-users">
          {users.slice(0, 4).map((user) => (
            <button
              className="dashboard-user-row"
              key={user.id}
              type="button"
              onClick={() => onSelectUser(user.id)}
            >
              <span className={`avatar avatar-${user.avatar}`} aria-hidden="true">{user.initials}</span>
              <span className="dashboard-user-info">
                <strong>{user.name}</strong>
                <span>{user.city}</span>
              </span>
              <span className="dashboard-user-balance">{user.balance}</span>
              <span className="dashboard-user-arrow" aria-hidden="true">→</span>
            </button>
          ))}
        </div>
      </section>
    </main>
  );
}
