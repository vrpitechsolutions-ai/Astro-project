import React, { useState } from 'react';
import { apiClient } from '../services/api/api-client';

type Tab = 'home' | 'kundali' | 'wallet' | 'history' | 'remedies';

export default function App() {
  const [token, setToken] = useState<string | null>(localStorage.getItem('user_token'));
  const [mobile, setMobile] = useState('9876543210');
  const [otp, setOtp] = useState('123456');
  const [tab, setTab] = useState<Tab>('home');
  const [rechargeAmt, setRechargeAmt] = useState(100);
  const [balance, setBalance] = useState(12);

  const handleLogin = async () => {
    try {
      const res = await apiClient.post('/auth/verify-otp', { mobile, otp, role: 'USER' });
      localStorage.setItem('user_token', res.data.token);
      setToken(res.data.token);
    } catch {
      alert('Login failed (ensure backend is running on :5000)');
    }
  };

  if (!token) {
    return (
      <div style={{ maxWidth: 400, margin: '80px auto', padding: 24, background: '#fff', borderRadius: 12, boxShadow: '0 4px 20px rgba(0,0,0,0.08)' }}>
        <h2 style={{ marginTop: 0 }}>AstroConnect — User Login</h2>
        <input value={mobile} onChange={(e) => setMobile(e.target.value)} placeholder="Mobile (+91)" style={{ width: '100%', padding: 10, marginBottom: 12, boxSizing: 'border-box' }} />
        <input value={otp} onChange={(e) => setOtp(e.target.value)} placeholder="OTP (123456)" style={{ width: '100%', padding: 10, marginBottom: 16, boxSizing: 'border-box' }} />
        <button onClick={handleLogin} style={{ width: '100%', padding: 12, background: '#f5b731', border: 'none', borderRadius: 8, fontWeight: 700, cursor: 'pointer' }}>
          Verify & Continue
        </button>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 960, margin: '0 auto', padding: 20 }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <h2 style={{ margin: 0, color: '#1e1b4b' }}>Namaste, User</h2>
        <div style={{ display: 'flex', gap: 8 }}>
          {(['home', 'kundali', 'wallet', 'history', 'remedies'] as Tab[]).map((t) => (
            <button key={t} onClick={() => setTab(t)} style={{ padding: '8px 14px', borderRadius: 8, border: 'none', background: tab === t ? '#4f46e5' : '#e2e8f0', color: tab === t ? '#fff' : '#0f172a', cursor: 'pointer', textTransform: 'capitalize' }}>
              {t}
            </button>
          ))}
        </div>
      </header>

      {tab === 'home' && (
        <div>
          <div style={{ background: '#fef3c7', padding: 16, borderRadius: 10, marginBottom: 16 }}>
            <strong>NEW USER OFFER:</strong> First 5 min only Rs 5 (4:00 low-balance warning enabled)
          </div>
          <h3>Available Astrologers</h3>
          {[
            { name: 'Acharya Ravi', level: 'Expert', rating: 4.9 },
            { name: 'Pt. Meena Devi', level: 'Senior', rating: 4.7 },
            { name: 'Sri Kiran', level: 'Associate', rating: 4.5 },
          ].map((a) => (
            <div key={a.name} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#fff', padding: 16, borderRadius: 10, marginBottom: 10 }}>
              <div>
                <strong>{a.name}</strong>
                <div style={{ fontSize: 13, color: '#64748b' }}>{a.level} | Rs 10/min | ★ {a.rating}</div>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button style={{ background: '#16a34a', color: '#fff', border: 'none', padding: '8px 16px', borderRadius: 8 }}>Call</button>
                <button style={{ background: '#4f46e5', color: '#fff', border: 'none', padding: '8px 16px', borderRadius: 8 }}>Chat</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'kundali' && (
        <div style={{ background: '#fff', padding: 20, borderRadius: 12 }}>
          <h3>My Kundali & Shani Details</h3>
          <p><strong>Lagna:</strong> Leo | <strong>Moon:</strong> Cancer</p>
          <p><strong>Shani (Saturn):</strong> 10th house | <strong>Sade Sati:</strong> Running (2nd phase) | <strong>Dasha:</strong> Saturn-Mercury</p>
          <button style={{ background: '#f5b731', border: 'none', padding: '10px 18px', borderRadius: 8, fontWeight: 700 }}>Download Kundali PDF</button>
        </div>
      )}

      {tab === 'wallet' && (
        <div style={{ background: '#fff', padding: 20, borderRadius: 12 }}>
          <h3>Wallet Balance: Rs {balance.toFixed(2)}</h3>
          <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
            {[100, 200, 500, 1000].map((amt) => (
              <button key={amt} onClick={() => setRechargeAmt(amt)} style={{ padding: '8px 14px', borderRadius: 8, border: '1px solid #cbd5e1', background: rechargeAmt === amt ? '#eef2ff' : '#fff' }}>
                Rs {amt}
              </button>
            ))}
          </div>
          <p>Recharge: Rs {rechargeAmt.toFixed(2)} | GST 18%: Rs {(rechargeAmt * 0.18).toFixed(2)} | <strong>You Pay: Rs {(rechargeAmt * 1.18).toFixed(2)}</strong></p>
          <button onClick={() => setBalance((b) => b + rechargeAmt)} style={{ background: '#f5b731', border: 'none', padding: '10px 20px', borderRadius: 8, fontWeight: 700 }}>
            Pay & Recharge
          </button>
        </div>
      )}

      {tab === 'history' && (
        <div style={{ background: '#fff', padding: 20, borderRadius: 12 }}>
          <h3>Consultation History & AI Summaries</h3>
          <p><strong>Acharya Ravi</strong> (8 min | Career)</p>
          <p style={{ background: '#f1f5f9', padding: 12, borderRadius: 8 }}>AI Summary: Job change delayed by Saturn period. Advised Hanuman Chalisa on Saturdays.</p>
        </div>
      )}

      {tab === 'remedies' && (
        <div style={{ background: '#fff', padding: 20, borderRadius: 12 }}>
          <h3>Remedies & Pooja Quotations</h3>
          <p><strong>Shani Shanti Pooja</strong> — Rs 2,100 (Quote ID: Q-1042)</p>
          <button style={{ background: '#16a34a', color: '#fff', border: 'none', padding: '10px 18px', borderRadius: 8 }}>Pay & Confirm on WhatsApp</button>
        </div>
      )}
    </div>
  );
}
