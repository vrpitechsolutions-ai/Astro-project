import { useState } from 'react';
import type { UserProfile } from './UserDetailScreen';

type UserFilter = 'all' | 'new' | 'low-balance' | 'special';

type Props = {
  users: UserProfile[];
  onSelectUser: (id: string) => void;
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

export default function UserListScreen({ users, onSelectUser }: Props) {
  const [query, setQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<UserFilter>('all');
  const normalizedQuery = query.trim().toLowerCase();
  const visibleUsers = users.filter((user) => {
    const matchesQuery = `${user.name} ${user.city}`.toLowerCase().includes(normalizedQuery);
    const matchesFilter = activeFilter === 'all' || user.status === activeFilter;
    return matchesQuery && matchesFilter;
  });

  return (
    <>
      <main className="users-page">
        <header className="page-header">
          <h1>Users</h1>
          <span className="admin-badge">ADMIN</span>
        </header>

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
              className={`filter-chip${activeFilter === filter.value ? ' is-selected' : ''}`}
              type="button"
              aria-pressed={activeFilter === filter.value}
              onClick={() => setActiveFilter(filter.value)}
            >
              {filter.label}
            </button>
          ))}
        </nav>

        <section className="user-list" aria-label="Users">
          {visibleUsers.map((user) => (
            <a
              className="user-card"
              href={`/users/${user.id}`}
              key={user.id}
              onClick={(event) => {
                if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                event.preventDefault();
                onSelectUser(user.id);
              }}
            >
              <div className={`avatar avatar-${user.avatar}`} aria-hidden="true">{user.initials}</div>
              <div className="user-info">
                <h2>{user.name}</h2>
                <p>{user.city} · {user.calls} {user.calls === 1 ? 'call' : 'calls'}</p>
              </div>
              <div className="user-meta">
                <strong>{user.balance}</strong>
                <span className={`status status-${user.status === 'low-balance' ? 'low' : user.status}`}>
                  {statusLabels[user.status]}
                </span>
              </div>
            </a>
          ))}
        </section>
        {visibleUsers.length === 0 && (
          <p className="empty-state">No users match your search.</p>
        )}
      </main>

      <button className="add-user-button" type="button" aria-label="Add user">
        <span aria-hidden="true">+</span>
        <span>Add user</span>
      </button>
    </>
  );
}
