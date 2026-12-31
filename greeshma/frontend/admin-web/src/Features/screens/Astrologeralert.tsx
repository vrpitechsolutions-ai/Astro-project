
import React, { useEffect, useState } from "react";
import {
  getAdminAuthHeaders,
  parseBackendResponse,
} from "../../auth/adminAuth";
import type { NavTab } from "../../data/mockData";
import { AdminProfileControl } from "../components/AdminProfileControl";
import { Sidebar } from "../components/Sidebar";
import "../../styles/astrologerAlertPortal.css";

interface AstrologerAlertProps {
  onNavigate: (tab: NavTab) => void;
  onLogout: () => void;
  onOpenApplicantReview?: (applicantId: string) => void;
}

type AlertType = "Amber" | "Red";

interface AlertItem {
  id: string;
  title: string;
  description: string;
  category: string;
  time: string;
  type: AlertType;
  icon: string;
}

export default function AstrologerAlert({ onNavigate, onLogout, onOpenApplicantReview }: AstrologerAlertProps) {
  const [activeTab, setActiveTab] = useState("Alerts");
  const [filter, setFilter] = useState("All");
  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [dismissedAlerts, setDismissedAlerts] = useState<AlertItem[]>([]);
  const [selectedAlert, setSelectedAlert] =
    useState<AlertItem | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const response = await fetch('/api/admin/astrologers/alerts', {
          headers: getAdminAuthHeaders(),
          credentials: 'include',
        });
        const result = await parseBackendResponse<{
          items: Array<Record<string, unknown>>;
        }>(response);
        if (!cancelled) setAlerts(result.items.map(toAlert));
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Unable to load alerts.");
        }
      }
    };
    void load();
    return () => { cancelled = true; };
  }, []);

  const filteredAlerts =
    filter === "Dismissed"
      ? dismissedAlerts
      : alerts.filter((alert) => {
          if (filter === "All") return true;
          return alert.type === filter;
        });

  const amberCount = alerts.filter((alert) => alert.type === "Amber").length;
  const redCount = alerts.filter((alert) => alert.type === "Red").length;

  const clearAlert = async (id: string) => {
    try {
      const headers = getAdminAuthHeaders();
      headers.set('Content-Type', 'application/json');
      await parseBackendResponse(await fetch(
        `/api/admin/astrologers/alerts/${id}/resolve`,
        {
          method: 'PATCH',
          headers,
          credentials: 'include',
          body: JSON.stringify({}),
        },
      ));
      const resolved = alerts.find((alert) => alert.id === id);
      if (resolved) {
        setDismissedAlerts((previous) => [resolved, ...previous]);
      }
      setAlerts((previous) =>
        previous.filter((alert) => alert.id !== id)
      );
      setSelectedAlert(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to resolve alert.");
    }
  };

  return (
    <div className="web-shell alerts-page">
      <Sidebar
        liveCount={0}
        flaggedCount={alerts.length}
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
              <span>0 live calls</span>
            </div>
            <AdminProfileControl onLogout={onLogout} />
          </div>
        </header>

        <main className="web-main alerts-main">
          {error && <p role="alert">{error}</p>}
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
                  <button
                    type="button"
                    aria-pressed={filter === "Dismissed"}
                    className={
                      filter === "Dismissed" ? "filter-active" : ""
                    }
                    onClick={() => setFilter("Dismissed")}
                  >
                    Dismissed Alerts ({dismissedAlerts.length})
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

            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 12,
                paddingRight: 28,
                marginBottom: 8,
              }}
            >
              <h2 style={{ margin: 0 }}>Alert Details</h2>
              <button
                type="button"
                style={{
                  padding: "6px 14px",
                  borderRadius: 8,
                  border: "1px solid #d4a017",
                  background: "#fff8e6",
                  color: "#8a6200",
                  fontWeight: 600,
                  fontSize: 13,
                  cursor: "pointer",
                }}
                onClick={() => {
                  const id = selectedAlert.id;
                  setSelectedAlert(null);
                  if (id.startsWith("pending-kyc-")) {
                    onOpenApplicantReview?.(id.replace("pending-kyc-", ""));
                  } else if (id.startsWith("payout-") || id.startsWith("settlement-")) {
                    onNavigate?.("finance");
                  } else if (id.startsWith("live-") || id.startsWith("call-")) {
                    onNavigate?.("monitor");
                  } else {
                    onNavigate?.("astrologers");
                  }
                }}
              >
                View
              </button>
            </div>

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

function toAlert(raw: Record<string, unknown>): AlertItem {
  const severity = String(raw.severity ?? 'MEDIUM').toUpperCase();
  const type = severity === 'HIGH' ? 'Red' : 'Amber';
  const createdAt = String(raw.createdAt ?? '');
  return {
    id: String(raw.id ?? ''),
    title: String(raw.type ?? 'Alert').replace(/_/g, ' '),
    description: String(raw.message ?? ''),
    category: String(raw.astrologerName ?? 'Astrologer'),
    time: createdAt ? new Date(createdAt).toLocaleString() : 'Recently',
    type,
    icon: type === 'Red' ? 'ⓘ' : '⌁',
  };
}
