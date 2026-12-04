import { useEffect, useState } from 'react';
import { authService } from './services/authService';
import LoginForm from './components/LoginForm';
import RegisterForm from './components/RegisterForm';
import RecordList from './components/RecordList';
import Profile from './components/Profile';
import Navbar, { ThemeToggle } from './components/Navbar';
import './styles.css';

const initialTheme = () => {
  try {
    const saved = localStorage.getItem('theme');
    if (saved === 'dark' || saved === 'light') return saved;
  } catch { /* storage unavailable */ }
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
};

export default function App() {
  const [loggedIn, setLoggedIn] = useState(authService.isLoggedIn());
  const [mode, setMode] = useState('login');
  const [view, setView] = useState('records');
  const [notice, setNotice] = useState(null);
  const [theme, setTheme] = useState(initialTheme);

  // Theme: applied to <html data-theme> and remembered across visits.
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem('theme', theme); } catch { /* ignore */ }
  }, [theme]);

  // The http layer fires this when the JWT has expired.
  useEffect(() => {
    const onExpired = () => {
      setLoggedIn(false);
      setMode('login');
      setNotice('Your session expired. Please log in again.');
    };
    window.addEventListener('auth-expired', onExpired);
    return () => window.removeEventListener('auth-expired', onExpired);
  }, []);

  const toggleTheme = () => setTheme((t) => (t === 'dark' ? 'light' : 'dark'));
  const logout = () => { authService.logout(); setNotice(null); setView('records'); setLoggedIn(false); };

  if (!loggedIn) {
    return (
      <main className="auth">
        <div className="auth-top"><ThemeToggle theme={theme} onToggle={toggleTheme} /></div>
        <div className="auth-hero">
          <span className="brand-mark brand-mark-lg">ST</span>
          <h1>StudentTeacher</h1>
          <p className="muted">A simple place for teachers to publish records and students to read them.</p>
        </div>
        <nav className="tabs" aria-label="Account">
          <button type="button" id="tabLogin" className={mode === 'login' ? 'active' : ''} onClick={() => setMode('login')}>Login</button>
          <button type="button" id="tabRegister" className={mode === 'register' ? 'active' : ''} onClick={() => setMode('register')}>Register</button>
        </nav>
        {mode === 'login'
          ? <LoginForm notice={notice} onLoggedIn={() => { setNotice(null); setView('records'); setLoggedIn(true); }} />
          : <RegisterForm onRegistered={() => { setNotice('Account created. Please sign in.'); setMode('login'); }} />}
      </main>
    );
  }

  return (
    <>
      <Navbar name={authService.getName()} role={authService.getRole()} view={view} onView={setView}
        theme={theme} onToggleTheme={toggleTheme} onLogout={logout} />
      <main className="page">
        {view === 'records' ? <RecordList isTeacher={authService.isTeacher()} /> : <Profile />}
      </main>
    </>
  );
}
