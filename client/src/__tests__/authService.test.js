import http from '../services/http';
import { authService, errorMessage } from '../services/authService';

jest.mock('../services/http', () => ({
  __esModule: true,
  default: { get: jest.fn(), post: jest.fn() }
}));

describe('authService', () => {
  beforeEach(() => { jest.clearAllMocks(); localStorage.clear(); });

  test('login success stores token, role and name', async () => {
    http.post.mockResolvedValue({ data: { token: 'jwt', role: 'Teacher', name: 'Priya' } });
    await authService.login({ email: 'a@b.com', password: 'x' });
    expect(http.post).toHaveBeenCalledWith('/auth/login', { email: 'a@b.com', password: 'x' });
    expect(localStorage.getItem('token')).toBe('jwt');
    expect(authService.isLoggedIn()).toBe(true);
    expect(authService.isTeacher()).toBe(true);
  });

  test('login failure stores nothing and exposes the server message', async () => {
    const err = { response: { status: 401, data: { message: 'Invalid email or password.' } } };
    http.post.mockRejectedValue(err);
    await expect(authService.login({ email: 'a@b.com', password: 'bad' })).rejects.toBe(err);
    expect(authService.isLoggedIn()).toBe(false);
    expect(errorMessage(err, 'fallback')).toBe('Invalid email or password.');
  });

  test('student role is not a teacher', async () => {
    http.post.mockResolvedValue({ data: { token: 'jwt', role: 'Student', name: 'Arjun' } });
    await authService.login({ email: 's@b.com', password: 'x' });
    expect(authService.isTeacher()).toBe(false);
  });

  test('logout clears the session but keeps the theme preference', async () => {
    localStorage.setItem('token', 'jwt');
    localStorage.setItem('theme', 'dark');
    authService.logout();
    expect(authService.isLoggedIn()).toBe(false);
    expect(localStorage.getItem('theme')).toBe('dark');
  });

  test('getProfile calls /auth/me and returns the data', async () => {
    http.get.mockResolvedValue({ data: { email: 'a@b.com', role: 'Teacher' } });
    await expect(authService.getProfile()).resolves.toEqual({ email: 'a@b.com', role: 'Teacher' });
    expect(http.get).toHaveBeenCalledWith('/auth/me');
  });

  test('errorMessage falls back when the error has no server message', () => {
    expect(errorMessage(new Error('network'), 'Login failed.')).toBe('Login failed.');
  });
});
