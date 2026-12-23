import React, { useState } from 'react';

type AdminPage = 'dashboard' | 'astrologers' | 'finance' | 'settings';

export default function App() {
  const [page, setPage] = useState<AdminPage>('dashboard');

  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      <aside style={{ width: 220, background: '#0f0b29', color: '#fff', padding: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
          <div style={{ width: 38, height: 38, borderRadius: '50%', overflow: 'hidden', border: '1.5px solid #f5b731', boxShadow: '0 2px 8px rgba(245,183,49,0.28)', flexShrink: 0 }}>
            <img src="/logo.png" alt="AstroConnect" style={{ width: '116%', height: '116%', marginLeft: '-8%', marginTop: '-8%', display: 'block', objectFit: 'cover' }} />
          </div>
          <h2 style={{ color: '#f5b731', margin: 0 }}>Admin</h2>
        </div>
        {(['dashboard', 'astrologers', 'finance', 'settings'] as AdminPage[]).map((p) => (
          <button key={p} onClick={() => setPage(p)} style={{ display: 'block', width: '100%', textAlign: 'left', padding: '10px 12px', marginBottom: 8, background: page === p ? '#4f46e5' : 'transparent', color: '#fff', border: 'none', borderRadius: 8, cursor: 'pointer', textTransform: 'capitalize' }}>
            {p}
          </button>
        ))}
      </aside>

      <main style={{ flex: 1, padding: 24 }}>
        {page === 'dashboard' && (
          <div>
            <h2>Admin Dashboard</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16 }}>
              <div style={{ background: '#fff', padding: 16, borderRadius: 10 }}>Active Users: <strong>12,480</strong></div>
              <div style={{ background: '#fff', padding: 16, borderRadius: 10 }}>Live Calls: <strong>86</strong></div>
              <div style={{ background: '#fff', padding: 16, borderRadius: 10 }}>Revenue Today: <strong>Rs 1.9L</strong></div>
              <div style={{ background: '#fff', padding: 16, borderRadius: 10 }}>GST Collected: <strong>Rs 34k</strong></div>
            </div>
          </div>
        )}

        {page === 'astrologers' && (
          <div style={{ background: '#fff', padding: 20, borderRadius: 10 }}>
            <h2>Astrologer Management & Ranking</h2>
            <p>Approve pending applicants, assign levels (Associate / Senior / Expert), and monitor priority scores (40% Rating, 20% Avg 8m, 20% Calls, 20% Repeat).</p>
          </div>
        )}

        {page === 'finance' && (
          <div style={{ background: '#fff', padding: 20, borderRadius: 10 }}>
            <h2>Finance, GST & Payouts</h2>
            <p>Total GST Collected (18% from users): <strong>Rs 34,200</strong></p>
            <button style={{ background: '#4f46e5', color: '#fff', border: 'none', padding: '10px 16px', borderRadius: 8 }}>Export Monthly GST CSV</button>
          </div>
        )}

        {page === 'settings' && (
          <div style={{ background: '#fff', padding: 20, borderRadius: 10 }}>
            <h2>Rates, Slabs & Video Access</h2>
            <p>Base Rate: Rs 10/min | Split: 50/50 | GST: 18% | New User Offer: 5 min @ Rs 5</p>
          </div>
        )}
      </main>
    </div>
  );
}
