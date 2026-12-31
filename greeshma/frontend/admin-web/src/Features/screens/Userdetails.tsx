
import { useEffect, useState } from "react";
import { ArrowLeft } from "lucide-react";
import {
  getAdminAuthHeaders,
  parseBackendResponse,
} from "../../auth/adminAuth";
import type { NavTab, UserProfile } from "../../data/mockData";
import { AdminProfileControl } from "../components/AdminProfileControl";
import { Sidebar } from "../components/Sidebar";
import "../../styles/userDetails.css";

type Tab = "Overview" | "Consultations" | "Transactions";

const statusLabels: Record<UserProfile["status"], string> = {
  active: "Active",
  "low-balance": "Low balance",
  special: "Special",
  new: "New",
  blocked: "Blocked",
};

export default function UserDetailScreen({
  user,
  onNavigate,
  onLogout,
}: {
  user: UserProfile;
  onNavigate: (tab: NavTab) => void;
  onLogout: () => void;
}) {
  const [activeTab, setActiveTab] = useState<Tab>("Overview");
  const [videoAccess, setVideoAccess] = useState(user.status === "special");
  const [auditOnly, setAuditOnly] = useState(true);

  const [toast, setToast] = useState("");
  const [flaggedCount, setFlaggedCount] = useState(0);
  const [consultations, setConsultations] = useState<Array<Record<string, unknown>>>([]);
  const [transactions, setTransactions] = useState<Array<Record<string, unknown>>>([]);
  const [totalSpend, setTotalSpend] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const [detail, alerts, consultationResult, transactionResult] = await Promise.all([
          fetch(`/api/admin/users/${user.id}`, {
            headers: getAdminAuthHeaders(),
            credentials: 'include',
          }).then(parseBackendResponse<Record<string, unknown>>),
          fetch('/api/admin/astrologers/alerts', {
            headers: getAdminAuthHeaders(),
            credentials: 'include',
          }).then(parseBackendResponse<{ total: number }>),
          fetch(`/api/admin/users/${user.id}/consultations?page=1&limit=20`, {
            headers: getAdminAuthHeaders(),
            credentials: 'include',
          }).then(parseBackendResponse<{ data: Array<Record<string, unknown>> }>),
          fetch(`/api/admin/users/${user.id}/transactions?page=1&limit=20`, {
            headers: getAdminAuthHeaders(),
            credentials: 'include',
          }).then(parseBackendResponse<{ data: Array<Record<string, unknown>> }>),
        ]);
        if (cancelled) return;
        setVideoAccess(Boolean(detail.isSpecialVideo));
        setFlaggedCount(alerts.total);
        setConsultations(consultationResult.data);
        setTransactions(transactionResult.data);
        const detailConsultations = Array.isArray(detail.consultations)
          ? detail.consultations
          : [];
        setTotalSpend(
          detailConsultations.reduce(
            (sum, item) =>
              sum + Number((item as Record<string, unknown>).baseCharge ?? 0),
            0,
          ),
        );
      } catch {
        if (!cancelled) setFlaggedCount(0);
      }
    };
    void load();
    return () => { cancelled = true; };
  }, [user.id]);

  const showToast = (message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(""), 2500);
  };

  return (
    <div className="user-portal web-shell">
      <Sidebar
        liveCount={0}
        flaggedCount={flaggedCount}
        activeTab="users"
        onNavigate={onNavigate}
      />

      <div className="web-workspace user-main">
        <header className="top-header">
          <div className="user-header-left">
            <button
              type="button"
              className="user-back-button"
              aria-label="Back to User List"
              onClick={() => onNavigate("users")}
            >
              <ArrowLeft size={19} aria-hidden="true" />
            </button>
            <div className="header-context">
              <div className="header-breadcrumb">
                <span>AstroConnect</span>
                <span aria-hidden="true">/</span>
                <span>Users</span>
              </div>
              <h1 className="header-page-title">User Details</h1>
            </div>
          </div>
          <div className="header-actions">
            <div className="live-pill-btn tabular-nums">
              <span className="live-dot live-dot--pulse" aria-hidden="true" />
              <span>0 live calls</span>
            </div>
            <AdminProfileControl onLogout={onLogout} />
          </div>
        </header>

        <main className="user-content">
          <section className="user-profile-card">
            <div className="user-profile-top">
              <div className="user-avatar">{user.initials}</div>

              <div className="user-profile-info">
                <div className="user-name-row">
                  <h2>{user.name}</h2>
                  <span className={`user-status user-status-${user.status}`}>
                    {statusLabels[user.status]}
                  </span>
                </div>

                <p>{user.city}</p>
                <span className="user-id">User ID: {user.id}</span>
              </div>
            </div>

            <div className="user-wallet-section">
              <div className="wallet-box">
                <p>Wallet balance</p>
                <h2>{user.balance}</h2>
              </div>

              <div className="wallet-box">
                <p>Total spend</p>
                <h2>₹{totalSpend.toLocaleString("en-IN")}</h2>
              </div>
            </div>
          </section>

          <section className="user-tabs">
            {(["Overview", "Consultations", "Transactions"] as Tab[]).map(
              (tab) => (
                <button
                  type="button"
                  key={tab}
                  className={activeTab === tab ? "tab-active" : ""}
                  aria-pressed={activeTab === tab}
                  onClick={() => setActiveTab(tab)}
                >
                  {tab}
                </button>
              )
            )}
          </section>

          {/* OVERVIEW */}
          {activeTab === "Overview" && (
            <div className="overview-content">
              <section className="user-section-card video-card">
                <div className="section-left">
                  <h3>
                    <span className="section-icon">▣</span>
                    Video access
                  </h3>

                  <p>
                    {videoAccess
                      ? "Enabled · Video consultations are available"
                      : "Disabled · Video consultations are unavailable"}
                  </p>
                </div>

                <button
                  type="button"
                  className={`toggle-switch ${
                    videoAccess ? "toggle-on" : ""
                  }`}
                  onClick={async () => {
                    const next = !videoAccess;
                    try {
                      const headers = getAdminAuthHeaders();
                      headers.set('Content-Type', 'application/json');
                      const response = await fetch(
                        `/api/admin/users/${user.id}/video-access`,
                        {
                          method: 'PATCH',
                          headers,
                          credentials: 'include',
                          body: JSON.stringify({ enabled: next }),
                        },
                      );
                      await parseBackendResponse(response);
                      setVideoAccess(next);
                      showToast(next ? "Video access enabled" : "Video access disabled");
                    } catch (err) {
                      showToast(err instanceof Error ? err.message : "Unable to update video access");
                    }
                  }}
                  aria-label="Toggle video access"
                  aria-pressed={videoAccess}
                >
                  <span />
                </button>

              </section>

              <section className="user-section-card summary-card">
                <div className="summary-header">
                  <h3>Consultation summaries</h3>

                  <button
                    type="button"
                    className={`audit-badge ${!auditOnly ? "audit-active" : ""}`}
                    onClick={() => {
                      setAuditOnly(!auditOnly);
                      showToast(
                        !auditOnly
                          ? "Audit only enabled"
                          : "Audit only disabled"
                      );
                    }}
                  >
                    ♧ {auditOnly ? "Audit only" : "Full view"}
                  </button>
                </div>
                <div className="summary-content">
                  <p>No consultation summaries available.</p>
                </div>
              </section>

              <section className="user-section-card account-card">
                <h3>Account information</h3>

                <div className="account-grid">
                  <div>
                    <span>User ID</span>
                    <strong>{user.id}</strong>
                  </div>

                  <div>
                    <span>Name</span>
                    <strong>{user.name}</strong>
                  </div>

                  <div>
                    <span>Location</span>
                    <strong>{user.city}</strong>
                  </div>

                  <div>
                    <span>Account status</span>
                    <strong className={user.status === "active" ? "account-active" : ""}>
                      {statusLabels[user.status]}
                    </strong>
                  </div>

                  <div>
                    <span>Consultations</span>
                    <strong>{user.calls}</strong>
                  </div>
                </div>
              </section>

            </div>
          )}

          {/* CONSULTATIONS TAB */}
          {activeTab === "Consultations" && (
            <section className="user-section-card tab-content-card">
              <h3>Consultation history</h3>

              {consultations.length === 0 ? (
                <div className="empty-content">
                  <span>▤</span>
                  <h4>No consultations found</h4>
                  <p>Consultation records will appear here.</p>
                </div>
              ) : (
                <div className="user-history-list">
                  {consultations.map((consultation) => {
                    const astrologer = consultation.astrologer as
                      | { name?: string }
                      | undefined;
                    return (
                      <article key={String(consultation.id)} className="user-history-row">
                        <strong>{String(consultation.topic ?? consultation.mode ?? 'Consultation')}</strong>
                        <span>{String(astrologer?.name ?? 'Unknown astrologer')}</span>
                        <span>{String(consultation.status ?? '—')}</span>
                        <span>{String(consultation.createdAt ?? '').slice(0, 10)}</span>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {/* TRANSACTIONS TAB */}
          {activeTab === "Transactions" && (
            <section className="user-section-card tab-content-card">
              <h3>Transaction history</h3>

              {transactions.length === 0 ? (
                <div className="empty-content">
                  <span>₹</span>
                  <h4>No transactions found</h4>
                  <p>User payment and wallet transactions will appear here.</p>
                </div>
              ) : (
                <div className="user-history-list">
                  {transactions.map((transaction) => (
                    <article key={String(transaction.id)} className="user-history-row">
                      <strong>{String(transaction.description ?? transaction.type ?? 'Transaction')}</strong>
                      <span>{String(transaction.direction ?? '—')}</span>
                      <span>₹{Number(transaction.totalPaid ?? transaction.baseAmount ?? 0).toLocaleString("en-IN")}</span>
                      <span>{String(transaction.createdAt ?? '').slice(0, 10)}</span>
                    </article>
                  ))}
                </div>
              )}
            </section>
          )}

        </main>
      </div>

      {/* TOAST */}
      {toast && (
        <div className="user-toast">
          ✓ {toast}
          <button type="button" onClick={() => setToast("")}>×</button>
        </div>
      )}

    </div>
  );
}
