
import React, { useState } from "react";
import "../../styles/astrologerAlert.css";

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

export default function App() {
  const [activePage, setActivePage] = useState("Alerts");
  const [activeTab, setActiveTab] = useState("Alerts");
  const [filter, setFilter] = useState("All");
  const [alerts, setAlerts] = useState(initialAlerts);
  const [selectedAlert, setSelectedAlert] =
    useState<AlertItem | null>(null);

  const navigation = [
    { icon: "▦", name: "Dashboard" },
    { icon: "☎", name: "Live" },
    { icon: "♧", name: "Astrologers" },
    { icon: "▣", name: "Finance" },
    { icon: "♧", name: "Alerts" },
  ];

  const filteredAlerts = alerts.filter((alert) => {
    if (filter === "All") return true;
    return alert.type === filter;
  });

  const handleLogout = () => {
    if (window.confirm("Are you sure you want to logout?")) {
      window.location.href = "/login";
    }
  };

  const clearAlert = (id: number) => {
    setAlerts((previous) =>
      previous.filter((alert) => alert.id !== id)
    );
    setSelectedAlert(null);
  };

  return (
    <div className="alerts-app">

      {/* LEFT SIDEBAR */}

      <aside className="sidebar">

        <div className="brand">
          <div className="moon">☾</div>
          <h2>
            Astro<span>Connect</span>
          </h2>
        </div>

        <nav className="sidebar-menu">
          {navigation.map((item) => (
            <button
              key={item.name}
              className={`menu-item ${
                activePage === item.name ? "menu-active" : ""
              }`}
              onClick={() => setActivePage(item.name)}
            >
              <span>{item.icon}</span>
              {item.name}
            </button>
          ))}
        </nav>

        <button
          className="sidebar-logout"
          onClick={handleLogout}
        >
          ↪ Logout
        </button>

        <div className="sidebar-footer">
          AstroConnect v1.0
          <br />
          December 2026
        </div>

      </aside>

      {/* RIGHT MAIN CONTENT */}

      <main className="alerts-main">

        {/* HEADER */}

        <header className="alerts-header">
          <div className="header-title">
            <span className="header-back">←</span>
            <h2>{activePage}</h2>
          </div>

          <span className="admin-badge">ADMIN</span>
        </header>

        {activePage === "Alerts" ? (

          <div className="alerts-content">

            {/* TOP TABS */}

            <div className="top-tabs">

              <button
                className={
                  activeTab === "Alerts" ? "tab-active" : ""
                }
                onClick={() => setActiveTab("Alerts")}
              >
                Alerts
              </button>

              <button
                className={
                  activeTab === "Audit log" ? "tab-active" : ""
                }
                onClick={() => setActiveTab("Audit log")}
              >
                Audit log
              </button>

            </div>

            {activeTab === "Alerts" ? (

              <>

                {/* FILTERS */}

                <div className="alert-filters">

                  <button
                    className={
                      filter === "All" ? "filter-active" : ""
                    }
                    onClick={() => setFilter("All")}
                  >
                    All ({alerts.length})
                  </button>

                  <button
                    className={
                      filter === "Amber" ? "amber-active" : ""
                    }
                    onClick={() => setFilter("Amber")}
                  >
                    <span className="amber-dot"></span>
                    Amber ({alerts.filter(a => a.type === "Amber").length})
                  </button>

                  <button
                    className={
                      filter === "Red" ? "red-active" : ""
                    }
                    onClick={() => setFilter("Red")}
                  >
                    <span className="red-dot"></span>
                    Red ({alerts.filter(a => a.type === "Red").length})
                  </button>

                </div>

                {/* ALERT CARDS */}

                <section className="alerts-list">

                  {filteredAlerts.length === 0 ? (

                    <div className="no-alerts">
                      <span>✓</span>
                      <h3>No alerts found</h3>
                      <p>There are no alerts in this category.</p>
                    </div>

                  ) : (

                    filteredAlerts.map((alert) => (

                      <article
                        className="alert-card"
                        key={alert.id}
                        onClick={() => setSelectedAlert(alert)}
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

                      </article>

                    ))

                  )}

                </section>

              </>

            ) : (

              /* AUDIT LOG */

              <section className="audit-list">

                <div className="audit-heading">
                  <h3>Recent activity</h3>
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

        ) : (

          <div className="other-page">
            <h2>{activePage}</h2>
            <p>Selected {activePage} section.</p>
            <button onClick={() => setActivePage("Alerts")}>
              Back to Alerts
            </button>
          </div>

        )}

      </main>

      {/* ALERT DETAILS POPUP */}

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
