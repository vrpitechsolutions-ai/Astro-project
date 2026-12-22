import { BellIcon } from './Icons';

interface HeaderProps {
  unreadCount: number;
  onOpenNotifications: () => void;
  onOpenProfile: () => void;
}

export function Header({
  unreadCount,
  onOpenNotifications,
  onOpenProfile,
}: HeaderProps) {
  return (
    <header className="top-header">
      <div className="header-context">
        <div className="header-breadcrumb">
          <span>Sentinel</span>
          <span aria-hidden="true">/</span>
          <span>Overview</span>
        </div>
        <h1 className="header-page-title">Operations Dashboard</h1>
      </div>

      <div className="header-actions">
        <div className="live-pill-btn tabular-nums">
          <span className="live-dot live-dot--pulse" aria-hidden="true" />
          <span>86 live calls</span>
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

        <button
          type="button"
          className="header-profile-chip"
          aria-label="Open admin profile KP"
          onClick={onOpenProfile}
        >
          <span className="avatar-btn">KP</span>
          <span className="header-profile-name">Kamal Patel</span>
        </button>
      </div>
    </header>
  );
}
