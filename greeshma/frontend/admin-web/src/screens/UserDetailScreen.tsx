import { useState } from 'react';
import './user-detail.css';

type UserStatus = 'active' | 'low-balance' | 'special' | 'new' | 'blocked';

type ConsultationSummary = {
  astrologer: string;
  type: string;
  duration: string;
  date: string;
  summary: string;
};

export type UserProfile = {
  id: string;
  name: string;
  initials: string;
  city: string;
  calls: number;
  balance: string;
  status: UserStatus;
  avatar: string;
  phone?: string;
  totalSpend?: string;
  videoAccessEnabled: boolean;
  memberSince?: string;
  preferredLanguage?: string;
  topAstrologer?: string;
  consultationSummaries?: ConsultationSummary[];
};

type Props = {
  user: UserProfile;
  onBack: () => void;
};

export default function UserDetailScreen({ user, onBack }: Props) {
  const [activeTab, setActiveTab] = useState('Overview');
  const [videoAccessEnabled, setVideoAccessEnabled] = useState(user.videoAccessEnabled);
  const statusClass = user.status === 'low-balance' ? 'low' : user.status;
  const statusLabel = user.status === 'low-balance'
    ? 'Low balance'
    : `${user.status.charAt(0).toUpperCase()}${user.status.slice(1)}`;
  const consultationSummaries = user.consultationSummaries ?? [];

  return (
    <main className="user-detail-page">
      <header className="detail-header">
        <button className="back-button" type="button" aria-label="Back to users" onClick={onBack}>
          <span aria-hidden="true">←</span>
        </button>
        <div className="detail-heading">
          <h1>User detail</h1>
          <p>{user.id ?? 'ID not provided'}</p>
        </div>
        <span className="admin-badge">ADMIN</span>
      </header>

      <section className="detail-profile-card" aria-label={`${user.name} account summary`}>
        <div className="detail-profile-heading">
          <div className={`avatar avatar-${user.avatar} detail-avatar`} aria-hidden="true">{user.initials}</div>
          <div className="detail-identity">
            <div className="detail-name-row">
              <h2>{user.name}</h2>
              <span className={`status status-${statusClass}`}>{statusLabel}</span>
            </div>
            <p>{user.city}{user.phone ? ` · ${user.phone}` : ''}</p>
          </div>
        </div>
        <div className="detail-stats">
          <div className="detail-stat">
            <span>Wallet balance</span>
            <strong>{user.balance}</strong>
          </div>
          <div className="detail-stat">
            <span>Total spend</span>
            <strong>{user.totalSpend ?? '—'}</strong>
          </div>
        </div>
      </section>

      <nav className="detail-tabs" aria-label="User detail sections">
        {['Overview', 'Consultations', 'Transactions'].map((tab) => (
          <button
            key={tab}
            className={`detail-tab${activeTab === tab ? ' is-active' : ''}`}
            type="button"
            aria-pressed={activeTab === tab}
            onClick={() => setActiveTab(tab)}
          >
            {tab}
          </button>
        ))}
      </nav>

      <section className="video-access-card">
        <div>
          <h2>
            <span className="video-icon" aria-hidden="true">▣</span> Video access
            {user.status === 'special' ? ' (special customer)' : ''}
          </h2>
          <p>
            {videoAccessEnabled
              ? 'Enabled · Can initiate 1:1 video consultations'
              : 'Disabled · Video consultations are unavailable'}
          </p>
        </div>
        <button
          className={`access-toggle${videoAccessEnabled ? ' is-on' : ''}`}
          type="button"
          role="switch"
          aria-checked={videoAccessEnabled}
          aria-label="Video access"
          onClick={() => setVideoAccessEnabled((enabled) => !enabled)}
        >
          <span />
        </button>
      </section>

      <section className="detail-content-card" aria-labelledby="consultation-summary-title">
        <div className="detail-section-heading">
          <h2 id="consultation-summary-title">Consultation summaries</h2>
          <span className="audit-badge"><span aria-hidden="true">♧</span> Audit only</span>
        </div>
        <div className="consultation-summaries">
          {consultationSummaries.length > 0 ? consultationSummaries.map((consultation) => (
            <article className="consultation-summary" key={consultation.astrologer}>
              <div className="consultation-meta">
                <strong>{consultation.astrologer} · {consultation.type} · {consultation.duration}</strong>
                <span>{consultation.date}</span>
              </div>
              <p>{consultation.summary}</p>
            </article>
          )) : (
            <p className="no-consultation-summaries">No consultation summaries available.</p>
          )}
        </div>
        {consultationSummaries.length > 0 && (
          <p className="audit-log"><span aria-hidden="true">♧</span> Audit access logged · Admin KP · 21 Dec, 06:11 UTC</p>
        )}
      </section>

      <section className="detail-content-card account-profile" aria-labelledby="account-profile-title">
        <h2 id="account-profile-title">Account profile</h2>
        <dl>
          <div>
            <dt>Consultations</dt>
            <dd>{user.calls} completed</dd>
          </div>
          <div>
            <dt>Member since</dt>
            <dd>{user.memberSince ?? 'Not provided'}</dd>
          </div>
          <div>
            <dt>Preferred language</dt>
            <dd>{user.preferredLanguage ?? 'Not provided'}</dd>
          </div>
          <div>
            <dt>Top astrologer</dt>
            <dd>{user.topAstrologer ?? 'Not provided'}</dd>
          </div>
        </dl>
      </section>

      <div className="detail-actions">
        <button className="wallet-credit-button" type="button">
          <span aria-hidden="true">▣</span> Add wallet credit
        </button>
        <button className="block-user-button" type="button">
          <span aria-hidden="true">⊘</span> Block user
        </button>
      </div>
    </main>
  );
}
