import React, { useState } from 'react';

type Page = 'dashboard' | 'live-call' | 'earnings' | 'remedies';

export default function App() {
  const [page, setPage] = useState<Page>('dashboard');
  const [callActive, setCallActive] = useState(true);
  const [audioOn, setAudioOn] = useState(true);
  const [chatOn, setChatOn] = useState(true);

  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      <aside style={{ width: 220, background: '#130e36', color: '#fff', padding: 20 }}>
        <h2 style={{ color: '#f5b731', marginTop: 0 }}>AstroConnect</h2>
        {(['dashboard', 'live-call', 'earnings', 'remedies'] as Page[]).map((p) => (
          <button key={p} onClick={() => setPage(p)} style={{ display: 'block', width: '100%', textAlign: 'left', padding: '10px 12px', marginBottom: 8, background: page === p ? '#4f46e5' : 'transparent', color: '#fff', border: 'none', borderRadius: 8, cursor: 'pointer', textTransform: 'capitalize' }}>
            {p.replace('-', ' ')}
          </button>
        ))}
      </aside>

      <main style={{ flex: 1, padding: 24 }}>
        {page === 'dashboard' && (
          <div>
            <h2>Astrologer Dashboard</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 24 }}>
              <div style={{ background: '#fff', padding: 16, borderRadius: 10 }}>Calls: <strong>1,420</strong></div>
              <div style={{ background: '#fff', padding: 16, borderRadius: 10 }}>Avg Duration: <strong>8m 12s</strong></div>
              <div style={{ background: '#fff', padding: 16, borderRadius: 10 }}>Rating: <strong>4.9 / 5</strong></div>
              <div style={{ background: '#fff', padding: 16, borderRadius: 10 }}>Level: <strong>Expert</strong></div>
            </div>
            <div style={{ background: '#fff', padding: 16, borderRadius: 10 }}>
              <h3>Availability</h3>
              <label style={{ marginRight: 16 }}>
                <input type="checkbox" checked={audioOn} onChange={(e) => setAudioOn(e.target.checked)} /> Audio
              </label>
              <label>
                <input type="checkbox" checked={chatOn} onChange={(e) => setChatOn(e.target.checked)} /> Chat
              </label>
            </div>
          </div>
        )}

        {page === 'live-call' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h2 style={{ margin: 0 }}>Live Call Console</h2>
              <button onClick={() => setCallActive(!callActive)} style={{ background: callActive ? '#dc2626' : '#16a34a', color: '#fff', border: 'none', padding: '10px 18px', borderRadius: 8, cursor: 'pointer' }}>
                {callActive ? 'End Call (Auto-Hide)' : 'Simulate Call Start'}
              </button>
            </div>
            {callActive ? (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, userSelect: 'none' }}>
                <div style={{ background: '#fff', padding: 16, borderRadius: 10 }}>
                  <h3>User Kundali & Shani (Visible During Call)</h3>
                  <p>Lagna: Leo | Moon: Cancer</p>
                  <p>Shani: 10th house | Sade Sati: 2nd phase | Dasha: Saturn-Mercury</p>
                </div>
                <div style={{ background: '#fef3c7', padding: 16, borderRadius: 10 }}>
                  <h3>AI Summary (VIEW ONLY - No Copy/Export)</h3>
                  <p>Nov 12 - Acharya Ravi: Job change delayed by Saturn period. Remedy: Hanuman Chalisa.</p>
                </div>
              </div>
            ) : (
              <div style={{ background: '#fff', padding: 24, borderRadius: 10, color: '#64748b' }}>
                Call ended. Kundali and AI past-history summary are automatically hidden.
              </div>
            )}
          </div>
        )}

        {page === 'earnings' && (
          <div style={{ background: '#fff', padding: 20, borderRadius: 10 }}>
            <h2>Earnings & Payouts</h2>
            <p>This month: <strong>Rs 18,240</strong> (Expert slab: Rs 6/min)</p>
            <button style={{ background: '#4f46e5', color: '#fff', border: 'none', padding: '10px 16px', borderRadius: 8 }}>Download Statement PDF</button>
          </div>
        )}

        {page === 'remedies' && (
          <div style={{ background: '#fff', padding: 20, borderRadius: 10 }}>
            <h2>Send Pooja Quotation (WhatsApp)</h2>
            <p>Select Pooja & Amount to generate Quote ID (Q-xxxx) and send via WhatsApp.</p>
          </div>
        )}
      </main>
    </div>
  );
}
