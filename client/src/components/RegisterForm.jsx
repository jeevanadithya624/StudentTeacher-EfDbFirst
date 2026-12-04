import { useState } from 'react';
import { authService, errorMessage } from '../services/authService';
import { passwordStrength } from '../utils/records';

const empty = { name: '', dob: '', designation: 'Student', email: '', password: '' };

export default function RegisterForm({ onRegistered }) {
  const [form, setForm] = useState(empty);
  const [error, setError] = useState(null);
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const strength = passwordStrength(form.password);
  const today = new Date().toISOString().slice(0, 10);

  const submit = async (e) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await authService.register(form);
      setForm(empty);
      onRegistered?.();
    } catch (err) {
      setError(errorMessage(err, 'Registration failed.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} data-testid="register-form" className="card auth-form">
      <h2>Create account</h2>
      <p className="muted">Teachers manage records; students can view them.</p>
      <label htmlFor="regName">Name</label>
      <input id="regName" value={form.name} onChange={set('name')} required maxLength={100} />
      <div className="row-2">
        <div>
          <label htmlFor="regDob">Date of birth</label>
          <input id="regDob" type="date" max={today} value={form.dob} onChange={set('dob')} required />
        </div>
        <div>
          <label htmlFor="regRole">Designation</label>
          <select id="regRole" value={form.designation} onChange={set('designation')}>
            <option value="Student">Student</option>
            <option value="Teacher">Teacher</option>
          </select>
        </div>
      </div>
      <label htmlFor="regEmail">Email</label>
      <input id="regEmail" type="email" autoComplete="username" value={form.email} onChange={set('email')} required />
      <label htmlFor="regPassword">Password</label>
      <div className="password-field">
        <input id="regPassword" type={showPassword ? 'text' : 'password'} autoComplete="new-password" minLength={6}
          value={form.password} onChange={set('password')} required />
        <button type="button" className="link-btn" aria-pressed={showPassword} aria-label={showPassword ? 'Hide password' : 'Show password'}
          onClick={() => setShowPassword((s) => !s)}>{showPassword ? 'Hide' : 'Show'}</button>
      </div>
      <div className="strength" data-score={strength.score} aria-hidden="true"><span /></div>
      <small id="pwStrength" className="muted">{strength.label ? `Password strength: ${strength.label}` : 'Use at least 6 characters.'}</small>
      <button id="registerSubmit" type="submit" className="btn btn-primary btn-block" disabled={busy}>Register</button>
      {error && <p id="authError" role="alert" className="banner banner-error">{error}</p>}
    </form>
  );
}
