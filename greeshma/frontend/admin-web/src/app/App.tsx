import React, { useState } from 'react';
import './App.css';

type CallFilter = 'Audio' | 'Chat' | 'Video' | 'Phone';
type NavPage = 'Home' | 'Live Calls' | 'Astrologers' | 'Profile';

type IconProps = { name: NavPage | 'phone' | 'chat' | 'video' | 'chevron'; size?: number };

function Icon({ name, size = 18 }: IconProps) {
  if (name === 'phone') {
    return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M7.2 3.5 9.1 8l-2 2c1.2 2.5 3.3 4.6 5.8 5.8l2-2 4.6 1.9v2.8c0 1-.8 1.8-1.8 1.8C10.2 20.3 3.7 13.8 3.7 6.3c0-1 .8-1.8 1.8-1.8h1.7Z" fill="currentColor"/></svg>;
  }
  if (name === 'chat') {
    return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 4h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-8l-5 3v-3H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z" fill="currentColor"/><circle cx="8" cy="10.5" r="1" fill="#fff"/><circle cx="12" cy="10.5" r="1" fill="#fff"/><circle cx="16" cy="10.5" r="1" fill="#fff"/></svg>;
  }
  if (name === 'video') {
    return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="3" y="6" width="12" height="12" rx="2" fill="currentColor"/><path d="m15 10 6-3v10l-6-3v-4Z" fill="currentColor"/></svg>;
  }
  if (name === 'chevron') {
    return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m9 5 7 7-7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>;
  }
  if (name === 'Home') {
    return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m3 11 9-7 9 7v9h-6v-6H9v6H3v-9Z" fill="currentColor"/></svg>;
  }
  if (name === 'Live Calls') {
    return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M7.2 3.5 9.1 8l-2 2c1.2 2.5 3.3 4.6 5.8 5.8l2-2 4.6 1.9v2.8c0 1-.8 1.8-1.8 1.8C10.2 20.3 3.7 13.8 3.7 6.3c0-1 .8-1.8 1.8-1.8h1.7Z" fill="currentColor"/></svg>;
  }
  if (name === 'Astrologers') {
    return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="8" r="4" fill="currentColor"/><path d="M4 21c.5-4.5 3.2-7 8-7s7.5 2.5 8 7H4Z" fill="currentColor"/></svg>;
  }
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2"/><circle cx="12" cy="9" r="3" fill="currentColor"/><path d="M6.5 18c.8-3 2.7-4.5 5.5-4.5s4.7 1.5 5.5 4.5" fill="currentColor"/></svg>;
}

const calls = [
  { name: 'Priya S.', detail: 'Jyotish', mode: 'Audio' as CallFilter, time: '04:29', status: 'In 6m', statusType: 'warning' },
  { name: 'Suhit R.', detail: 'Tarot Reader', mode: 'Chat' as CallFilter, time: '08:10', status: 'Low balance', statusType: 'danger', flagged: true },
  { name: 'Shoa K.', detail: 'Numerologist', mode: 'Phone' as CallFilter, time: '04:49', status: 'Short call', statusType: 'warning' },
  { name: 'Deepak K.', detail: 'Vedic Astrologer', mode: 'Phone' as CallFilter, time: '12:40', status: 'High on', statusType: 'success' },
  { name: 'Vinay B.', detail: 'Palm Reader', mode: 'Chat' as CallFilter, time: '15:20', status: 'Low balance', statusType: 'danger', flagged: true },
];

export default function App() {
  const [filter, setFilter] = useState<CallFilter | 'Flagged' | 'All'>('All');
  const [activeNav, setActiveNav] = useState<NavPage>('Live Calls');

  const visibleCalls = filter === 'All'
    ? calls
    : filter === 'Flagged'
      ? calls.filter((call) => call.flagged)
      : calls.filter((call) => call.mode === filter);

  return (
    <div className="app-shell">
      <aside className="admin-sidebar">
        <div className="sidebar-brand">
          <span className="brand-mark" aria-label="AstroConnect">
            <span className="brand-orbit" />
            <span className="brand-star">✦</span>
          </span>
          <div>
            <strong>AstroConnect</strong>
            <span>Admin Portal</span>
          </div>
        </div>
        <nav className="sidebar-nav" aria-label="Admin navigation">
          {(['Home', 'Live Calls', 'Astrologers', 'Profile'] as NavPage[]).map((item) => (
            <button
              key={item}
              className={`sidebar-nav-item ${activeNav === item ? 'active' : ''}`}
              onClick={() => setActiveNav(item)}
            >
              <Icon name={item} size={18} />
              <span>{item}</span>
            </button>
          ))}
        </nav>
      </aside>

      <header className="mobile-header">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            <span className="brand-orbit" />
            <span className="brand-star">✦</span>
          </span>
          <span>AstroConnect</span>
        </div>
        <span className="admin-badge">Admin</span>
      </header>

      <header className="desktop-header">
        <div>
          <span className="desktop-breadcrumb">Operations</span>
          <h2>Live Call Monitor</h2>
        </div>
        <div className="desktop-admin">
          <span className="online-indicator" />
          <span>System Online</span>
          <span className="admin-symbol" aria-label="AstroConnect">✦</span>
        </div>
      </header>

      <main className="monitor-page">
        <div className="title-row">
          <div className="live-heading">
            <span className="live-dot" />
            <h1>98 live calls</h1>
          </div>
          <span className="admin-live">ADMIN</span>
        </div>

        <div className="filters" aria-label="Call filters">
          {(['All', 'Chat', 'Audio', 'Video', 'Flagged'] as const).map((item) => (
            <button
              key={item}
              className={`filter-chip ${filter === item ? 'active' : ''}`}
              onClick={() => setFilter(item)}
            >
              {item}
            </button>
          ))}
        </div>

        <section className="calls-list" aria-label="Live calls">
          {visibleCalls.map((call) => (
            <article className="call-card" key={call.name}>
              <div className={`call-icon ${call.mode.toLowerCase()}`}>
                {call.mode === 'Chat' ? <Icon name="chat" size={17} /> : call.mode === 'Video' ? <Icon name="video" size={17} /> : <Icon name="phone" size={17} />}
              </div>
              <div className="call-person">
                <strong>{call.name}</strong>
                <span>{call.detail}</span>
              </div>
              <div className="call-meta">
                <span className="call-time">{call.time}</span>
                {call.statusType === 'success'
                  ? <button className="status-pill success">Short call</button>
                  : <button className={`status-pill ${call.statusType}`}>{call.status}</button>}
                <Icon name="chevron" size={14} />
              </div>
            </article>
          ))}
        </section>
      </main>

      <nav className="bottom-nav" aria-label="Primary navigation">
        {(['Home', 'Live Calls', 'Astrologers', 'Profile'] as NavPage[]).map((item) => (
          <button
            key={item}
            className={`nav-item ${activeNav === item ? 'active' : ''}`}
            onClick={() => setActiveNav(item)}
          >
            <Icon name={item} size={19} />
            <span>{item}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
