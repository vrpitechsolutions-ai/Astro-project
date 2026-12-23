
import React, { useState } from "react";
import { RATING_DROP_ASTROLOGERS, type NavTab } from "../../data/mockData";
import { DetailModal } from "../components/DetailModal";
import { Sidebar } from "../components/Sidebar";
// @ts-ignore - CSS imports are handled by the app bundler
import "../../styles/astrologerDetails.css";

export default function AstrologerDetails({
  onNavigate,
}: {
  onNavigate: (tab: NavTab) => void;
}) {
  const [level, setLevel] = useState("Senior");
  const [status, setStatus] = useState("Active");
  const [payout, setPayout] = useState("28.4");
  const [expanded, setExpanded] = useState("Performance trend");
  const [modal, setModal] = useState("");
  const [showAdminProfile, setShowAdminProfile] = useState(false);
  const [toast, setToast] = useState("");

  const [newLevel, setNewLevel] = useState("Expert");
  const [newPayout, setNewPayout] = useState("28.4");

  const notify = (message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(""), 3000);
  };

  const saveAction = () => {
    if (modal === "promote") {
      setLevel("Expert");
      notify("Promoted successfully!");
    } else if (modal === "level") {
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
      setStatus("Suspended");
      notify("Astrologer suspended!");
    }

    setModal("");
  };

  const toggle = (name: string) => {
    setExpanded(expanded === name ? "" : name);
  };

  return (
    <div className="web-shell">
      <Sidebar
        liveCount={86}
        flaggedCount={RATING_DROP_ASTROLOGERS.length}
        activeTab="astrologers"
        onNavigate={onNavigate}
        onOpenProfile={() => setShowAdminProfile(true)}
      />

      {/* MAIN CONTENT */}
      <div className="main-area">

        <header className="header">
          <h2>Astrologer Details</h2>
          <div className="header-admin-actions">
            <span className="admin">ADMIN</span>
            <button
              type="button"
              className="header-profile-chip"
              aria-label="Open admin profile Kamal Patel"
              onClick={() => setShowAdminProfile(true)}
            >
              <span className="avatar-btn">KP</span>
              <span className="header-profile-name">Kamal Patel</span>
            </button>
          </div>
        </header>

        <main className="container">

          {/* PROFILE */}
          <section className="profile">
            <div className="avatar">👩🏻</div>

            <div>
              <h1>Pt. Meena Devi</h1>
              <div className="tags">
                <span className="senior">{level}</span>
                <span className={status === "Active" ? "active" : "inactive"}>
                  {status}
                </span>
              </div>
            </div>
          </section>

          {/* PROMOTION */}
          <section className="promotion">
            <div className="promotion-info">
              <span className="trend-icon">↗</span>
              <p>
                Eligible for Senior – Expert
                <br /> promotion
              </p>
            </div>

            <button
              disabled={status === "Suspended"}
              onClick={() => setModal("promote")}
            >
              Promote
            </button>
          </section>

          {/* STATS */}
          <section className="stats">
            {[
              ["Calls", "860"],
              ["Avg min", "8.0"],
              ["Rating", "⭐ 4.7"],
              ["Priority", "P3"],
              ["Minutes", "6,880"],
              ["Payout due", `₹${payout}k`]
            ].map(([name, value]) => (
              <div className="stat" key={name}>
                <p>{name}</p>
                <h2>{value}</h2>
              </div>
            ))}
          </section>

          {/* DETAILS */}
          <section className="details">

            {[
              "Performance trend",
              "Reviews",
              "Payout history",
              "Audit log"
            ].map((name) => (
              <div className="detail-item" key={name}>

                <button
                  className="detail-title"
                  onClick={() => toggle(name)}
                  aria-expanded={expanded === name}
                >
                  <h3>{name}</h3>
                  <span>{expanded === name ? "⌃" : "⌄"}</span>
                </button>

                {expanded === name && (
                  <div className="detail-content">

                    {name === "Performance trend" && (
                      <>
                        <div className="data-row">
                          <span>30-day repeat callers</span>
                          <strong>64% (+6%)</strong>
                        </div>
                        <div className="data-row">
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

          {/* ACTIONS */}
          <section className="actions">

            <button
              className="change"
              disabled={status === "Suspended"}
              onClick={() => {
                setNewLevel(level);
                setModal("level");
              }}
            >
              Change level
            </button>

            <button
              className="edit"
              onClick={() => {
                setNewPayout(payout);
                setModal("payout");
              }}
            >
              Edit payout slab
            </button>

            <button
              className="suspend"
              disabled={status === "Suspended"}
              onClick={() => setModal("suspend")}
            >
              {status === "Suspended" ? "Suspended" : "Suspend"}
            </button>

            <button
              className="recording"
              onClick={() => setModal("recordings")}
            >
              🎙 View recordings (consent)
            </button>

          </section>

        </main>
      </div>

      {/* MODAL */}
      {modal && (
        <div className="modal-overlay" onClick={() => setModal("")}>
          <div
            className="modal-box"
            onClick={(e) => e.stopPropagation()}
          >
            <button className="modal-close" onClick={() => setModal("")}>
              ×
            </button>

            {modal === "promote" && (
              <>
                <h2>Promote Astrologer</h2>
                <p>Promote Pt. Meena Devi to Expert level?</p>
                <button className="modal-primary" onClick={saveAction}>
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
                <button className="modal-primary" onClick={saveAction}>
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
                <button className="modal-primary" onClick={saveAction}>
                  Update Payout
                </button>
              </>
            )}

            {modal === "suspend" && (
              <>
                <h2>Suspend Astrologer</h2>
                <p>Are you sure you want to suspend this astrologer?</p>
                <button className="modal-danger" onClick={saveAction}>
                  Confirm Suspend
                </button>
              </>
            )}

            {modal === "recordings" && (
              <>
                <h2>View Recordings</h2>
                <p>Recording access requires consent.</p>
                <button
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

      {showAdminProfile && (
        <DetailModal
          title="Admin Profile"
          onClose={() => setShowAdminProfile(false)}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12 }}>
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

      {toast && (
        <div className="toast">
          ✓ {toast}
          <button onClick={() => setToast("")}>×</button>
        </div>
      )}

    </div>
  );
}
