import { useState } from 'react';
import { authService, errorMessage } from '../services/authService';

export default function LoginForm({ onLoggedIn, notice }) {
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState(null);
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await authService.login(form);
      onLoggedIn();
    } catch (err) {
      setError(errorMessage(err, 'Login failed.'));
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} data-testid="login-form" className="card auth-form">
      <h2>Welcome back</h2>
      <p className="muted">Sign in to continue.</p>
      {notice && <p id="authMessage" role="status" className="banner banner-ok">{notice}</p>}
      <label htmlFor="loginEmail">Email</label>
      <input id="loginEmail" type="email" autoComplete="username" value={form.email}
        onChange={(e) => setForm({ ...form, email: e.target.value })} required />
      <label htmlFor="loginPassword">Password</label>
      <div className="password-field">
        <input id="loginPassword" type={showPassword ? 'text' : 'password'} autoComplete="current-password" value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })} required />
        <button type="button" className="link-btn" aria-pressed={showPassword} aria-label={showPassword ? 'Hide password' : 'Show password'}
          onClick={() => setShowPassword((s) => !s)}>{showPassword ? 'Hide' : 'Show'}</button>
      </div>
      <button id="loginSubmit" type="submit" className="btn btn-primary btn-block" disabled={busy}>Login</button>
      {error && <p id="authError" role="alert" className="banner banner-error">{error}</p>}
    </form>
  );
}
