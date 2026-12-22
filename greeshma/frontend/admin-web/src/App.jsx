import React, { useState } from 'react';
import Finance from './features/screens/Finance';
import PayoutsDue from './features/screens/PayoutsDue';
import './App.css';

export default function App() {
  const [screen, setScreen] = useState('finance');
  const [activeTab, setActiveTab] = useState('Overview');

  const openPayouts = () => {
    setActiveTab('Payouts');
    setScreen('payouts');
  };

  const returnToFinance = () => {
    setActiveTab('Overview');
    setScreen('finance');
  };

  return (
    <div className="app-shell">
      {screen === 'finance' ? (
        <Finance
          activeTab={activeTab}
          onTabChange={(tab) => {
            if (tab === 'Payouts') {
              openPayouts();
              return;
            }
            setActiveTab(tab);
          }}
        />
      ) : (
        <PayoutsDue onBack={returnToFinance} />
      )}
      <BottomNavigation />
    </div>
  );
}

function BottomNavigation() {
  const items = [
    { label: 'Home', icon: '⌂' },
    { label: 'Astrologers', icon: '♙' },
    { label: 'Chats', icon: '☎' },
    { label: 'Finance', icon: '▣' },
    { label: 'More', icon: '•••' },
  ];

  return (
    <nav className="bottom-navigation" aria-label="Main navigation">
      {items.map(({ label, icon }) => (
        <div
          className={`nav-item${label === 'Finance' ? ' nav-item-active' : ''}`}
          key={label}
          aria-current={label === 'Finance' ? 'page' : undefined}
        >
          <span className="nav-icon" aria-hidden="true">{icon}</span>
          <span>{label}</span>
        </div>
      ))}
    </nav>
  );
}
