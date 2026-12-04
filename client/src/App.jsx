import { useState } from 'react';
import { authService } from './services/authService';
import LoginForm from './components/LoginForm';
import RegisterForm from './components/RegisterForm';
import RecordList from './components/RecordList';
import './styles.css';

export default function App() {
  const [loggedIn, setLoggedIn] = useState(authService.isLoggedIn());
  const [mode, setMode] = useState('login');

  const logout = () => { authService.logout(); setLoggedIn(false); };

  if (!loggedIn) {
    return (
      <main className="auth">
        <h1>StudentTeacher</h1>
        <nav>
          <button id="tabLogin" className={mode === 'login' ? 'active' : ''} onClick={() => setMode('login')}>Login</button>
          <button id="tabRegister" className={mode === 'register' ? 'active' : ''} onClick={() => setMode('register')}>Register</button>
        </nav>
        {mode === 'login'
          ? <LoginForm onLoggedIn={() => setLoggedIn(true)} />
          : <RegisterForm onRegistered={() => setMode('login')} />}
      </main>
    );
  }

  return (
    <main>
      <header>
        <h1>StudentTeacher</h1>
        <span id="userInfo">{authService.getName()} (<span id="userRole">{authService.getRole()}</span>)</span>
        <button id="logout" onClick={logout}>Logout</button>
      </header>
      <RecordList isTeacher={authService.isTeacher()} />
    </main>
  );
}
