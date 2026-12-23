import React, { useState } from 'react';
import ReactDOM from 'react-dom/client';
import './styles/global.css';
import App from './App.tsx';
import AdminLogin from './app/AdminLogin';
import AdminSignup from './app/AdminSignup';

function AdminWeb() {
  const [page, setPage] = useState<'login' | 'signup' | 'dashboard'>(() =>
    import.meta.env.DEV && window.location.pathname === '/levels'
      ? 'dashboard'
      : 'login',
  );

  if (page === 'dashboard') {
    return <App onLogout={() => setPage('login')} />;
  }

  return page === 'signup' ? (
    <AdminSignup onLogin={() => setPage('login')} />
  ) : (
    <AdminLogin
      onLogin={() => setPage('dashboard')}
      onSignUp={() => setPage('signup')}
    />
  );
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <AdminWeb />
  </React.StrictMode>,
);

