
import React, { useState } from "react";
import { RATING_DROP_ASTROLOGERS, type NavTab } from "../../data/mockData";
import { Sidebar } from "../components/Sidebar";
import "../../styles/liveCall.css";

interface LivecallsProps {
  onNavigate: (tab: NavTab) => void;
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

export default function Livecalls({ onNavigate }: LivecallsProps) {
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
        <span className="admin-badge">ADMIN</span>
      </header>

      {/* MAIN CONTENT */}
      <main className="live-content">

        <div className="live-heading">
          <h1>
            <span className="live-dot"></span>
            86 live calls
          </h1>
        </div>

        {/* FILTER BUTTONS */}
        <div className="filter-container">
          {["All", "Audio", "Chat", "Video", "Flagged"].map((item) => (
            <button
              key={item}
              className={`filter-btn ${filter === item ? "selected" : ""}`}
              onClick={() => setFilter(item)}
            >
              {item}
            </button>
          ))}
        </div>

        {/* REFRESH */}
        <button className="refresh-info" onClick={refreshCalls}>
          ↻ &nbsp; Pull to refresh · {updated}
        </button>

        {/* LIVE CALL LIST */}
        <section className="call-list">

          {filteredCalls.length === 0 ? (
            <div className="empty-state">
              No calls available in this category.
            </div>
          ) : (
            filteredCalls.map((call) => (
              <button
                className="call-card"
                key={call.id}
                onClick={() => setSelectedCall(call)}
              >
                <div className={`call-icon ${call.type.toLowerCase()}`}>
                  {call.type === "Audio" ? "☎" :
                   call.type === "Chat" ? "▤" : "▣"}
                </div>

                <div className="caller-info">
                  <h3>{call.name}</h3>
                  <p>{call.astrologer}</p>
                </div>

                <span className="call-duration">
                  {call.duration}
                </span>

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
            ))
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
