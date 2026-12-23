
import React, { useState } from "react";
import { RATING_DROP_ASTROLOGERS, type NavTab } from "../../data/mockData";
import { AdminProfileControl } from "../components/AdminProfileControl";
import { Sidebar } from "../components/Sidebar";
import "../../styles/liveCall.css";

interface LivecallsProps {
  onNavigate: (tab: NavTab) => void;
  onLogout: () => void;
}

type CallType = "Audio" | "Chat" | "Video";

interface LiveCall {
  id: number;
  name: string;
  astrologer: string;
  duration: string;
  type: CallType;
  status: string;
}

const initialCalls: LiveCall[] = [
  { id: 1, name: "Priya S.", astrologer: "Acharya Ravi", duration: "04:32", type: "Audio", status: "Normal" },
  { id: 2, name: "Anil R.", astrologer: "Pt. Meena", duration: "08:10", type: "Chat", status: "Low balance" },
  { id: 3, name: "Kavya M.", astrologer: "Sri Kiran", duration: "02:45", type: "Video", status: "Normal" },
  { id: 4, name: "Rohan V.", astrologer: "Guru Sai", duration: "00:48", type: "Audio", status: "Short call" },
  { id: 5, name: "Meera N.", astrologer: "Acharya Ravi", duration: "11:20", type: "Chat", status: "Normal" },
  { id: 6, name: "Vikram D.", astrologer: "Pt. Meena", duration: "05:15", type: "Video", status: "Low balance" },
];

