import React, { useState } from 'react';
import './AdminLogin.css';

type AdminLoginProps = {
  onLogin: () => void;
  onSignUp: () => void;
};

export default function AdminLogin({ onLogin, onSignUp }: AdminLoginProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    alert('Login UI is ready. Backend authentication is not connected yet.');
    onLogin();
  };

  return (
    <main className="login-page">
      <section className="login-content" aria-labelledby="login-title">
        <header className="login-header">
          <div className="brand">
            <span className="brand-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none">
                <path d="M12 3.2 19 6v5.1c0 4.5-2.8 7.7-7 9.7-4.2-2-7-5.2-7-9.7V6l7-2.8Z" />
                <path d="m9.4 12.1 1.7 1.7 3.7-4" />
              </svg>
            </span>
            <span>Astro connect</span>
          </div>
          <span className="admin-badge">ADMIN</span>
        </header>

        <h1 id="login-title">Admin console</h1>
        <p className="subtitle">
          Sign in with your administrator credentials, and confirm your 6-digit
          authenticator code.
        </p>

        <form className="login-form" onSubmit={handleSubmit}>
          <div className="form-field">
            <label htmlFor="email">Email</label>
            <div className="input-wrap">
              <svg className="field-icon" viewBox="0 0 16 16" aria-hidden="true">
                <rect x="2.25" y="3.5" width="11.5" height="9" rx="1.5" />
                <path d="m3 4.5 5 4 5-4" />
              </svg>
              <input
                id="email"
                className="email-input"
                name="email"
                type="email"
                autoComplete="username"
                placeholder="admin@astroconnect.io"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />
            </div>
          </div>

          <div className="form-field">
            <label htmlFor="password">Password</label>
            <div className="input-wrap password-wrap">
              <input
                id="password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="Enter your password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
              />
              <button
                className="password-toggle"
                type="button"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                aria-pressed={showPassword}
                onClick={() => setShowPassword((visible) => !visible)}
              >
                <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                  <path d="M2.2 10s2.7-4.2 7.8-4.2 7.8 4.2 7.8 4.2-2.7 4.2-7.8 4.2S2.2 10 2.2 10Z" />
                  <circle cx="10" cy="10" r="2" />
                  {showPassword && <path d="m3 3 14 14" />}
                </svg>
              </button>
            </div>
            <button
              className="forgot-password"
              type="button"
              onClick={() => alert('Password reset is not connected yet.')}
            >
              Forgot password?
            </button>
          </div>

          <button type="submit" className="login-button">
            Login
          </button>
          <p className="signup-prompt">
            New to Astro connect?{' '}
            <button
              className="signup-button"
              type="button"
              onClick={onSignUp}
            >
              Sign up
            </button>
          </p>
        </form>
      </section>

      <footer className="security-note">
        <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <path d="M8 1.8 12.5 3.6v3.3c0 2.9-1.8 5-4.5 6.3-2.7-1.3-4.5-3.4-4.5-6.3V3.6L8 1.8Z" />
          <path d="m6.4 7.4 1.1 1.1 2.2-2.3" />
        </svg>
        <span>All actions are audit-logged</span>
      </footer>
    </main>
  );
}
