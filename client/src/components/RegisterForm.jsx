import { useState } from 'react';
import { authService, errorMessage } from '../services/authService';

const empty = { name: '', dob: '', designation: 'Student', email: '', password: '' };

export default function RegisterForm({ onRegistered }) {
  const [form, setForm] = useState(empty);
  const [error, setError] = useState(null);
  const [message, setMessage] = useState(null);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    try {
      await authService.register(form);
      setMessage('Registered. You can log in now.');
      setForm(empty);
      onRegistered?.();
    } catch (err) {
      setError(errorMessage(err, 'Registration failed.'));
    }
  };

  return (
    <form onSubmit={submit} data-testid="register-form">
      <h2>Create account</h2>
      <label htmlFor="regName">Name</label>
      <input id="regName" value={form.name} onChange={set('name')} required />
      <label htmlFor="regDob">Date of birth</label>
      <input id="regDob" type="date" value={form.dob} onChange={set('dob')} required />
      <label htmlFor="regRole">Designation</label>
      <select id="regRole" value={form.designation} onChange={set('designation')}>
        <option value="Student">Student</option>
        <option value="Teacher">Teacher</option>
      </select>
      <label htmlFor="regEmail">Email</label>
      <input id="regEmail" type="email" value={form.email} onChange={set('email')} required />
      <label htmlFor="regPassword">Password</label>
      <input id="regPassword" type="password" minLength={6} value={form.password} onChange={set('password')} required />
      <button id="registerSubmit" type="submit">Register</button>
      {message && <p id="authMessage" role="status" className="ok">{message}</p>}
      {error && <p id="authError" role="alert" className="error">{error}</p>}
    </form>
  );
}
