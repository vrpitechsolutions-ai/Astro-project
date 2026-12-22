import React from 'react';

const topAstrologers = [
  { name: 'Acharya Ravi', level: 'Expert', rating: 4.9, calls: 1420 },
  { name: 'Pt. Meena Devi', level: 'Senior', rating: 4.7, calls: 860 },
  { name: 'Sri Kiran', level: 'Associate', rating: 4.5, calls: 240 },
  { name: 'Guru Sai', level: 'Expert', rating: 4.8, calls: 1210 },
];

export default function App() {
  return (
    <div style={{ maxWidth: 1100, margin: '0 auto', padding: '24px 16px' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 48 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 40, height: 40, borderRadius: '50%', overflow: 'hidden', border: '1.5px solid #f5b731', boxShadow: '0 2px 8px rgba(245,183,49,0.28)', flexShrink: 0 }}>
            <img src="/logo.png" alt="AstroConnect" style={{ width: '116%', height: '116%', marginLeft: '-8%', marginTop: '-8%', display: 'block', objectFit: 'cover' }} />
          </div>
          <h2 style={{ color: '#f5b731', margin: 0 }}>AstroConnect</h2>
        </div>
        <div style={{ display: 'flex', gap: 16 }}>
          <a href="#how-it-works" style={{ color: '#cbd5e1', textDecoration: 'none' }}>How it works</a>
          <a href="#pricing" style={{ color: '#cbd5e1', textDecoration: 'none' }}>Pricing</a>
          <a href="#top-astrologers" style={{ color: '#cbd5e1', textDecoration: 'none' }}>Astrologers</a>
        </div>
      </header>

      <section style={{ textAlign: 'center', padding: '48px 16px', background: '#1a1446', borderRadius: 16 }}>
        <span style={{ background: '#f5b731', color: '#0f0b29', padding: '4px 12px', borderRadius: 999, fontWeight: 700, fontSize: 13 }}>
          NEW USER OFFER: First 5 min only Rs 5
        </span>
        <h1 style={{ fontSize: 40, margin: '16px 0' }}>Talk to verified astrologers in minutes</h1>
        <p style={{ color: '#cbd5e1', maxWidth: 640, margin: '0 auto 24px' }}>
          Free Auto-Kundali & Shani details, Audio/Chat consultations, AI continuity summaries, and WhatsApp pooja remedies.
        </p>
        <button style={{ background: '#f5b731', color: '#0f0b29', border: 'none', padding: '14px 28px', borderRadius: 10, fontWeight: 700, fontSize: 16, cursor: 'pointer' }}>
          Get the App
        </button>
      </section>

      <section id="how-it-works" style={{ marginTop: 48 }}>
        <h2>How it works</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16 }}>
          {['1. Sign up with birth details', '2. Pick an astrologer', '3. Call or chat (Rs 10/min)', '4. Get WhatsApp remedies'].map((step) => (
            <div key={step} style={{ background: '#1a1446', padding: 20, borderRadius: 12 }}>
              <strong>{step}</strong>
            </div>
          ))}
        </div>
      </section>

      <section id="top-astrologers" style={{ marginTop: 48 }}>
        <h2>Top-rated Astrologers</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16 }}>
          {topAstrologers.map((a) => (
            <div key={a.name} style={{ background: '#1a1446', padding: 20, borderRadius: 12 }}>
              <h3 style={{ margin: '0 0 6px' }}>{a.name}</h3>
              <p style={{ margin: 0, color: '#f5b731' }}>{a.level} | ★ {a.rating}</p>
              <small style={{ color: '#94a3b8' }}>{a.calls} calls</small>
            </div>
          ))}
        </div>
      </section>

      <footer style={{ marginTop: 64, paddingTop: 24, borderTop: '1px solid #2e266d', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, color: '#94a3b8' }}>
        <span>© 2026 AstroConnect</span>
        <span>Download App | Astrologer Login | Admin Login | Contact on WhatsApp</span>
      </footer>
    </div>
  );
}
