
import React, { useState } from "react";
import { RATING_DROP_ASTROLOGERS, type NavTab } from "../../data/mockData";
import { Sidebar } from "../components/Sidebar";
import "../../styles/level.css";

interface Level {
  id: number;
  name: string;
  price: number;
  requirement: string;
  color: string;
}

interface LevelProps {
  onNavigate: (tab: NavTab) => void;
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

export default function Level({ onNavigate }: LevelProps) {
  const [levels, setLevels] = useState(initialLevels);
  const [autoPromotion, setAutoPromotion] = useState(false);
  const [editingLevel, setEditingLevel] = useState<Level | null>(null);
  const [editName, setEditName] = useState("");
  const [editPrice, setEditPrice] = useState("");
  const [editRequirement, setEditRequirement] = useState("");
  const [toast, setToast] = useState("");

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

  return (
    <div className="web-shell">
      <Sidebar
        liveCount={86}
        flaggedCount={RATING_DROP_ASTROLOGERS.length}
        activeTab="levels"
        onNavigate={onNavigate}
      />

      <main className="levels-main">

        {/* HEADER */}

        <header className="levels-header">
          <div className="levels-heading">
            <div>
              <h2>Levels</h2>
              <p>Payout slabs & promotion rules</p>
            </div>
          </div>

          <span className="admin-badge">ADMIN</span>
        </header>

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
