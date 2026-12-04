import { useState } from 'react';
import { authService, errorMessage } from '../services/authService';

export default function LoginForm({ onLoggedIn }) {
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState(null);

  const submit = async (e) => {
    e.preventDefault();
    setError(null);
    try {
      await authService.login(form);
      onLoggedIn();
    } catch (err) {
      setError(errorMessage(err, 'Login failed.'));
    }
  };

  return (
    <form onSubmit={submit} data-testid="login-form">
      <h2>Sign in</h2>
      <label htmlFor="loginEmail">Email</label>
      <input id="loginEmail" type="email" value={form.email}
        onChange={(e) => setForm({ ...form, email: e.target.value })} required />
      <label htmlFor="loginPassword">Password</label>
      <input id="loginPassword" type="password" value={form.password}
        onChange={(e) => setForm({ ...form, password: e.target.value })} required />
      <button id="loginSubmit" type="submit">Login</button>
      {error && <p id="authError" role="alert" className="error">{error}</p>}
    </form>
  );
}
