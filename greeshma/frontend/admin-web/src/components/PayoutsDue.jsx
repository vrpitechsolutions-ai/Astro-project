import React, { useState } from 'react';

const payouts = [
  { id: 'ravi', name: 'Acharya Ravi', minutes: '11,640', rate: 6, amount: 69840 },
  { id: 'meena', name: 'Pt. Meena Devi', minutes: '6,880', rate: 5, amount: 34400 },
  { id: 'kiran', name: 'Sri Kiran', minutes: '1,536', rate: 4, amount: 6144 },
];

const formatRupees = (amount) => amount.toLocaleString('en-IN');

export default function PayoutsDue({ onBack }) {
  const [selectedIds, setSelectedIds] = useState(() => payouts.map(({ id }) => id));
  const allSelected = selectedIds.length === payouts.length;
  const selectedTotal = payouts
    .filter(({ id }) => selectedIds.includes(id))
    .reduce((total, payout) => total + payout.amount, 0);

  const togglePayout = (id) => {
    setSelectedIds((current) => (
      current.includes(id)
        ? current.filter((selectedId) => selectedId !== id)
        : [...current, id]
    ));
  };

  const toggleAll = () => {
    setSelectedIds(allSelected ? [] : payouts.map(({ id }) => id));
  };

  return (
    <>
      <header className="payout-header">
        <button className="back-button" onClick={onBack} type="button" aria-label="Back to Finance">
          ←
        </button>
        <div className="payout-title">
          <h1>Payouts due</h1>
          <p>Cycle: 14 Dec – 20 Dec</p>
        </div>
        <span className="admin-badge">ADMIN</span>
      </header>

      <main className="payout-content">
        <div className="selection-row">
          <label className="checkbox-label select-all-label">
            <input checked={allSelected} onChange={toggleAll} type="checkbox" />
            <span>Select all (3)</span>
          </label>
          <span className="verified-label">Verified bank accounts</span>
        </div>

        <div className="payout-list">
          {payouts.map((payout) => {
            const checked = selectedIds.includes(payout.id);
            return (
              <label className="payout-card" key={payout.id}>
                <input
                  checked={checked}
                  onChange={() => togglePayout(payout.id)}
                  type="checkbox"
                />
                <span className="payout-details">
                  <strong>{payout.name}</strong>
                  <span>{payout.minutes} min · Rs {payout.rate}/min</span>
                </span>
                <strong className="payout-amount">₹{formatRupees(payout.amount)}</strong>
              </label>
            );
          })}
        </div>
      </main>

      <div className="payout-footer">
        <div className="payout-totals">
          <span>{selectedIds.length} astrologers selected</span>
          <span>Total <strong>₹{formatRupees(selectedTotal)}</strong></span>
        </div>
        <button className="button button-gold process-button" type="button">
          <span aria-hidden="true">▣</span>
          Process selected payouts
        </button>
        <button className="button button-outline download-button" type="button">
          <span aria-hidden="true">▤</span>
          Download payout sheet
        </button>
      </div>
    </>
  );
}
