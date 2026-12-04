import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import http from '../services/http';
import LoginForm from '../components/LoginForm';

jest.mock('../services/http', () => ({
  __esModule: true,
  default: { get: jest.fn(), post: jest.fn() }
}));

describe('LoginForm', () => {
  beforeEach(() => { jest.clearAllMocks(); localStorage.clear(); });

  async function fillAndSubmit() {
    await userEvent.type(screen.getByLabelText('Email'), 'teacher@test.com');
    await userEvent.type(screen.getByLabelText('Password'), 'Teacher@123');
    await userEvent.click(screen.getByRole('button', { name: /login/i }));
  }

  test('successful login calls onLoggedIn and stores the JWT', async () => {
    http.post.mockResolvedValue({ data: { token: 'jwt', role: 'Teacher', name: 'Demo' } });
    const onLoggedIn = jest.fn();
    render(<LoginForm onLoggedIn={onLoggedIn} />);
    await fillAndSubmit();
    await screen.findByTestId('login-form');
    expect(onLoggedIn).toHaveBeenCalledTimes(1);
    expect(localStorage.getItem('token')).toBe('jwt');
  });

  test('failed login shows the server message and does not call onLoggedIn', async () => {
    http.post.mockRejectedValue({ response: { status: 401, data: { message: 'Invalid email or password.' } } });
    const onLoggedIn = jest.fn();
    render(<LoginForm onLoggedIn={onLoggedIn} />);
    await fillAndSubmit();
    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password.');
    expect(onLoggedIn).not.toHaveBeenCalled();
  });

  test('Show/Hide toggles the password field type', async () => {
    render(<LoginForm onLoggedIn={jest.fn()} />);
    const input = screen.getByLabelText('Password');
    expect(input).toHaveAttribute('type', 'password');
    await userEvent.click(screen.getByRole('button', { name: /show password/i }));
    expect(input).toHaveAttribute('type', 'text');
    await userEvent.click(screen.getByRole('button', { name: /hide password/i }));
    expect(input).toHaveAttribute('type', 'password');
  });

  test('shows a notice passed in by the app (e.g. after registering)', () => {
    render(<LoginForm onLoggedIn={jest.fn()} notice="Account created. Please sign in." />);
    expect(screen.getByRole('status')).toHaveTextContent('Account created');
  });
});
