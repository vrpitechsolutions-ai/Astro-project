import React, { useState } from 'react';
import {
  parseBackendResponse,
  setAdminToken,
} from '../auth/adminAuth';
import './AdminLogin.css';

type AdminLoginProps = {
  onLogin: () => void;
  onSignUp: () => void;
};

export default function AdminLogin({ onLogin, onSignUp }: AdminLoginProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [twoFactorCode, setTwoFactorCode] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const response = await fetch('/api/auth/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          email,
          password,
          ...(twoFactorCode ? { twoFactorCode } : {}),
        }),
      });
      const result = await parseBackendResponse<{ accessToken: string }>(response);
      setAdminToken(result.accessToken);
      onLogin();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed.');
    } finally {
      setSubmitting(false);
    }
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
              <input
                id="email"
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

            <div className="form-field">
            <label htmlFor="two-factor-code">Authenticator code (if enabled)</label>
            <div className="input-wrap">
              <input
                id="two-factor-code"
                name="twoFactorCode"
                inputMode="numeric"
                autoComplete="one-time-code"
                placeholder="6-digit code"
                value={twoFactorCode}
                onChange={(event) => setTwoFactorCode(event.target.value)}
              />
            </div>
          </div>

            <button
              className="forgot-password"
              type="button"
              onClick={() => alert('Password reset is not connected yet.')}
            >
              Forgot password?
            </button>
          </div>

          {error && <p role="alert">{error}</p>}
          <button type="submit" className="login-button" disabled={submitting}>
            {submitting ? 'Signing in...' : 'Login'}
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
