import React from 'react';

const tabs = ['Overview', 'Payouts', 'GST'];

export default function Finance({ activeTab, onTabChange }) {
  return (
    <>
      <header className="finance-header">
        <h1>Finance</h1>
        <span className="admin-badge">ADMIN</span>
      </header>

      <div className="finance-tabs" role="tablist" aria-label="Finance sections">
        {tabs.map((tab) => (
          <button
            aria-selected={activeTab === tab}
            className={`finance-tab${activeTab === tab ? ' finance-tab-active' : ''}`}
            key={tab}
            onClick={() => onTabChange(tab)}
            role="tab"
            type="button"
          >
            {tab}
          </button>
        ))}
      </div>

      <main className="finance-content">
        <section className="panel revenue-panel">
          <h2>Revenue split (today)</h2>
          <p className="panel-subtitle">Gross billing across all live &amp; completed calls</p>
          <div className="revenue-breakdown">
            <div
              className="revenue-donut"
              role="img"
              aria-label="Total revenue ₹1.90L: Astrologers ₹82,000, Platform ₹73,800, GST ₹34,200"
            >
              <div className="donut-center">
                <span>Total</span>
                <strong>₹1.90L</strong>
              </div>
            </div>
            <ul className="revenue-legend">
              <li><span className="legend-dot legend-astrologers" />Astrologers <strong>₹82,000</strong></li>
              <li><span className="legend-dot legend-platform" />Platform <strong>₹73,800</strong></li>
              <li><span className="legend-dot legend-gst" />GST (18%) <strong>₹34,200</strong></li>
            </ul>
          </div>
        </section>

        <section className="panel rate-panel">
          <div className="panel-heading">
            <h2>Active rate rules</h2>
            <button className="text-button" type="button">Edit</button>
          </div>
          <p>Rate ₹10/min | GST 18% | New user first 5 min ₹5 | New astrologer first 5 min+ ₹10</p>
        </section>

        <section className="panel gst-panel">
          <div className="panel-heading">
            <h2>GST report</h2>
            <span className="today-badge">Today</span>
          </div>
          <p>₹34,200 – collected from users only (18%)</p>
          <button className="button button-gold export-button" type="button">
            <span aria-hidden="true">▤</span>
            Export report CSV
          </button>
        </section>
      </main>
    </>
  );
}
