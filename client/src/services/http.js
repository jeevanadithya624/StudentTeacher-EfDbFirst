import axios from 'axios';

// Single axios instance; the interceptors attach the JWT and handle expired sessions.
const http = axios.create({ baseURL: '/api' });

http.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// A 401 on any call except login/register means the token expired or is invalid:
// clear the session and tell the app so it can show the login screen.
http.interceptors.response.use(
  (response) => response,
  (error) => {
    const url = error?.config?.url || '';
    if (error?.response?.status === 401 && !/\/auth\/(login|register)/.test(url)) {
      ['token', 'role', 'name'].forEach((k) => localStorage.removeItem(k));
      window.dispatchEvent(new Event('auth-expired'));
    }
    return Promise.reject(error);
  }
);

export default http;