export default function Livecalls({ onNavigate, onLogout }: LivecallsProps) {
  const [filter, setFilter] = useState("All");
  const [calls, setCalls] = useState(initialCalls);
  const [selectedCall, setSelectedCall] = useState<LiveCall | null>(null);
  const [updated, setUpdated] = useState("Updated just now");
  const [toast, setToast] = useState("");

  const showToast = (message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(""), 2500);
  };

  const filteredCalls = calls.filter((call) => {
    if (filter === "All") return true;
    if (filter === "Flagged") return call.status !== "Normal";
    return call.type === filter;
  });

  const summaryMetrics = [
    { label: "Audio sessions", value: calls.filter((call) => call.type === "Audio").length },
    { label: "Chat sessions", value: calls.filter((call) => call.type === "Chat").length },
    { label: "Video sessions", value: calls.filter((call) => call.type === "Video").length },
    { label: "Flagged sessions", value: calls.filter((call) => call.status !== "Normal").length },
  ];

  const refreshCalls = () => {
    setCalls([...initialCalls]);
    setUpdated("Updated just now");
    showToast("Live calls refreshed!");
  };

  return (
    <div className="web-shell live-shell">
      <Sidebar
        liveCount={86}
        flaggedCount={RATING_DROP_ASTROLOGERS.length}
        activeTab="monitor"
        onNavigate={onNavigate}
      />
      <div className="live-app">

      {/* HEADER */}
      <header className="live-header">
        <h2>Live Monitor</h2>
        <AdminProfileControl onLogout={onLogout} />
      </header>

      {/* MAIN CONTENT */}
      <main className="live-content">

        <div className="live-heading">
          <h1>
            <span className="live-dot"></span>
            86 live calls
          </h1>
          <span className="live-updated">{updated}</span>
        </div>

        <section className="live-summary-grid" aria-label="Live session summary">
          {summaryMetrics.map(({ label, value }) => (
            <article className="live-summary-card" key={label}>
              <span>{label}</span>
              <strong>{value}</strong>
              <span className="live-summary-caption">Current monitoring queue</span>
            </article>
          ))}
        </section>

        <div className="live-toolbar">
          <div className="filter-container" aria-label="Filter live sessions">
            {["All", "Audio", "Chat", "Video", "Flagged"].map((item) => (
              <button
                key={item}
                type="button"
                aria-pressed={filter === item}
                className={`filter-btn ${filter === item ? "selected" : ""}`}
                onClick={() => setFilter(item)}
              >
                {item}
              </button>
            ))}
          </div>
          <button className="refresh-info" type="button" onClick={refreshCalls}>
            ↻ &nbsp; Refresh sessions
          </button>
        </div>

        <section className="live-table-card" aria-label="Active live sessions">
          <div className="live-table-heading">
            <div>
              <h2>Active sessions</h2>
              <p>{filteredCalls.length} sessions in the current view</p>
            </div>
          </div>

          {filteredCalls.length === 0 ? (
            <div className="empty-state">No calls available in this category.</div>
          ) : (
            <>
              <div className="live-table-scroll">
                <table className="live-table">
                  <thead>
                    <tr>
                      <th scope="col">Customer / astrologer</th>
                      <th scope="col">Channel</th>
                      <th scope="col">Duration</th>
                      <th scope="col">Status</th>
                      <th scope="col"><span className="sr-only">Action</span></th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredCalls.map((call) => (
                      <tr key={call.id}>
                        <td>
                          <div className="live-session-person">
                            <span className={`call-icon ${call.type.toLowerCase()}`} aria-hidden="true">
                              {call.type === "Audio" ? "☎" : call.type === "Chat" ? "▤" : "▣"}
                            </span>
                            <span className="live-session-name">
                              <strong>{call.name}</strong>
                              <span>{call.astrologer}</span>
                            </span>
                          </div>
                        </td>
                        <td><span className={`live-channel-pill ${call.type.toLowerCase()}`}>{call.type}</span></td>
                        <td className="live-table-duration">{call.duration}</td>
                        <td>
                          <span
                            className={`call-status ${
                              call.status === "Normal"
                                ? "normal"
                                : call.status === "Low balance"
                                  ? "low"
                                  : "short"
                            }`}
                          >
                            {call.status}
                          </span>
                        </td>
                        <td className="live-table-action">
                          <button type="button" onClick={() => setSelectedCall(call)}>
                            Inspect
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="call-list">
                {filteredCalls.map((call) => (
                  <button
                    className="call-card"
                    key={call.id}
                    onClick={() => setSelectedCall(call)}
                  >
                    <div className={`call-icon ${call.type.toLowerCase()}`}>
                      {call.type === "Audio" ? "☎" : call.type === "Chat" ? "▤" : "▣"}
                    </div>
                    <div className="caller-info">
                      <h3>{call.name}</h3>
                      <p>{call.astrologer}</p>
                    </div>
                    <span className="call-duration">{call.duration}</span>
                    <span
                      className={`call-status ${
                        call.status === "Normal"
                          ? "normal"
                          : call.status === "Low balance"
                            ? "low"
                            : "short"
                      }`}
                    >
                      {call.status}
                    </span>
                    <span className="arrow">›</span>
                  </button>
                ))}
              </div>
            </>
          )}
        </section>

      </main>

      {/* CALL DETAILS POPUP */}
      {selectedCall && (
        <div
          className="popup-overlay"
          onClick={() => setSelectedCall(null)}
        >
          <div
            className="call-popup"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="close-popup"
              onClick={() => setSelectedCall(null)}
            >
              ×
            </button>

            <h2>Live Call Details</h2>

            <div className="popup-details">
              <p>Customer</p>
              <h3>{selectedCall.name}</h3>

              <p>Astrologer</p>
              <h3>{selectedCall.astrologer}</h3>

              <p>Call Type</p>
              <h3>{selectedCall.type}</h3>

              <p>Duration</p>
              <h3>{selectedCall.duration}</h3>

              <p>Status</p>
              <h3>{selectedCall.status}</h3>
            </div>

            <button
              className="close-button"
              onClick={() => setSelectedCall(null)}
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* TOAST */}
      {toast && (
        <div className="toast-message">
          ✓ {toast}
          <button onClick={() => setToast("")}>×</button>
        </div>
      )}

      </div>
    </div>
  );
}
