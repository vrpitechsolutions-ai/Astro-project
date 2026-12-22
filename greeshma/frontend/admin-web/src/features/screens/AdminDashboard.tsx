import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { AstrologersCard } from '../components/AstrologersCard';
import { DetailModal } from '../components/DetailModal';
import { Header } from '../components/Header';
import { StarIcon } from '../components/Icons';
import { KpiStrip } from '../components/KpiStrip';
import { formatDuration, LiveCallsCard } from '../components/LiveCallsCard';
import { RatingDropAlert } from '../components/RatingDropAlert';
import { RevenueChartCard } from '../components/RevenueChartCard';
import { Sidebar } from '../components/Sidebar';
import {
  AstrologerEntry,
  INITIAL_NOTIFICATIONS,
  KPI_METRICS,
  LIVE_CALLS,
  LiveCallEntry,
  MOST_ANALYSED_ASTROLOGERS,
  NotificationItem,
  RATING_DROP_ASTROLOGERS,
  REVENUE_7_DAYS,
  TOP_RATED_ASTROLOGERS,
} from '../../data/mockData';
import type { NavTab } from '../../data/mockData';

interface AdminDashboardProps {
  activeNav: NavTab;
  onNavigate: (tab: NavTab) => void;
  children?: ReactNode;
}

type ModalState =
  | { kind: 'rating-drops' }
  | { kind: 'notifications' }
  | { kind: 'profile' }
  | { kind: 'astrologer'; data: AstrologerEntry }
  | { kind: 'call'; data: LiveCallEntry }
  | null;

