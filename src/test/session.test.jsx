import { render, screen, act } from '@testing-library/react';
import { AxiosError } from 'axios';
import { vi, test, expect, beforeEach } from 'vitest';
import { api } from '../api/client';
import { tokenStore } from '../api/tokenStore';
import { AuthProvider, useAuth } from '../context/AuthContext';

const ok = (data, config) => ({ data: { success: true, data }, status: 200, statusText: 'OK', headers: {}, config });
const unauthorized = (config) => new AxiosError('401', 'ERR_BAD_REQUEST', config, null,
  { status: 401, data: { success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } }, headers: {}, config });

let calls;
beforeEach(() => { tokenStore.clear(); calls = []; });

// Fake server: /bikes needs the CURRENT access token; /auth/refresh renews it (or refuses).
function server({ refreshWorks = true } = {}) {
  let valid = 'access-NEW';
  api.defaults.adapter = async (config) => {
    calls.push(`${config.method} ${config.url} ${config.headers?.Authorization ?? '-'}`);
    if (config.url === '/auth/refresh') {
      if (!refreshWorks) throw new AxiosError('401', 'ERR_BAD_REQUEST', config, null, { status: 401, data: { error: { code: 'INVALID_REFRESH_TOKEN', message: 'Session expired. Please sign in again.' } }, headers: {}, config });
      await new Promise((r) => setTimeout(r, 20));
      return ok({ accessToken: valid, refreshToken: 'refresh-NEW', user: { id: 1 } }, config);
    }
    if (config.headers?.Authorization === `Bearer ${valid}`) return ok([{ id: 1 }], config);
    throw unauthorized(config);
  };
}

test('an expired access token is renewed silently and the original request succeeds', async () => {
  server(); tokenStore.set('access-OLD', 'refresh-OLD');
  await expect(api.get('/bikes')).resolves.toEqual([{ id: 1 }]);
  expect(calls).toEqual(['get /bikes Bearer access-OLD', 'post /auth/refresh Bearer access-OLD', 'get /bikes Bearer access-NEW']);
  expect(tokenStore.get()).toBe('access-NEW'); expect(tokenStore.getRefresh()).toBe('refresh-NEW');
});

test('ten simultaneous requests with an expired token trigger exactly ONE refresh', async () => {
  server(); tokenStore.set('access-OLD', 'refresh-OLD');
  const all = await Promise.all(Array.from({ length: 10 }, () => api.get('/bikes')));
  expect(all).toHaveLength(10);
  expect(calls.filter((c) => c.includes('/auth/refresh'))).toHaveLength(1);
});

test('when the refresh itself fails: tokens cleared, "session-expired" fired, original 401 surfaced', async () => {
  server({ refreshWorks: false }); tokenStore.set('access-OLD', 'refresh-OLD');
  const fired = vi.fn(); window.addEventListener('session-expired', fired);
  await expect(api.get('/bikes')).rejects.toMatchObject({ status: 401, code: 'UNAUTHORIZED' });
  expect(fired).toHaveBeenCalledTimes(1); expect(tokenStore.get()).toBeNull();
  window.removeEventListener('session-expired', fired);
});

test('login/register/refresh failures are NOT retried (a wrong password must not trigger a refresh loop)', async () => {
  server(); tokenStore.set('access-OLD', 'refresh-OLD');
  api.defaults.adapter = async (config) => { calls.push(config.url); throw unauthorized(config); };
  await expect(api.post('/auth/login', {})).rejects.toMatchObject({ status: 401 });
  expect(calls).toEqual(['/auth/login']);
});

test('without a refresh token a 401 is passed straight through (anonymous visitor)', async () => {
  api.defaults.adapter = async (config) => { calls.push(config.url); throw unauthorized(config); };
  await expect(api.get('/users/me')).rejects.toMatchObject({ status: 401 });
  expect(calls).toEqual(['/users/me']);
});

function Probe() { const { user, signIn } = useAuth(); return <><p>{user ? `in:${user.fullName}` : 'out'}</p><button onClick={() => signIn({ accessToken: 'a', refreshToken: 'r', user: { fullName: 'Asha' } })}>go</button></>; }

test('AuthContext keeps both tokens on sign-in and signs the user out when the session expires', async () => {
  render(<AuthProvider><Probe /></AuthProvider>);
  await act(async () => { screen.getByText('go').click(); });
  expect(screen.getByText('in:Asha')).toBeTruthy(); expect(tokenStore.get()).toBe('a'); expect(tokenStore.getRefresh()).toBe('r');
  await act(async () => { window.dispatchEvent(new Event('session-expired')); });
  expect(screen.getByText('out')).toBeTruthy();
});
