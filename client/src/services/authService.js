import http from './http';

export const authService = {
  async login({ email, password }) {
    const { data } = await http.post('/auth/login', { email, password });
    localStorage.setItem('token', data.token);
    localStorage.setItem('role', data.role);
    localStorage.setItem('name', data.name);
    return data;
  },
  async register(payload) {
    const { data } = await http.post('/auth/register', payload);
    return data;
  },
  logout() { localStorage.clear(); },
  isLoggedIn() { return !!localStorage.getItem('token'); },
  getRole() { return localStorage.getItem('role'); },
  getName() { return localStorage.getItem('name'); },
  isTeacher() { return localStorage.getItem('role') === 'Teacher'; }
};

// Pulls the server's message out of an axios error, with a fallback.
export const errorMessage = (err, fallback) => err?.response?.data?.message || fallback;
