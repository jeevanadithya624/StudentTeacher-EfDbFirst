import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import http from '../services/http';
import App from '../App';

jest.mock('../services/http', () => ({
  __esModule: true,
  default: { get: jest.fn(), post: jest.fn() }
}));

const loginAs = (role, name = 'Test User') => {
  localStorage.setItem('token', 'jwt');
  localStorage.setItem('role', role);
  localStorage.setItem('name', name);
};

describe('App shell', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    localStorage.clear();
    delete document.documentElement.dataset.theme;
    http.get.mockImplementation((url) =>
      Promise.resolve({ data: url === '/auth/me'
        ? { id: 2, name: 'Test User', email: 'student@test.com', role: 'Student', dob: '2004-03-10' }
        : [{ id: 1, title: 'Algebra', description: 'Equations', createdAt: '2026-01-01T00:00:00Z' }] }));
  });

  test('logged-out users see the login form with a Register tab', () => {
    render(<App />);
    expect(screen.getByTestId('login-form')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Register' })).toBeInTheDocument();
  });

  test('theme toggle switches light/dark and is remembered', async () => {
    render(<App />);
    const before = document.documentElement.dataset.theme;
    expect(['light', 'dark']).toContain(before);

    await userEvent.click(screen.getByRole('button', { name: /switch to/i }));
    const after = document.documentElement.dataset.theme;
    expect(after).not.toBe(before);
    expect(localStorage.getItem('theme')).toBe(after);
  });

  test('logged-in student sees the navbar with their role and read-only records', async () => {
    loginAs('Student');
    render(<App />);
    expect(await screen.findByText('Algebra', { selector: '.rec-title' })).toBeInTheDocument();
    expect(screen.getByText('Student', { selector: '#userRole' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /add record/i })).not.toBeInTheDocument();
  });

  test('Profile tab loads the profile from the API', async () => {
    loginAs('Student');
    render(<App />);
    await screen.findByText('Algebra', { selector: '.rec-title' });
    await userEvent.click(screen.getByRole('button', { name: 'Profile' }));
    expect(await screen.findByText('student@test.com')).toBeInTheDocument();
  });

  test('logout returns to the login screen but keeps the theme', async () => {
    loginAs('Teacher');
    render(<App />);
    await screen.findByText('Algebra', { selector: '.rec-title' });
    const theme = document.documentElement.dataset.theme;

    await userEvent.click(screen.getByRole('button', { name: 'Logout' }));
    expect(screen.getByTestId('login-form')).toBeInTheDocument();
    expect(localStorage.getItem('token')).toBeNull();
    expect(localStorage.getItem('theme')).toBe(theme);
  });

  test('an expired session sends the user back to login with a message', async () => {
    loginAs('Teacher');
    render(<App />);
    await screen.findByText('Algebra', { selector: '.rec-title' });

    act(() => { window.dispatchEvent(new Event('auth-expired')); });

    expect(await screen.findByText(/session expired/i)).toBeInTheDocument();
    expect(screen.getByTestId('login-form')).toBeInTheDocument();
  });
});
