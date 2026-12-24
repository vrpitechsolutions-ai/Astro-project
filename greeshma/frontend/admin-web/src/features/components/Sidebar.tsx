import { useCallback, useEffect, useRef, useState } from 'react';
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
import { ChevronDown, ChevronUp, FileText, Settings, UserCheck, UsersRound } from 'lucide-react';

interface SidebarProps {
  liveCount: number;
  flaggedCount: number;
  activeTab: NavTab;
  onNavigate?: (tab: NavTab) => void;
}

const NAV_ITEMS: { id: NavTab; label: string }[] = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'monitor', label: 'Live Monitor' },
  { id: 'astrologers', label: 'Astrologers' },
  { id: 'applicant-review', label: 'Applicant Review' },
  { id: 'alerts', label: 'Alerts' },
  { id: 'rankings', label: 'Rankings' },
  { id: 'finance', label: 'Finance' },
  { id: 'levels', label: 'Levels' },
  { id: 'users', label: 'User List' },
  { id: 'quotations', label: 'Quotations' },
  { id: 'settings', label: 'Settings' },
];

export function Sidebar({
  liveCount,
  flaggedCount,
  activeTab,
  onNavigate,
}: SidebarProps) {
  const navRef = useRef<HTMLElement | null>(null);
  const [canScrollUp, setCanScrollUp] = useState(false);
  const [canScrollDown, setCanScrollDown] = useState(false);

  const syncScrollState = useCallback(() => {
    const navElement = navRef.current;
    if (!navElement) return;
    const maxScrollTop = Math.max(0, navElement.scrollHeight - navElement.clientHeight);
    setCanScrollUp(navElement.scrollTop > 2);
    setCanScrollDown(maxScrollTop > 2 && navElement.scrollTop < maxScrollTop - 2);
  }, []);

  useEffect(() => {
    syncScrollState();
    window.addEventListener('resize', syncScrollState);

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && navRef.current) {
      observer = new ResizeObserver(syncScrollState);
      observer.observe(navRef.current);
    }

    return () => {
      window.removeEventListener('resize', syncScrollState);
      observer?.disconnect();
    };
  }, [syncScrollState]);

  const scrollNavBy = (delta: number) => {
    const navElement = navRef.current;
    if (!navElement) return;
    if (typeof navElement.scrollBy === 'function') {
      navElement.scrollBy({ top: delta, behavior: 'smooth' });
    } else {
      navElement.scrollTop += delta;
    }
  };

  const renderNavItem = (item: { id: NavTab; label: string }) => {
    const active = item.id === activeTab;
    const navigable = Boolean(onNavigate);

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
          {item.id === 'applicant-review' && <UserCheck size={18} strokeWidth={1.8} />}
          {item.id === 'alerts' && <BellIcon />}
          {item.id === 'rankings' && <RankingsIcon active={active} />}
          {item.id === 'finance' && <FinanceIcon active={active} />}
          {item.id === 'levels' && <StarIcon />}
          {item.id === 'quotations' && <FileText size={18} strokeWidth={1.8} />}
          {item.id === 'settings' && <Settings size={18} strokeWidth={1.8} />}
          {item.id === 'users' && <UsersRound size={18} strokeWidth={1.8} />}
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
  };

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

        <div className="sidebar-nav-section">
          <div className="sidebar-section-header">
            <div className="sidebar-section-label">ADMIN</div>
            <div className="sidebar-scroll-buttons" aria-label="Sidebar scroll controls">
              <button
                type="button"
                className="sidebar-scroll-btn"
                aria-label="Scroll sidebar up"
                title="Scroll up"
                disabled={!canScrollUp}
                onClick={() => scrollNavBy(-140)}
              >
                <ChevronUp size={14} strokeWidth={2.2} aria-hidden="true" />
              </button>
              <button
                type="button"
                className="sidebar-scroll-btn"
                aria-label="Scroll sidebar down"
                title="Scroll down"
                disabled={!canScrollDown}
                onClick={() => scrollNavBy(140)}
              >
                <ChevronDown size={14} strokeWidth={2.2} aria-hidden="true" />
              </button>
            </div>
          </div>
          <nav
            ref={navRef}
            className="sidebar-nav"
            aria-label="Primary navigation"
            onScroll={syncScrollState}
          >
            {NAV_ITEMS.map(renderNavItem)}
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
      </div>
    </aside>
  );
}
