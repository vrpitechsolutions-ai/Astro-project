
import React, { useState } from "react";
// @ts-ignore - Vite/TypeScript CSS import declarations are configured by the bundler.
import "../../styles/levels.css";

interface Level {
  id: number;
  name: string;
  price: number;
  requirement: string;
  color: string;
}

const initialLevels: Level[] = [
  {
    id: 1,
    name: "Associate",
    price: 4,
    requirement: "Entry: new or <100 calls",
    color: "associate",
  },
  {
    id: 2,
    name: "Senior",
    price: 5,
    requirement: "100+ calls, 4.3+",
    color: "senior",
  },
  {
    id: 3,
    name: "Expert",
    price: 6,
    requirement: "500+ calls, 4.6+",
    color: "expert",
  },
];

export default function Levels() {
  const [activePage, setActivePage] = useState("Levels");
  const [levels, setLevels] = useState(initialLevels);
  const [autoPromotion, setAutoPromotion] = useState(false);
  const [editingLevel, setEditingLevel] = useState<Level | null>(null);
  const [editName, setEditName] = useState("");
  const [editPrice, setEditPrice] = useState("");
  const [editRequirement, setEditRequirement] = useState("");
  const [toast, setToast] = useState("");

  const navigation = [
    { icon: "▦", name: "Dashboard" },
    { icon: "☎", name: "Live" },
    { icon: "♧", name: "Astrologers" },
    { icon: "▣", name: "Finance" },
    { icon: "♧", name: "Alerts" },
    { icon: "★", name: "Levels" },
  ];

  const showToast = (message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(""), 2500);
  };

  const openEdit = (level: Level) => {
    setEditingLevel(level);
    setEditName(level.name);
    setEditPrice(String(level.price));
    setEditRequirement(level.requirement);
  };

  const saveLevel = () => {
    const price = Number(editPrice);

    if (!editName.trim() || !editRequirement.trim() ||
        !editPrice.trim() || !Number.isFinite(price) || price <= 0) {
      showToast("Please enter valid level details.");
      return;
    }

    if (editingLevel) {
      setLevels((previous) =>
        previous.map((level) =>
          level.id === editingLevel.id
            ? {
                ...level,
                name: editName.trim(),
                price,
                requirement: editRequirement.trim(),
              }
            : level
        )
      );
    }

    setEditingLevel(null);
    showToast("Level updated successfully!");
  };

  const saveSettings = () => {
    showToast("Payout settings saved successfully!");
  };

  const handleLogout = () => {
    if (window.confirm("Are you sure you want to logout?")) {
      window.location.href = "/login";
    }
  };

  return (
    <div className="levels-app">

      {/* SIDEBAR */}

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

      {/* MAIN CONTENT */}

      <main className="levels-main">

        {/* HEADER */}

        <header className="levels-header">
          <div className="levels-heading">
            <span>←</span>
            <div>
              <h2>{activePage}</h2>
              <p>Payout slabs & promotion rules</p>
            </div>
          </div>

          <span className="admin-badge">ADMIN</span>
        </header>

        {activePage === "Levels" ? (

          <>

            {/* LEVEL CARDS */}

            <section className="levels-content">

              <div className="level-list">

                {levels.map((level) => (

                  <article className="level-card" key={level.id}>

                    <div className="level-top">

                      <div className="level-info">

                        <span className={`level-tag ${level.color}`}>
                          {level.name}
                        </span>

                        <h3>
                          ₹{level.price.toFixed(2)}/min
                        </h3>

                      </div>

                      <button
                        className="edit-button"
                        onClick={() => openEdit(level)}
                      >
                        Edit
                      </button>

                    </div>

                    <p className="level-requirement">
                      {level.requirement}
                    </p>

                  </article>

                ))}

              </div>

              {/* PROMOTION SETTINGS */}

              <div className="promotion-card">

                <div className="promotion-info">
                  <h3>Auto-promotion vs admin approval</h3>

                  <p>
                    {autoPromotion
                      ? "Automatic promotion enabled for eligible astrologers."
                      : "Admin approval required · Eligible astrologers queued for review"}
                  </p>
                </div>

                <button
                  className={`toggle-switch ${
                    autoPromotion ? "toggle-on" : ""
                  }`}
                  role="switch"
                  aria-checked={autoPromotion}
                  aria-label="Toggle automatic promotion"
                  onClick={() => setAutoPromotion(!autoPromotion)}
                >
                  <span></span>
                </button>

              </div>

            </section>

            {/* FIXED SAVE BUTTON */}

            <div className="save-footer">
              <button
                className="save-button"
                onClick={saveSettings}
              >
                ▣ &nbsp; Save
              </button>
            </div>

          </>

        ) : (

          <div className="other-page">
            <h2>{activePage}</h2>
            <p>Selected {activePage} section.</p>
            <button onClick={() => setActivePage("Levels")}>
              Back to Levels
            </button>
          </div>

        )}

      </main>

      {/* EDIT LEVEL MODAL */}

      {editingLevel && (

        <div
          className="modal-overlay"
          onClick={() => setEditingLevel(null)}
        >

          <div
            className="edit-modal"
            onClick={(e) => e.stopPropagation()}
          >

            <button
              className="modal-close"
              onClick={() => setEditingLevel(null)}
            >
              ×
            </button>

            <h2>Edit Level</h2>

            <label>Level name</label>
            <input
              type="text"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
            />

            <label>Payout per minute (₹)</label>
            <input
              type="number"
              min="0.01"
              step="0.01"
              value={editPrice}
              onChange={(e) => setEditPrice(e.target.value)}
            />

            <label>Eligibility requirement</label>
            <input
              type="text"
              value={editRequirement}
              onChange={(e) => setEditRequirement(e.target.value)}
            />

            <div className="modal-actions">

              <button
                className="cancel-button"
                onClick={() => setEditingLevel(null)}
              >
                Cancel
              </button>

              <button
                className="save-edit-button"
                onClick={saveLevel}
              >
                Save Changes
              </button>

            </div>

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
  );
}
