
import { useState } from "react";
import type { NavTab, UserProfile } from "../../data/mockData";
import { AdminProfileControl } from "../components/AdminProfileControl";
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
  onBack,
  onLogout,
}: {
  user: UserProfile;
  onNavigate: (tab: NavTab) => void;
  onBack: () => void;
  onLogout: () => void;
}) {
  const [activeTab, setActiveTab] = useState<Tab>("Overview");
  const [videoAccess, setVideoAccess] = useState(user.status === "special");
  const [auditOnly, setAuditOnly] = useState(true);

  const [toast, setToast] = useState("");

  const showToast = (message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(""), 2500);
  };

  return (
    <div className="user-portal">
      <aside className="user-sidebar">
        <div className="user-brand">
          <div className="brand-moon">☾</div>
          <h2>Astro<span>Connect</span></h2>
          <small>ADMIN PORTAL</small>
        </div>

        <div className="user-sidebar-menu">
          <button type="button" onClick={() => onNavigate("dashboard")}>
            <span>▦</span> Dashboard
          </button>

          <button type="button" onClick={() => onNavigate("monitor")}>
            <span>◉</span> Live Monitor
          </button>

          <button type="button" onClick={() => onNavigate("astrologers")}>
            <span>♙</span> Astrologers
          </button>

          <button type="button" className="sidebar-selected" onClick={onBack}>
            <span>♧</span> Users
          </button>

          <button type="button" onClick={() => onNavigate("finance")}>
            <span>▣</span> Finance & GST
          </button>

          <button type="button" onClick={() => onNavigate("settings")}>
            <span>⚙</span> Settings
          </button>
        </div>

        <div className="user-sidebar-bottom">
          <button type="button" onClick={onLogout}>
            ↪ Logout
          </button>

          <p>AstroConnect v1.0</p>
          <p>December 2026</p>
        </div>

      </aside>

      <div className="user-main">
        <header className="user-header">
          <div>
            <h1>User Details</h1>
            <p>Users / User detail / {user.id}</p>
          </div>
          <AdminProfileControl onLogout={onLogout} />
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
                <h2>—</h2>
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
                  onClick={() => {
                    setVideoAccess(!videoAccess);
                    showToast(
                      !videoAccess
                        ? "Video access enabled"
                        : "Video access disabled"
                    );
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

              <div className="empty-content">
                <span>▤</span>
                <h4>No consultations found</h4>
                <p>Consultation records will appear here.</p>
              </div>
            </section>
          )}

          {/* TRANSACTIONS TAB */}
          {activeTab === "Transactions" && (
            <section className="user-section-card tab-content-card">
              <h3>Transaction history</h3>

              <div className="empty-content">
                <span>₹</span>
                <h4>No transactions found</h4>
                <p>User payment and wallet transactions will appear here.</p>
              </div>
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
