
import { useState } from 'react';
import type { UserProfile } from '../../data/mockData';
import { AdminProfileControl } from '../components/AdminProfileControl';
import { DetailModal } from '../components/DetailModal';
import '../../styles/userList.css';

type UserFilter = 'all' | 'new' | 'low-balance' | 'special';

type Props = {
  users: UserProfile[];
  onLogout: () => void;
};

const filters: { label: string; value: UserFilter }[] = [
  { label: 'All', value: 'all' },
  { label: 'New', value: 'new' },
  { label: 'Low balance', value: 'low-balance' },
  { label: 'Special (video access)', value: 'special' },
];

const statusLabels: Record<UserProfile['status'], string> = {
  active: 'Active',
  'low-balance': 'Low balance',
  special: 'Special',
  new: 'New',
  blocked: 'Blocked',
};

export default function UserListScreen({ users, onLogout }: Props) {
  const [query, setQuery] = useState('');
  const [activeFilter, setActiveFilter] =
    useState<UserFilter>('all');
  const [selectedUser, setSelectedUser] =
    useState<UserProfile | null>(null);

  const normalizedQuery = query.trim().toLowerCase();

  const visibleUsers = users.filter((user) => {
    const matchesQuery =
      `${user.name} ${user.city}`
        .toLowerCase()
        .includes(normalizedQuery);

    const matchesFilter =
      activeFilter === 'all' ||
      user.status === activeFilter;

    return matchesQuery && matchesFilter;
  });

  const userSummary = [
    { label: 'Total users', value: users.length },
    { label: 'New users', value: users.filter((user) => user.status === 'new').length },
    { label: 'Low balance', value: users.filter((user) => user.status === 'low-balance').length },
    { label: 'Special access', value: users.filter((user) => user.status === 'special').length },
  ];

  return (
    <>
      <section className="users-page" aria-labelledby="users-page-title">
        <header className="users-page-header">
          <div className="users-page-heading">
            <div className="users-breadcrumb">
              <span>AstroConnect</span>
              <span aria-hidden="true">/</span>
              <span>Users</span>
            </div>
            <h1 id="users-page-title">User List</h1>
          </div>
          <div className="users-header-actions">
            <div className="live-pill-btn tabular-nums">
              <span className="live-dot live-dot--pulse" aria-hidden="true" />
              <span>86 live calls</span>
            </div>
            <AdminProfileControl onLogout={onLogout} />
          </div>
        </header>

        <section className="users-summary-grid" aria-label="User summary">
          {userSummary.map(({ label, value }) => (
            <article className="users-summary-card" key={label}>
              <span>{label}</span>
              <strong>{value}</strong>
              <span className="users-summary-caption">Current customer accounts</span>
            </article>
          ))}
        </section>

        <div className="users-toolbar">
          <label className="search-box">
            <svg aria-hidden="true" viewBox="0 0 24 24">
              <circle cx="10.8" cy="10.8" r="6.3" />
              <path d="m15.4 15.4 4.2 4.2" />
            </svg>

            <input
              type="search"
              placeholder="Search name or city..."
              autoComplete="off"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </label>

          <nav className="filters" aria-label="Filter users">
            {filters.map((filter) => (
              <button
                key={filter.value}
                className={`filter-chip ${
                  activeFilter === filter.value ? 'is-selected' : ''
                }`}
                type="button"
                aria-pressed={activeFilter === filter.value}
                onClick={() => setActiveFilter(filter.value)}
              >
                {filter.label}
              </button>
            ))}
          </nav>
        </div>

        <section
          className="user-list"
          aria-label="Users"
        >
          {visibleUsers.map((user) => (
            <button
              className="user-card"
              type="button"
              key={user.id}
              onClick={() => setSelectedUser(user)}
            >
              {/* AVATAR */}

              <div
                className={`avatar avatar-${user.avatar}`}
                aria-hidden="true"
              >
                {user.initials}
              </div>

              {/* USER INFORMATION */}

              <div className="user-info">
                <h2>{user.name}</h2>

                <p>
                  {user.city} · {user.calls}{' '}
                  {user.calls === 1 ? 'call' : 'calls'}
                </p>
              </div>

              {/* BALANCE AND STATUS */}

              <div className="user-meta">
                <strong>{user.balance}</strong>

                <span
                  className={`status status-${
                    user.status === 'low-balance'
                      ? 'low'
                      : user.status
                  }`}
                >
                  {statusLabels[user.status]}
                </span>
              </div>

            </button>
          ))}
        </section>

        {visibleUsers.length === 0 && (
          <p className="empty-state">
            No users match your search.
          </p>
        )}

      </section>

      {/* ADD USER BUTTON */}

      <button
        className="add-user-button"
        type="button"
        aria-label="Add user"
        onClick={() => {
          alert('Add user functionality coming soon!');
        }}
      >
        <span aria-hidden="true">+</span>
        <span>Add user</span>
      </button>

      {selectedUser && (
        <DetailModal
          title={selectedUser.name}
          onClose={() => setSelectedUser(null)}
        >
          <div className="user-detail-summary">
            <div>
              <span>City</span>
              <strong>{selectedUser.city}</strong>
            </div>
            <div>
              <span>Consultations</span>
              <strong>{selectedUser.calls}</strong>
            </div>
            <div>
              <span>Balance</span>
              <strong>{selectedUser.balance}</strong>
            </div>
            <div>
              <span>Status</span>
              <strong>{statusLabels[selectedUser.status]}</strong>
            </div>
          </div>
        </DetailModal>
      )}
    </>
  );
}
