import { initials } from '../utils/records';

export function ThemeToggle({ theme, onToggle }) {
  const next = theme === 'dark' ? 'light' : 'dark';
  return (
    <button type="button" id="themeToggle" className="icon-btn" onClick={onToggle}
      aria-label={`Switch to ${next} theme`} title={`Switch to ${next} theme`}>
      {theme === 'dark' ? '☀️' : '🌙'}
    </button>
  );
}

export default function Navbar({ name, role, view, onView, theme, onToggleTheme, onLogout }) {
  return (
    <header className="navbar">
      <div className="navbar-inner">
        <div className="brand"><span className="brand-mark">ST</span><span className="brand-name">StudentTeacher</span></div>
        <nav className="nav-links" aria-label="Main">
          <button type="button" id="navRecords" className={view === 'records' ? 'active' : ''} onClick={() => onView('records')}>Records</button>
          <button type="button" id="navProfile" className={view === 'profile' ? 'active' : ''} onClick={() => onView('profile')}>Profile</button>
        </nav>
        <div className="nav-right">
          <ThemeToggle theme={theme} onToggle={onToggleTheme} />
          <span className="avatar" aria-hidden="true">{initials(name)}</span>
          <span className="who">
            <span id="userInfo" className="who-name">{name}</span>
            <span id="userRole" className={`role-badge role-${(role || '').toLowerCase()}`}>{role}</span>
          </span>
          <button type="button" id="logout" className="btn btn-ghost" onClick={onLogout}>Logout</button>
        </div>
      </div>
    </header>
  );
}
