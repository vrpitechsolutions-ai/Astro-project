import type { ReactNode } from 'react';

type Props = {
  activePage: 'dashboard' | 'users' | 'astrologers' | 'finance' | 'settings';
  children: ReactNode;
  onNavigate: (path: string) => void;
};

const navigation = [
  { label: 'Dashboard', path: '/dashboard', page: 'dashboard' },
  { label: 'Users', path: '/users', page: 'users' },
  { label: 'Astrologers', path: '/astrologers', page: 'astrologers' },
  { label: 'Finance', path: '/finance', page: 'finance' },
  { label: 'Settings', path: '/settings', page: 'settings' },
] as const;

export default function AdminLayout({ activePage, children, onNavigate }: Props) {
  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <a
          className="admin-brand"
          href="/dashboard"
          onClick={(event) => {
            if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
            event.preventDefault();
            onNavigate('/dashboard');
          }}
        >
          <img className="admin-brand-logo" src="/logo.png" alt="" />
          <strong>Admin</strong>
          <span>AstroConnect</span>
        </a>
        <nav className="admin-navigation" aria-label="Admin navigation">
          {navigation.map((item) => (
            <a
              key={item.path}
              className={`admin-navigation-link${activePage === item.page ? ' is-active' : ''}`}
              href={item.path}
              aria-current={activePage === item.page ? 'page' : undefined}
              onClick={(event) => {
                if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                event.preventDefault();
                onNavigate(item.path);
              }}
            >
              {item.label}
            </a>
          ))}
        </nav>
      </aside>

      <div className="admin-main">
        <header className="admin-topbar">
          <span className="admin-user-label">Administrator</span>
          <button className="logout-button" type="button">Logout</button>
        </header>
        <div className="admin-content">{children}</div>
      </div>
    </div>
  );
}
