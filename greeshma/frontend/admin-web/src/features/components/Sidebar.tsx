import { NavTab } from '../../data/mockData';
import {
  BellIcon,
  AstrologersIcon,
  DashboardGridIcon,
  FinanceIcon,
  PhoneMonitorIcon,
  RankingsIcon,
  StarIcon,
} from './Icons';
import { FileText, Settings } from 'lucide-react';

interface SidebarProps {
  liveCount: number;
  flaggedCount: number;
  activeTab: NavTab;
  onNavigate?: (tab: NavTab) => void;
  onOpenProfile?: () => void;
}

const NAV_ITEMS: { id: NavTab; label: string }[] = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'monitor', label: 'Live Monitor' },
  { id: 'astrologers', label: 'Astrologers' },
  { id: 'alerts', label: 'Alerts' },
  { id: 'rankings', label: 'Rankings' },
  { id: 'finance', label: 'Finance' },
  { id: 'levels', label: 'Levels' },
  { id: 'quotations', label: 'Quotations' },
  { id: 'settings', label: 'Settings' },
];

export function Sidebar({
  liveCount,
  flaggedCount,
  activeTab,
  onNavigate,
  onOpenProfile,
}: SidebarProps) {
  return (
    <aside className="web-sidebar" aria-label="Workspace navigation">
      <div className="sidebar-top">
        <div className="sidebar-brand">
          <div className="brand-group">
            <div className="brand-logo-box" aria-hidden="true">
              <img src="/logo.png" alt="" className="brand-logo-img" />
            </div>
            <div className="brand-text-group">
              <div className="brand-title">AstroConnect</div>
              <div className="brand-meta-row">
                <span className="brand-subtitle">Admin Console</span>
                <span className="admin-badge">ADMIN</span>
              </div>
            </div>
          </div>
        </div>

        <div>
          <div className="sidebar-section-label">ADMIN</div>
          <nav className="sidebar-nav" aria-label="Primary navigation">
            {NAV_ITEMS.map((item) => {
              const active = item.id === activeTab;
              const navigable = Boolean(onNavigate)
                && (
                  item.id === 'dashboard'
                  || item.id === 'monitor'
                  || item.id === 'astrologers'
                  || item.id === 'finance'
                  || item.id === 'alerts'
                  || item.id === 'rankings'
                  || item.id === 'levels'
                  || item.id === 'quotations'
                  || item.id === 'settings'
                );
              return (
                <button
                  key={item.id}
                  type="button"
                  title={item.label}
                  disabled={!navigable}
                  className={`sidebar-nav-item ${active ? 'sidebar-nav-item--active' : ''}`}
                  aria-current={active ? 'page' : undefined}
                  onClick={() => onNavigate?.(item.id)}
                >
                  <span className="sidebar-nav-left">
                    {item.id === 'dashboard' && <DashboardGridIcon active={active} />}
                    {item.id === 'monitor' && <PhoneMonitorIcon active={active} />}
                    {item.id === 'astrologers' && <AstrologersIcon active={active} />}
                    {item.id === 'alerts' && <BellIcon />}
                    {item.id === 'rankings' && <RankingsIcon active={active} />}
                    {item.id === 'finance' && <FinanceIcon active={active} />}
                    {item.id === 'levels' && <StarIcon />}
                    {item.id === 'quotations' && <FileText size={18} strokeWidth={1.8} />}
                    {item.id === 'settings' && <Settings size={18} strokeWidth={1.8} />}
                    <span className="sidebar-nav-label">{item.label}</span>
                  </span>

                  {item.id === 'monitor' && (
                    <span className="sidebar-count-pill sidebar-count-pill--live tabular-nums">
                      {liveCount}
                    </span>
                  )}
                  {item.id === 'astrologers' && flaggedCount > 0 && (
                    <span className="sidebar-count-pill sidebar-count-pill--warn tabular-nums">
                      {flaggedCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      <div className="sidebar-footer">
        <div className="sidebar-status-box">
          <div className="sidebar-status-row">
            <span className="live-dot live-dot--pulse" aria-hidden="true" />
            <span>AstroConnect QA Active</span>
          </div>
          <div className="sidebar-status-sub">Audio · Chat · Video channels</div>
        </div>

        {onOpenProfile && (
          <button
            type="button"
            className="sidebar-profile-btn"
            aria-label="Open admin profile Kamal Patel"
            onClick={onOpenProfile}
          >
            <span className="avatar-btn">KP</span>
            <div className="sidebar-profile-meta">
              <div className="sidebar-profile-name">Kamal Patel</div>
              <div className="sidebar-profile-role">Super Admin · Active</div>
            </div>
          </button>
        )}
      </div>
    </aside>
  );
}
