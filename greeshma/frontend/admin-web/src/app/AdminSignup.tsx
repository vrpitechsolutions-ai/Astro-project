import React, { useState } from 'react';
import './AdminLogin.css';
import './AdminSignup.css';

type AdminSignupProps = {
  onLogin: () => void;
};

export default function AdminSignup({ onLogin }: AdminSignupProps) {
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setError(
      'Account creation is unavailable in the existing backend authentication flow. Use an existing admin account.',
    );
  };

  return (
    <main className="login-page">
      <section className="login-content" aria-labelledby="signup-title">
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

        <h1 id="signup-title">Create admin account</h1>
        <p className="subtitle">
          Sign up for access to the Astro connect admin console.
        </p>

        <form className="login-form" onSubmit={handleSubmit}>
          {/* <div className="form-field">
            <label htmlFor="signup-name">Name</label>
            <div className="input-wrap">
              <input
                id="signup-name"
                name="name"
                type="text"
                autoComplete="name"
                placeholder="Admin name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                required
              />
            </div>
          </div> */}
          <div className="form-field">
            <label htmlFor="signup-email">Email</label>
            <div className="input-wrap">
              {/* <svg className="field-icon" viewBox="0 0 16 16" aria-hidden="true">
                <rect x="2.25" y="3.5" width="11.5" height="9" rx="1.5" />
                <path d="m3 4.5 5 4 5-4" />
              </svg> */}
              <input
                id="signup-email"
                className="email-input"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="you@astroconnect.io"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />
            </div>
          </div>

          <div className="form-field">
            <label htmlFor="signup-password">Password</label>
            <div className="input-wrap">
              <input
                id="signup-password"
                name="password"
                type="password"
                autoComplete="new-password"
                placeholder="Create a password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
              />
            </div>
          </div>

          <div className="form-field">
            <label htmlFor="confirm-password">Confirm password</label>
            <div className="input-wrap">
              <input
                id="confirm-password"
                name="confirmPassword"
                type="password"
                autoComplete="new-password"
                placeholder="Enter your password again"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                required
              />
            </div>
          </div>

          {error && (
            <p className="signup-error" role="alert">
              {error}
            </p>
          )}

          <button type="submit" className="login-button">
            Sign up
          </button>
          <p className="signup-prompt">
            Already have an account?{' '}
            <button
              className="signup-button"
              type="button"
              onClick={onLogin}
            >
              Log in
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
