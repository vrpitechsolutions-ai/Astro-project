
import React, { useState } from "react";
import { RATING_DROP_ASTROLOGERS, type NavTab } from "../../data/mockData";
import { AdminProfileControl } from "../components/AdminProfileControl";
import { Sidebar } from "../components/Sidebar";
import "../../styles/astrologerAlertPortal.css";

interface AstrologerAlertProps {
  onNavigate: (tab: NavTab) => void;
  onLogout: () => void;
}

type AlertType = "Amber" | "Red";

interface AlertItem {
  id: number;
  title: string;
  description: string;
  category: string;
  time: string;
  type: AlertType;
  icon: string;
}

const initialAlerts: AlertItem[] = [
  {
    id: 1,
    title: "Rating drop",
    description:
      "Guru Sai dropped from 4.9 to 4.6 across last 15 consultations.",
    category: "System monitor",
    time: "12m ago",
    type: "Amber",
    icon: "⌁",
  },
  {
    id: 2,
    title: "Short calls",
    description:
      "Sri Kiran average duration is 4.2 min vs 8.0 min target.",
    category: "Quality guard",
    time: "38m ago",
    type: "Amber",
    icon: "◴",
  },
  {
    id: 3,
    title: "Low-balance abuse",
    description:
      "USR-3910 triggered 6 consecutive 1-min reconnects on promotional ₹5 offer.",
    category: "Admin RS",
    time: "1h ago",
    type: "Red",
    icon: "ⓘ",
  },
  {
    id: 4,
    title: "Payout changes",
    description:
      "Manual slab override applied for Pt. Meena Devi (₹5.00 → ₹6.00/min).",
    category: "Admin KP",
    time: "2h ago",
    type: "Red",
    icon: "▣",
  },
];

