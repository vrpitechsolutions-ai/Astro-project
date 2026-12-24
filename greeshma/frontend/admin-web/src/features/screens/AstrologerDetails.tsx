
import React, { useEffect, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { RATING_DROP_ASTROLOGERS, type NavTab } from "../../data/mockData";
import { updateStoredAstrologer } from "../Astrologers-Page/services/astrologerService";
import type { Astrologer } from "../Astrologers-Page/types/astrologer";
import { AdminProfileControl } from "../components/AdminProfileControl";
import { Sidebar } from "../components/Sidebar";
// @ts-ignore - CSS imports are handled by the app bundler
import "../../styles/astrologerDetailsPortal.css";

export default function AstrologerDetails({
  astrologer,
  onNavigate,
  onLogout,
  onAstrologerUpdated,
}: {
  astrologer: Astrologer;
  onNavigate: (tab: NavTab) => void;
  onLogout: () => void;
  onAstrologerUpdated?: (updated: Astrologer) => void;
}) {
  const [level, setLevel] = useState(astrologer.role || "Senior");
  const [status, setStatus] = useState(astrologer.status);
  const [payout, setPayout] = useState("28.4");
  const [expanded, setExpanded] = useState("Performance trend");
  const [modal, setModal] = useState("");
  const [toast, setToast] = useState("");

  const [newLevel, setNewLevel] = useState("Expert");
  const [newPayout, setNewPayout] = useState("28.4");

  useEffect(() => {
    setLevel(astrologer.role || "Senior");
    setStatus(astrologer.status);
  }, [astrologer]);
  const totalMinutes = astrologer.averageDuration === null
    ? "–"
    : Math.round(astrologer.calls * astrologer.averageDuration).toLocaleString("en-IN");

  const notify = (message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(""), 3000);
  };

  const persistUpdate = (patch: Partial<Astrologer>): boolean => {
    try {
      const updated = updateStoredAstrologer(astrologer.id, patch);
      if (updated) {
        onAstrologerUpdated?.(updated);
      }
      return true;
    } catch {
      notify("Failed to save astrologer update");
      return false;
    }
  };

  const saveAction = () => {
    if (modal === "promote") {
      if (!persistUpdate({ role: "Expert" })) return;
      setLevel("Expert");
      notify("Promoted successfully!");
    } else if (modal === "level") {
      if (!persistUpdate({ role: newLevel })) return;
      setLevel(newLevel);
      notify("Level updated successfully!");
    } else if (modal === "payout") {
      if (!newPayout || Number(newPayout) <= 0) {
        notify("Enter a valid payout amount");
        return;
      }
      setPayout(newPayout);
      notify("Payout updated successfully!");
    } else if (modal === "suspend") {
      if (!persistUpdate({ status: "Suspended" })) return;
      setStatus("Suspended");
      notify("Astrologer suspended!");
    } else if (modal === "reinstate") {
      if (!persistUpdate({ status: "Active", rejectionReason: null })) return;
      setStatus("Active");
      notify("Astrologer returned to service!");
    }

    setModal("");
  };

  const toggle = (name: string) => {
    setExpanded(expanded === name ? "" : name);
  };

  return (
    <div className="web-shell astrologer-details-page">
      <Sidebar
        liveCount={86}
        flaggedCount={RATING_DROP_ASTROLOGERS.length}
        activeTab="astrologers"
        onNavigate={onNavigate}
      />

      <div className="web-workspace">
        <header className="top-header">
          <div className="astrologer-header-left">
            <button
              type="button"
              className="astrologer-back-btn"
              aria-label="Back to Astrologers"
              onClick={() => onNavigate("astrologers")}
            >
              <ArrowLeft size={19} aria-hidden="true" />
            </button>
            <div className="header-context">
              <div className="header-breadcrumb">
                <span>AstroConnect</span>
                <span aria-hidden="true">/</span>
                <span>Astrologers</span>
              </div>
              <h1 className="header-page-title">Astrologer Details</h1>
            </div>
          </div>
          <div className="header-actions">
            <div className="live-pill-btn tabular-nums">
              <span className="live-dot live-dot--pulse" aria-hidden="true" />
              <span>86 live calls</span>
            </div>
            <AdminProfileControl onLogout={onLogout} />
          </div>
        </header>

        <main className="web-main astrologer-details-main">
          <section className="astrologer-profile-card">
            <div className="astrologer-avatar" aria-hidden="true">👩🏻</div>
            <div className="astrologer-profile-copy">
              <h1>{astrologer.name}</h1>
              <div className="astrologer-tags">
                <span className="astrologer-level-tag">{level}</span>
                <span className={`astrologer-status-tag ${status === "Active" ? "is-active" : "is-inactive"}`}>
                  {status}
                </span>
              </div>
            </div>
          </section>

          <section className="astrologer-promotion">
            <div className="astrologer-promotion-copy">
              <span className="astrologer-trend-icon" aria-hidden="true">↗</span>
              <p>
                Eligible for Senior – Expert
                <span>Promotion opportunity</span>
              </p>
            </div>

            <button
              type="button"
              className="astrologer-promote-btn"
              disabled={status === "Suspended"}
              onClick={() => setModal("promote")}
            >
              Promote
            </button>
          </section>

          <section className="astrologer-stats" aria-label="Astrologer performance summary">
            {[
              ["Calls", astrologer.calls.toLocaleString("en-IN")],
              ["Avg min", astrologer.averageDuration === null ? "–" : astrologer.averageDuration.toFixed(1)],
              ["Rating", astrologer.rating === null ? "–" : `⭐ ${astrologer.rating.toFixed(1)}`],
              ["Priority", astrologer.priority === null ? "–" : `P${astrologer.priority}`],
              ["Minutes", totalMinutes],
              ["Payout due", `₹${payout}k`]
            ].map(([name, value]) => (
              <div className="astrologer-stat" key={name}>
                <span>{name}</span>
                <strong>{value}</strong>
              </div>
            ))}
          </section>

          <div className="astrologer-detail-grid">
            <section className="astrologer-detail-card" aria-label="Astrologer details">
              <div className="astrologer-section-heading">
                <h2>Account insights</h2>
                <span>Performance and account history</span>
              </div>

              {["Performance trend", "Reviews", "Payout history", "Audit log"].map((name) => (
                <div className="astrologer-detail-item" key={name}>
                  <button
                    type="button"
                    className="astrologer-detail-toggle"
                    onClick={() => toggle(name)}
                    aria-expanded={expanded === name}
                  >
                    <span>{name}</span>
                    <span className="astrologer-chevron" aria-hidden="true">
                      {expanded === name ? "⌃" : "⌄"}
                    </span>
                  </button>

                  {expanded === name && (
                    <div className="astrologer-detail-content">
                      {name === "Performance trend" && (
                        <>
                          <div className="astrologer-data-row">
                            <span>30-day repeat callers</span>
                            <strong>64% (+6%)</strong>
                          </div>
                          <div className="astrologer-data-row">
                            <span>Missed call rate</span>
                            <strong>1.8%</strong>
                          </div>
                        </>
                      )}
                      {name === "Reviews" && (
                        <>
                          <p>⭐ 4.7 Average rating</p>
                          <p>128 customer reviews</p>
                          <p>Excellent customer feedback</p>
                        </>
                      )}
                      {name === "Payout history" && (
                        <>
                          <p>Last payout: ₹12,500</p>
                          <p>Payment status: Paid</p>
                          <p>Current due: ₹{payout}k</p>
                        </>
                      )}
                      {name === "Audit log" && (
                        <>
                          <p>Profile updated by Admin</p>
                          <p>Current level: {level}</p>
                          <p>Account status: {status}</p>
                        </>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </section>

            <section className="astrologer-actions-card" aria-label="Astrologer account actions">
              <div className="astrologer-section-heading">
                <h2>Account actions</h2>
                <span>Manage this astrologer's account</span>
              </div>
              <button
                type="button"
                className="astrologer-action-btn astrologer-action-btn--primary"
                disabled={status === "Suspended"}
                onClick={() => {
                  setNewLevel(level);
                  setModal("level");
                }}
              >
                Change level
              </button>
              <button
                type="button"
                className="astrologer-action-btn"
                onClick={() => {
                  setNewPayout(payout);
                  setModal("payout");
                }}
              >
                Edit payout slab
              </button>
              {status === "Suspended" ? (
                <button
                  type="button"
                  className="astrologer-action-btn astrologer-action-btn--reinstate"
                  onClick={() => setModal("reinstate")}
                >
                  Return to service
                </button>
              ) : (
                <button
                  type="button"
                  className="astrologer-action-btn astrologer-action-btn--danger"
                  onClick={() => setModal("suspend")}
                >
                  Suspend account
                </button>
              )}
              <button
                type="button"
                className="astrologer-recording-btn"
                onClick={() => setModal("recordings")}
              >
                🎙 View recordings (consent)
              </button>
            </section>
          </div>
        </main>
      </div>

      {/* MODAL */}
      {modal && (
        <div className="modal-overlay" onClick={() => setModal("")}>
          <div
            className="modal-box"
            onClick={(e) => e.stopPropagation()}
          >
            <button type="button" className="modal-close" onClick={() => setModal("")}>
              ×
            </button>

            {modal === "promote" && (
              <>
                <h2>Promote Astrologer</h2>
                <p>Promote {astrologer.name} to Expert level?</p>
                <button type="button" className="modal-primary" onClick={saveAction}>
                  Confirm Promotion
                </button>
              </>
            )}

            {modal === "level" && (
              <>
                <h2>Change Level</h2>
                <label>Select Level</label>
                <select
                  value={newLevel}
                  onChange={(e) => setNewLevel(e.target.value)}
                >
                  <option>Junior</option>
                  <option>Senior</option>
                  <option>Expert</option>
                  <option>Master</option>
                </select>
                <button type="button" className="modal-primary" onClick={saveAction}>
                  Save Changes
                </button>
              </>
            )}

            {modal === "payout" && (
              <>
                <h2>Edit Payout Slab</h2>
                <label>Payout amount (₹ thousands)</label>
                <input
                  type="number"
                  min="0.01"
                  value={newPayout}
                  onChange={(e) => setNewPayout(e.target.value)}
                />
                <button type="button" className="modal-primary" onClick={saveAction}>
                  Update Payout
                </button>
              </>
            )}

            {modal === "suspend" && (
              <>
                <h2>Suspend Astrologer</h2>
                <p>Are you sure you want to suspend this astrologer?</p>
                <button type="button" className="modal-danger" onClick={saveAction}>
                  Confirm Suspend
                </button>
              </>
            )}

            {modal === "reinstate" && (
              <>
                <h2>Return Astrologer to Service</h2>
                <p>Are you sure you want to return {astrologer.name} back to active service?</p>
                <button type="button" className="modal-primary" onClick={saveAction}>
                  Confirm Return to Service
                </button>
              </>
            )}

            {modal === "recordings" && (
              <>
                <h2>View Recordings</h2>
                <p>Recording access requires consent.</p>
                <button
                  type="button"
                  className="modal-primary"
                  onClick={() => {
                    notify("Recording service is not connected yet.");
                    setModal("");
                  }}
                >
                  Continue
                </button>
              </>
            )}

          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          ✓ {toast}
          <button type="button" onClick={() => setToast("")}>×</button>
        </div>
      )}

    </div>
  );
}
