import { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import type { UserProfile } from '../../data/mockData';
import { AdminProfileControl } from '../components/AdminProfileControl';
import '../../styles/userList.css';

type UserFilter = 'all' | 'new' | 'low-balance' | 'special';

type Props = {
  users: UserProfile[];
  liveCount: number;
  onLogout: () => void;
  onViewUser: (user: UserProfile) => void;
  onAddUser: (input: { name: string; mobile: string; city?: string }) => Promise<void>;
  onBack?: () => void;
};

const filters: { label: string; value: UserFilter }[] = [
  { label: 'All', value: 'all' },
  { label: 'New', value: 'new' },
  { label: 'Low balance', value: 'low-balance' },
  { label: 'Special (video access)', value: 'special' },
];

export default function UserListScreen({
  users,
  liveCount,
  onLogout,
  onViewUser,
  onAddUser,
  onBack,
}: Props) {
  const [query, setQuery] = useState('');
  const [activeFilter, setActiveFilter] =
    useState<UserFilter>('all');
  const [showAddUser, setShowAddUser] = useState(false);
  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [city, setCity] = useState('');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const normalizedQuery = query.trim().toLowerCase();

  const visibleUsers = users.filter((user) => {
    const matchesQuery =
      `${user.id} ${user.name} ${user.city}`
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
    <section className="users-screen" aria-labelledby="users-page-title">
      <header className="top-header">
        <div className="user-header-left">
          {onBack && (
            <button
              type="button"
              className="user-back-button"
              aria-label="Back to dashboard"
              onClick={onBack}
            >
              <ArrowLeft size={19} aria-hidden="true" />
            </button>
          )}
          <div className="header-context">
            <div className="header-breadcrumb">
              <span>AstroConnect</span>
              <span aria-hidden="true">/</span>
              <span>Users</span>
            </div>
            <h1 id="users-page-title" className="header-page-title">
              User List
            </h1>
          </div>
        </div>
        <div className="header-actions">
          <div className="live-pill-btn tabular-nums">
            <span className="live-dot live-dot--pulse" aria-hidden="true" />
            <span>{liveCount} live calls</span>
          </div>
          <AdminProfileControl onLogout={onLogout} />
        </div>
      </header>

      <div className="users-page">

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
              placeholder="Search user ID, name, or place..."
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

        {visibleUsers.length > 0 ? (
          <section className="users-table-card" aria-label="Users">
            <div className="users-table-wrap">
              <table className="users-table">
                <thead>
                  <tr>
                    <th scope="col">User ID</th>
                    <th scope="col">Name</th>
                    <th scope="col">Place</th>
                    <th scope="col">Wallet Balance</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleUsers.map((user) => (
                    <tr
                      key={user.id}
                      className="users-table-row"
                      tabIndex={0}
                      onClick={() => onViewUser(user)}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' || event.key === ' ') {
                          event.preventDefault();
                          onViewUser(user);
                        }
                      }}
                    >
                      <td className="users-table-id">{user.id}</td>
                      <td className="users-table-name">{user.name}</td>
                      <td>{user.city}</td>
                      <td className="users-table-balance tabular-nums">{user.balance}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        ) : (
          <p className="empty-state">
            No users match your search.
          </p>
        )}
      </div>

      {/* ADD USER BUTTON */}

      <button
        className="add-user-button"
        type="button"
        aria-label="Add user"
        onClick={() => setShowAddUser(true)}
      >
        <span aria-hidden="true">+</span>
        <span>Add user</span>
      </button>

      {showAddUser && (
        <div className="modal-overlay" role="presentation">
          <form
            className="edit-modal"
            onSubmit={async (event) => {
              event.preventDefault();
              setFormError('');
              setSubmitting(true);
              try {
                await onAddUser({ name, mobile, city });
                setShowAddUser(false);
                setName('');
                setMobile('');
                setCity('');
              } catch (err) {
                setFormError(err instanceof Error ? err.message : 'Unable to add user.');
              } finally {
                setSubmitting(false);
              }
            }}
          >
            <h2>Add user</h2>
            <label htmlFor="new-user-name">Name</label>
            <input id="new-user-name" value={name} onChange={(event) => setName(event.target.value)} required />
            <label htmlFor="new-user-mobile">Mobile</label>
            <input id="new-user-mobile" value={mobile} onChange={(event) => setMobile(event.target.value)} required />
            <label htmlFor="new-user-city">City</label>
            <input id="new-user-city" value={city} onChange={(event) => setCity(event.target.value)} />
            {formError && <p role="alert">{formError}</p>}
            <div className="modal-actions">
              <button type="button" onClick={() => setShowAddUser(false)}>Cancel</button>
              <button type="submit" disabled={submitting}>
                {submitting ? 'Adding...' : 'Add user'}
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}
