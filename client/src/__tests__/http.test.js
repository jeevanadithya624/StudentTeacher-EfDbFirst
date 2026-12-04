import http from '../services/http';

// Replace the network layer with a fake adapter so the real interceptors run.
const useAdapter = (impl) => { http.defaults.adapter = impl; };

describe('http interceptors', () => {
  beforeEach(() => localStorage.clear());

  test('attaches the JWT as a Bearer token', async () => {
    localStorage.setItem('token', 'abc.def.ghi');
    let seen;
    useAdapter(async (config) => { seen = config.headers.Authorization; return { data: {}, status: 200, statusText: 'OK', headers: {}, config }; });
    await http.get('/records');
    expect(seen).toBe('Bearer abc.def.ghi');
  });

  test('a 401 on a normal call clears the session and fires auth-expired', async () => {
    ['token', 'role', 'name'].forEach((k) => localStorage.setItem(k, 'x'));
    localStorage.setItem('theme', 'dark');
    const onExpired = jest.fn();
    window.addEventListener('auth-expired', onExpired);
    useAdapter(async (config) => {
      const err = new Error('Unauthorized');
      err.config = config;
      err.response = { status: 401, data: {}, config };
      throw err;
    });

    await expect(http.get('/records')).rejects.toBeTruthy();

    expect(onExpired).toHaveBeenCalledTimes(1);
    expect(localStorage.getItem('token')).toBeNull();
    expect(localStorage.getItem('theme')).toBe('dark'); // preferences survive
    window.removeEventListener('auth-expired', onExpired);
  });

  test('a 401 from login (wrong password) does not count as an expired session', async () => {
    const onExpired = jest.fn();
    window.addEventListener('auth-expired', onExpired);
    useAdapter(async (config) => {
      const err = new Error('Unauthorized');
      err.config = config;
      err.response = { status: 401, data: { message: 'Invalid email or password.' }, config };
      throw err;
    });

    await expect(http.post('/auth/login', {})).rejects.toBeTruthy();
    expect(onExpired).not.toHaveBeenCalled();
    window.removeEventListener('auth-expired', onExpired);
  });
});
