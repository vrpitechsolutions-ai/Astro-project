
import React, { useEffect, useState } from "react";
import {
  getAdminAuthHeaders,
  parseBackendResponse,
} from "../../auth/adminAuth";
import type { NavTab } from "../../data/mockData";
import { AdminProfileControl } from "../components/AdminProfileControl";
import { Sidebar } from "../components/Sidebar";
import "../../styles/levelPortal.css";

interface Level {
  id: number;
  name: string;
  price: number;
  requirement: string;
  color: string;
}

interface LevelProps {
  onNavigate: (tab: NavTab) => void;
  onLogout: () => void;
}

export default function Level({ onNavigate, onLogout }: LevelProps) {
  const [levels, setLevels] = useState<Level[]>([]);
  const [autoPromotion, setAutoPromotion] = useState(false);
  const [editingLevel, setEditingLevel] = useState<Level | null>(null);
  const [editName, setEditName] = useState("");
  const [editPrice, setEditPrice] = useState("");
  const [editRequirement, setEditRequirement] = useState("");
  const [toast, setToast] = useState("");
  const [flaggedCount, setFlaggedCount] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const [raw, alerts] = await Promise.all([
          fetch('/api/admin/levels', {
            headers: getAdminAuthHeaders(),
            credentials: 'include',
          }).then(parseBackendResponse<Record<string, unknown>>),
          fetch('/api/admin/astrologers/alerts', {
            headers: getAdminAuthHeaders(),
            credentials: 'include',
          }).then(parseBackendResponse<{ total: number }>),
        ]);
        if (cancelled) return;
        const levelItems = Array.isArray(raw.levels) ? raw.levels : [];
        setLevels(levelItems.map(toLevel));
        setAutoPromotion(!Boolean(raw.promotionRequiresApproval));
        setFlaggedCount(alerts.total);
      } catch (err) {
        if (!cancelled) {
          showToast(err instanceof Error ? err.message : "Unable to load levels.");
        }
      }
    };
    void load();
    return () => { cancelled = true; };
  }, []);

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

  const saveLevel = async () => {
    const price = Number(editPrice);

    if (!editName.trim() || !editRequirement.trim() ||
        !editPrice.trim() || !Number.isFinite(price) || price <= 0) {
      showToast("Please enter valid level details.");
      return;
    }

    if (editingLevel) {
      const field =
        editingLevel.name.toLowerCase() === "associate"
          ? "associatePayout"
          : editingLevel.name.toLowerCase() === "senior"
            ? "seniorPayout"
            : "expertPayout";
      try {
        const headers = getAdminAuthHeaders();
        headers.set('Content-Type', 'application/json');
        await parseBackendResponse(await fetch('/api/admin/levels', {
          method: 'PUT',
          headers,
          credentials: 'include',
          body: JSON.stringify({ [field]: price }),
        }));
        setLevels((previous) =>
          previous.map((level) =>
            level.id === editingLevel.id
              ? { ...level, name: editName.trim(), price, requirement: editRequirement.trim() }
              : level
          )
        );
        setEditingLevel(null);
        showToast("Level updated successfully!");
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Unable to update level.");
      }
    }
  };

  const saveSettings = async () => {
    try {
      const headers = getAdminAuthHeaders();
      headers.set('Content-Type', 'application/json');
      await parseBackendResponse(await fetch('/api/admin/levels', {
        method: 'PUT',
        headers,
        credentials: 'include',
        body: JSON.stringify({
          promotionRequiresApproval: !autoPromotion,
        }),
      }));
      showToast("Payout settings saved successfully!");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Unable to save settings.");
    }
  };

  return (
    <div className="web-shell levels-page">
      <Sidebar
        liveCount={0}
        flaggedCount={flaggedCount}
        activeTab="levels"
        onNavigate={onNavigate}
      />

      <div className="web-workspace">
        <header className="top-header">
          <div className="header-context">
            <div className="header-breadcrumb">
              <span>AstroConnect</span>
              <span aria-hidden="true">/</span>
              <span>Operations</span>
            </div>
            <h1 className="header-page-title">Levels</h1>
          </div>
          <div className="header-actions">
            <div className="live-pill-btn tabular-nums">
              <span className="live-dot live-dot--pulse" aria-hidden="true" />
              <span>0 live calls</span>
            </div>
            <AdminProfileControl onLogout={onLogout} />
          </div>
        </header>

        <main className="web-main levels-main">
          <section className="levels-content">
            <div className="levels-section-heading">
              <div>
                <h2>Payout levels</h2>
                <p>Manage rates and eligibility for astrologers.</p>
              </div>
              <span>{levels.length} active tiers</span>
            </div>

            <div className="level-list">
              {levels.map((level) => (
                <article className="level-card" key={level.id}>
                  <div className="level-top">
                    <div className="level-info">
                      <span className={`level-tag ${level.color}`}>
                        {level.name}
                      </span>
                      <h3>₹{level.price.toFixed(2)}<span>/min</span></h3>
                    </div>
                    <button
                      type="button"
                      className="edit-button"
                      onClick={() => openEdit(level)}
                    >
                      Edit
                    </button>
                  </div>
                  <p className="level-requirement">{level.requirement}</p>
                </article>
              ))}
            </div>

            <section className="promotion-card">
              <div className="promotion-info">
                <h3>Auto-promotion vs admin approval</h3>
                <p>
                  {autoPromotion
                    ? "Automatic promotion enabled for eligible astrologers."
                    : "Admin approval required · Eligible astrologers queued for review"}
                </p>
              </div>
              <button
                type="button"
                className={`toggle-switch ${autoPromotion ? "toggle-on" : ""}`}
                role="switch"
                aria-checked={autoPromotion}
                aria-label="Toggle automatic promotion"
                onClick={() => setAutoPromotion(!autoPromotion)}
              >
                <span></span>
              </button>
            </section>
          </section>

          <footer className="save-footer">
            <button type="button" className="save-button" onClick={saveSettings}>
              ▣ &nbsp; Save settings
            </button>
          </footer>
        </main>
      </div>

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
              type="button"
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
                type="button"
                className="cancel-button"
                onClick={() => setEditingLevel(null)}
              >
                Cancel
              </button>

              <button
                type="button"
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
          <button type="button" onClick={() => setToast("")}>×</button>
        </div>
      )}

    </div>
  );
}

function toLevel(raw: Record<string, unknown>, index: number): Level {
  const code = String(raw.code ?? 'ASSOCIATE');
  const minCalls = Number(raw.minCalls ?? 0);
  const minRating = Number(raw.minRating ?? 0);
  return {
    id: index + 1,
    name: code.charAt(0) + code.slice(1).toLowerCase(),
    price: Number(raw.payoutPerMin ?? 0),
    requirement:
      minCalls > 0
        ? `${minCalls}+ calls, ${minRating}+ rating`
        : 'Entry level',
    color: code.toLowerCase(),
  };
}