export function AdminDashboard({ activeNav, onNavigate, children }: AdminDashboardProps) {
  const [elapsedDelta, setElapsedDelta] = useState(0);
  const [modal, setModal] = useState<ModalState>(null);
  const [notifications, setNotifications] = useState<NotificationItem[]>(INITIAL_NOTIFICATIONS);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setElapsedDelta((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const unreadCount = notifications.filter((item) => item.unread).length;

  const markAllRead = () => {
    setNotifications((prev) => prev.map((item) => ({ ...item, unread: false })));
  };

  return (
    <div className="web-shell">
      <Sidebar
        liveCount={86}
        flaggedCount={RATING_DROP_ASTROLOGERS.length}
        activeTab={activeNav}
        onNavigate={onNavigate}
        onOpenProfile={() => setModal({ kind: 'profile' })}
      />

      <div className="web-workspace">
        {!children && (
          <Header
            unreadCount={unreadCount}
            onOpenNotifications={() => setModal({ kind: 'notifications' })}
            onOpenProfile={() => setModal({ kind: 'profile' })}
          />
        )}

        <main className={`web-main${children ? ' finance-route-main' : ''}`}>
          {children ?? (
            <>
              <KpiStrip metrics={KPI_METRICS} />

              <RatingDropAlert
                count={RATING_DROP_ASTROLOGERS.length}
                onClick={() => setModal({ kind: 'rating-drops' })}
              />

              <div className="dashboard-grid">
                <div className="dashboard-col">
                  <RevenueChartCard data={REVENUE_7_DAYS} totalLabel="₹11.4L total" />

                  <LiveCallsCard
                    calls={LIVE_CALLS}
                    elapsedDelta={elapsedDelta}
                    onSelectCall={(call) => setModal({ kind: 'call', data: call })}
                  />
                </div>

                <div className="dashboard-col">
                  <AstrologersCard
                    topRated={TOP_RATED_ASTROLOGERS}
                    mostAnalysed={MOST_ANALYSED_ASTROLOGERS}
                    onSelectAstrologer={(astro) => setModal({ kind: 'astrologer', data: astro })}
                  />

                  <section className="surface-card" aria-label="QA watchlist">
                    <div className="card-header">
                      <div>
                        <h2 className="card-title">QA Watchlist</h2>
                        <p className="card-subtitle">Recent rating drop alerts</p>
                      </div>
                    </div>

                    <div className="list-rows">
                      {RATING_DROP_ASTROLOGERS.map((astro) => (
                        <button
                          key={astro.id}
                          type="button"
                          className="list-row list-row--interactive"
                          style={{ display: 'block' }}
                          onClick={() => setModal({ kind: 'astrologer', data: astro })}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                            <span className="row-name">{astro.name}</span>
                            <span className="delta-badge tabular-nums">
                              {astro.previousRating?.toFixed(1)} → {astro.rating.toFixed(1)}
                            </span>
                          </div>
                          <div className="row-sub" style={{ whiteSpace: 'normal' }}>
                            {astro.ratingDropReason}
                          </div>
                        </button>
                      ))}
                    </div>
                  </section>
                </div>
              </div>
            </>
          )}
        </main>
      </div>

      {modal?.kind === 'rating-drops' && (
        <DetailModal title="Rating Drop Alerts" onClose={() => setModal(null)}>
          <div className="list-rows">
            {RATING_DROP_ASTROLOGERS.map((astro) => (
              <div key={astro.id} className="list-row" style={{ display: 'block' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                  <span className="row-name">{astro.name}</span>
                  <span className="delta-badge tabular-nums">
                    {astro.previousRating?.toFixed(1)} → {astro.rating.toFixed(1)}
                  </span>
                </div>
                <p className="subview-subtitle" style={{ marginTop: 4 }}>
                  {astro.ratingDropReason}
                </p>
              </div>
            ))}
          </div>
        </DetailModal>
      )}

      {modal?.kind === 'notifications' && (
        <DetailModal title="Notifications" onClose={() => setModal(null)}>
          <div className="list-rows">
            {notifications.map((item) => (
              <div key={item.id} className="list-row" style={{ display: 'block' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}>
                  <span className="row-name" style={{ fontWeight: item.unread ? 700 : 500 }}>
                    {item.title}
                  </span>
                  <span className="subview-subtitle">{item.timeAgo}</span>
                </div>
                <p className="subview-subtitle" style={{ marginTop: 4 }}>
                  {item.detail}
                </p>
              </div>
            ))}
          </div>
          {unreadCount > 0 && (
            <button type="button" className="primary-action-btn" onClick={markAllRead}>
              Mark all as read
            </button>
          )}
        </DetailModal>
      )}

      {modal?.kind === 'profile' && (
        <DetailModal title="Admin Profile" onClose={() => setModal(null)}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
            <span className="avatar-btn" style={{ width: 44, height: 44, fontSize: 15 }}>
              KP
            </span>
            <div>
              <div className="row-name" style={{ fontWeight: 700 }}>
                Kamal Patel
              </div>
              <div className="subview-subtitle">AstroConnect Super Admin · Shift Active</div>
            </div>
          </div>
          <div className="list-rows">
            <div className="list-row">
              <span className="subview-subtitle">Role clearance</span>
              <span className="admin-badge">ADMIN</span>
            </div>
            <div className="list-row">
              <span className="subview-subtitle">Application mode</span>
              <span className="metric-sub">Admin Console</span>
            </div>
            <div className="list-row">
              <span className="subview-subtitle">Monitored channels</span>
              <span className="metric-sub">Audio, Chat, Video</span>
            </div>
          </div>
        </DetailModal>
      )}

      {modal?.kind === 'astrologer' && (
        <DetailModal title={modal.data.name} onClose={() => setModal(null)}>
          <div className="list-rows">
            <div className="list-row">
              <span className="subview-subtitle">Specialty</span>
              <span className="metric-sub">{modal.data.specialty}</span>
            </div>
            <div className="list-row">
              <span className="subview-subtitle">Rating</span>
              <span className="rating-group tabular-nums">
                <StarIcon />
                <span className="rating-value">{modal.data.rating.toFixed(1)}</span>
              </span>
            </div>
            <div className="list-row">
              <span className="subview-subtitle">Analysed sessions</span>
              <span className="metric-sub tabular-nums">{modal.data.analysedCount}</span>
            </div>
            <div className="list-row">
              <span className="subview-subtitle">Status</span>
              <span className="channel-pill">{modal.data.status}</span>
            </div>
            {modal.data.ratingDropReason && (
              <div className="list-row" style={{ display: 'block' }}>
                <div className="subview-subtitle">QA Flag Reason</div>
                <div className="row-name" style={{ marginTop: 4, fontWeight: 500 }}>
                  {modal.data.ratingDropReason}
                </div>
              </div>
            )}
          </div>
        </DetailModal>
      )}

      {modal?.kind === 'call' && (
        <DetailModal title="Live Call Session" onClose={() => setModal(null)}>
          <div className="list-rows">
            <div className="list-row">
              <span className="subview-subtitle">Participants</span>
              <span className="metric-sub">
                {modal.data.clientName} – {modal.data.astrologerName}
              </span>
            </div>
            <div className="list-row">
              <span className="subview-subtitle">Elapsed</span>
              <span className="metric-sub tabular-nums">
                {formatDuration(modal.data.initialSeconds + elapsedDelta)}
              </span>
            </div>
            <div className="list-row">
              <span className="subview-subtitle">Channel</span>
              <span
                className={`channel-pill ${modal.data.channel === 'Video (special)' ? 'channel-pill--special' : ''
                  }`}
              >
                {modal.data.channel}
              </span>
            </div>
            <div className="list-row">
              <span className="subview-subtitle">Quality</span>
              <span className="status-pill status-pill--online">{modal.data.quality}</span>
            </div>
            <div className="list-row">
              <span className="subview-subtitle">Topic</span>
              <span className="metric-sub">{modal.data.topic}</span>
            </div>
          </div>
        </DetailModal>
      )}
    </div>
  );
}

export default AdminDashboard;