export default function AstrologerAlert({ onNavigate, onLogout }: AstrologerAlertProps) {
  const [activeTab, setActiveTab] = useState("Alerts");
  const [filter, setFilter] = useState("All");
  const [alerts, setAlerts] = useState(initialAlerts);
  const [selectedAlert, setSelectedAlert] =
    useState<AlertItem | null>(null);

  const filteredAlerts = alerts.filter((alert) => {
    if (filter === "All") return true;
    return alert.type === filter;
  });

  const amberCount = alerts.filter((alert) => alert.type === "Amber").length;
  const redCount = alerts.filter((alert) => alert.type === "Red").length;

  const clearAlert = (id: number) => {
    setAlerts((previous) =>
      previous.filter((alert) => alert.id !== id)
    );
    setSelectedAlert(null);
  };

  return (
    <div className="web-shell alerts-page">
      <Sidebar
        liveCount={86}
        flaggedCount={RATING_DROP_ASTROLOGERS.length}
        activeTab="alerts"
        onNavigate={onNavigate}
      />

      <div className="web-workspace">
        <header className="top-header">
          <div className="header-context">
            <div className="header-breadcrumb">
              <span>AstroConnect</span>
              <span aria-hidden="true">/</span>
              <span>Alerts</span>
            </div>
            <h1 className="header-page-title">Alerts</h1>
          </div>
          <div className="header-actions">
            <div className="live-pill-btn tabular-nums">
              <span className="live-dot live-dot--pulse" aria-hidden="true" />
              <span>86 live calls</span>
            </div>
            <AdminProfileControl onLogout={onLogout} />
          </div>
        </header>

        <main className="web-main alerts-main">
          <div className="alerts-content">
            <div className="alerts-overview-header">
              <div className="alerts-section-copy">
                <h2>Alert center</h2>
                <p>Monitor quality, account risk, and recent admin activity.</p>
              </div>
              <div className="top-tabs" role="tablist" aria-label="Alert views">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "Alerts"}
                className={
                  activeTab === "Alerts" ? "tab-active" : ""
                }
                onClick={() => setActiveTab("Alerts")}
              >
                Alerts
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "Audit log"}
                className={
                  activeTab === "Audit log" ? "tab-active" : ""
                }
                onClick={() => setActiveTab("Audit log")}
              >
                Audit log
              </button>
              </div>
            </div>

            <section className="alert-summary-grid" aria-label="Alert summary">
              <article className="alert-summary-card">
                <span>Open alerts</span>
                <strong>{alerts.length}</strong>
                <span className="alert-summary-caption">Awaiting review</span>
              </article>
              <article className="alert-summary-card">
                <span>Amber alerts</span>
                <strong>{amberCount}</strong>
                <span className="alert-summary-caption">Quality and trend warnings</span>
              </article>
              <article className="alert-summary-card">
                <span>Red alerts</span>
                <strong>{redCount}</strong>
                <span className="alert-summary-caption">Requires administrator review</span>
              </article>
            </section>

            {activeTab === "Alerts" ? (
              <>
                <div className="alert-filters">
                  <button
                    type="button"
                    aria-pressed={filter === "All"}
                    className={
                      filter === "All" ? "filter-active" : ""
                    }
                    onClick={() => setFilter("All")}
                  >
                    All ({alerts.length})
                  </button>
                  <button
                    type="button"
                    aria-pressed={filter === "Amber"}
                    className={
                      filter === "Amber" ? "amber-active" : ""
                    }
                    onClick={() => setFilter("Amber")}
                  >
                    <span className="amber-dot"></span>
                    Amber ({amberCount})
                  </button>
                  <button
                    type="button"
                    aria-pressed={filter === "Red"}
                    className={
                      filter === "Red" ? "red-active" : ""
                    }
                    onClick={() => setFilter("Red")}
                  >
                    <span className="red-dot"></span>
                    Red ({redCount})
                  </button>
                </div>

                <section className="alerts-list" aria-label="Current alerts">
                  {filteredAlerts.length === 0 ? (
                    <div className="no-alerts">
                      <span>✓</span>
                      <h3>No alerts found</h3>
                      <p>There are no alerts in this category.</p>
                    </div>
                  ) : (
                    filteredAlerts.map((alert) => (
                      <button
                        type="button"
                        className="alert-card"
                        key={alert.id}
                        onClick={() => setSelectedAlert(alert)}
                        aria-label={`View details for ${alert.title}`}
                      >
                        <div className="alert-card-top">
                          <div className="alert-title">
                            <span
                              className={`alert-icon ${alert.type.toLowerCase()}`}
                            >
                              {alert.icon}
                            </span>

                            <h3>{alert.title}</h3>
                          </div>
                          <span
                            className={`alert-badge ${alert.type.toLowerCase()}`}
                          >
                            {alert.type}
                          </span>
                        </div>
                        <p className="alert-description">
                          {alert.description}
                        </p>
                        <div className="alert-card-footer">
                          <span>{alert.category}</span>
                          <span>{alert.time}</span>
                        </div>
                      </button>
                    ))
                  )}
                </section>
              </>
            ) : (
              <section className="audit-list">
                <div className="audit-heading">
                  <div>
                    <h2>Recent activity</h2>
                    <p>Administrative changes and automated events.</p>
                  </div>
                  <span>{alerts.length} records</span>
                </div>
                {alerts.map((alert) => (
                  <div className="audit-card" key={alert.id}>
                    <div className="audit-symbol">◷</div>
                    <div className="audit-info">
                      <h3>{alert.title}</h3>
                      <p>{alert.category}</p>
                      <span>{alert.time}</span>
                    </div>
                    <span
                      className={`alert-badge ${alert.type.toLowerCase()}`}
                    >
                      {alert.type}
                    </span>
                  </div>
                ))}
              </section>
            )}
          </div>
        </main>
      </div>

      {selectedAlert && (
        <div
          className="modal-overlay"
          onClick={() => setSelectedAlert(null)}
        >
          <div
            className="alert-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="modal-close"
              onClick={() => setSelectedAlert(null)}
            >
              ×
            </button>

            <h2>Alert Details</h2>

            <span
              className={`alert-badge ${selectedAlert.type.toLowerCase()}`}
            >
              {selectedAlert.type}
            </span>

            <h3>{selectedAlert.title}</h3>

            <p>{selectedAlert.description}</p>
            <div className="modal-meta">
              <span>Source: {selectedAlert.category}</span>
              <span>Time: {selectedAlert.time}</span>
            </div>
            <button
              type="button"
              className="dismiss-btn"
              onClick={() => clearAlert(selectedAlert.id)}
            >
              Dismiss Alert
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
