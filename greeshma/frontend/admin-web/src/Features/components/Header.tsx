import { BellIcon } from './Icons';
import { AdminProfileControl } from './AdminProfileControl';

interface HeaderProps {
  unreadCount: number;
  liveCount: number;
  onOpenNotifications: () => void;
  onLogout: () => void;
}

export function Header({
  unreadCount,
  liveCount,
  onOpenNotifications,
  onLogout,
}: HeaderProps) {
  return (
    <header className="top-header">
      <div className="header-context">
        <div className="header-breadcrumb">
          <span>AstroConnect</span>
          <span aria-hidden="true">/</span>
          <span>Overview</span>
        </div>
        <h1 className="header-page-title">Admin Dashboard</h1>
      </div>

      <div className="header-actions">
        <div className="live-pill-btn tabular-nums">
          <span className="live-dot live-dot--pulse" aria-hidden="true" />
          <span>{liveCount} live calls</span>
        </div>

        <button
          type="button"
          className="icon-btn"
          aria-label={`Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ''}`}
          onClick={onOpenNotifications}
        >
          <BellIcon />
          {unreadCount > 0 && <span className="notification-dot" aria-hidden="true" />}
        </button>

        <AdminProfileControl onLogout={onLogout} />
      </div>
    </header>
  );
}
