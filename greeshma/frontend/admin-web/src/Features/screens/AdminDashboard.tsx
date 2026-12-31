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
  getAdminAuthHeaders,
  parseBackendResponse,
} from '../../auth/adminAuth';
import {
  type AstrologerEntry,
  type LiveCallEntry,
  type NotificationItem,
} from '../../data/mockData';
import type { NavTab } from '../../data/mockData';

interface AdminDashboardProps {
  activeNav: NavTab;
  onNavigate: (tab: NavTab) => void;
  onLogout: () => void;
  children?: ReactNode;
}

type ModalState =
  | { kind: 'rating-drops' }
  | { kind: 'notifications' }
  | { kind: 'astrologer'; data: AstrologerEntry }
  | { kind: 'call'; data: LiveCallEntry }
  | null;

export function AdminDashboard({ activeNav, onNavigate, onLogout, children }: AdminDashboardProps) {
  const [elapsedDelta, setElapsedDelta] = useState(0);
  const [modal, setModal] = useState<ModalState>(null);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [metrics, setMetrics] = useState<
    Array<{ id: string; label: string; value: string; sublabel?: string; hasLiveDot?: boolean }>
  >([]);
  const [ratingDrops, setRatingDrops] = useState<AstrologerEntry[]>([]);
  const [topRated, setTopRated] = useState<AstrologerEntry[]>([]);
  const [liveCalls, setLiveCalls] = useState<LiveCallEntry[]>([]);
  const [liveCount, setLiveCount] = useState(0);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const [stats, astrologers, alerts, monitor, overview] =
          await Promise.all([
            fetch('/api/admin/stats', {
              headers: getAdminAuthHeaders(),
              credentials: 'include',
            }).then(parseBackendResponse<Record<string, number>>),
            fetch('/api/admin/astrologers?limit=100', {
              headers: getAdminAuthHeaders(),
              credentials: 'include',
            }).then(parseBackendResponse<{ items: Array<Record<string, unknown>> }>),
            fetch('/api/admin/astrologers/alerts', {
              headers: getAdminAuthHeaders(),
              credentials: 'include',
            }).then(parseBackendResponse<{ total: number; items: Array<Record<string, unknown>> }>),
            fetch('/api/admin/live-monitor?filter=ALL', {
              headers: getAdminAuthHeaders(),
              credentials: 'include',
            }).then(parseBackendResponse<{ totalLiveCalls: number; calls: Array<Record<string, unknown>> }>),
            fetch('/api/admin/finance/overview', {
              headers: getAdminAuthHeaders(),
              credentials: 'include',
            }).then(parseBackendResponse<{ total: number }>),
          ]);
        if (cancelled) return;
        setMetrics([
          { id: 'active-users', label: 'Active users', value: Number(stats.users ?? 0).toLocaleString('en-IN') },
          { id: 'live-calls', label: 'Live calls now', value: String(monitor.totalLiveCalls), hasLiveDot: true },
          { id: 'revenue-today', label: 'Revenue today', value: `₹${overview.total.toLocaleString('en-IN')}` },
          { id: 'astrologers', label: 'Astrologers', value: Number(stats.astrologers ?? 0).toLocaleString('en-IN') },
        ]);
        setLiveCount(monitor.totalLiveCalls);
        setRatingDrops(alerts.items.map(toRatingDrop));
        const mappedAstrologers = astrologers.items.map(toAstrologerEntry);
        setTopRated(mappedAstrologers.slice(0, 4));
        setLiveCalls(monitor.calls.map(toLiveCall));
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load dashboard data.');
          setMetrics([]);
          setRatingDrops([]);
          setTopRated([]);
          setLiveCalls([]);
        }
      }
    };
    void load();
    return () => { cancelled = true; };
  }, []);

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
        liveCount={liveCount}
        flaggedCount={ratingDrops.length}
        activeTab={activeNav}
        onNavigate={onNavigate}
      />

      <div className="web-workspace">
        {!children && (
          <Header
            unreadCount={unreadCount}
            liveCount={liveCount}
            onOpenNotifications={() => setModal({ kind: 'notifications' })}
            onLogout={onLogout}
          />
        )}

        <main className={`web-main${children ? ' finance-route-main' : ''}`}>
          {error && <p role="alert">{error}</p>}
          {children ?? (
            <>
              <KpiStrip metrics={metrics} />

              <RatingDropAlert
                count={ratingDrops.length}
                onClick={() => setModal({ kind: 'rating-drops' })}
              />

              <div className="dashboard-grid">
                <div className="dashboard-col">
                  <RevenueChartCard data={[]} totalLabel="Backend revenue" />

                  <LiveCallsCard
                    calls={liveCalls}
                    elapsedDelta={elapsedDelta}
                    onSelectCall={(call) => setModal({ kind: 'call', data: call })}
                  />
                </div>

                <div className="dashboard-col">
                  <AstrologersCard
                    topRated={topRated}
                    mostAnalysed={[...topRated].sort((a, b) => b.analysedCount - a.analysedCount)}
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
                      {ratingDrops.map((astro) => (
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
            {ratingDrops.map((astro) => (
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

function toRatingDrop(raw: Record<string, unknown>): AstrologerEntry {
  return {
    id: String(raw.astrologerId ?? raw.id ?? ''),
    name: `Astrologer ${String(raw.astrologerId ?? raw.id ?? '')}`,
    specialty: String(raw.level ?? 'Astrologer'),
    rating: Number(raw.current ?? raw.rating ?? 0),
    previousRating:
      raw.previous !== undefined ? Number(raw.previous) : undefined,
    analysedCount: Number(raw.totalCalls ?? 0),
    ratingDropReason:
      raw.previous !== undefined && raw.current !== undefined
        ? `Rating dropped from ${raw.previous} to ${raw.current}`
        : String(raw.message ?? ''),
    status: 'Review',
  };
}

function toAstrologerEntry(raw: Record<string, unknown>): AstrologerEntry {
  return {
    id: String(raw.id ?? ''),
    name: String(raw.name ?? 'Unknown astrologer'),
    specialty: Array.isArray(raw.specialities)
      ? raw.specialities.map(String).join(', ')
      : String(raw.level ?? 'Astrologer'),
    rating: Number(raw.rating ?? 0),
    analysedCount: Number(raw.analysedCount ?? raw.totalCalls ?? 0),
    status: raw.isOnline === true ? 'Online' : 'In call',
  };
}

function toLiveCall(raw: Record<string, unknown>): LiveCallEntry {
  const mode = String(raw.mode ?? 'AUDIO').toUpperCase();
  return {
    id: String(raw.id ?? ''),
    clientName: String(raw.user ?? raw.userName ?? 'Unknown user'),
    astrologerName: String(raw.astrologer ?? raw.astrologerName ?? 'Unknown astrologer'),
    initialSeconds: Number(raw.elapsedSeconds ?? raw.durationSeconds ?? 0),
    channel: mode === 'CHAT' ? 'Chat' : mode === 'VIDEO' ? 'Video (special)' : 'Audio',
    topic: String(raw.topic ?? 'Consultation'),
    quality: 'Stable',
  };
}

export default AdminDashboard;
