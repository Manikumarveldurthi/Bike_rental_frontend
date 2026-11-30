import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AxiosError } from 'axios';
import { test, expect, beforeEach } from 'vitest';
import { api } from '../api/client';
import { tokenStore } from '../api/tokenStore';
import { AuthProvider } from '../context/AuthContext';
import RequireRole from '../components/auth/RequireRole';
import AdminLayout from '../admin/layouts/AdminLayout';
import Navbar from '../components/layout/Navbar';
import AuthPage from '../pages/Auth/AuthPage';

const admin = { id: 1, fullName: 'Owner', roles: ['ADMIN'] };
const customer = { id: 2, fullName: 'Asha', roles: ['CUSTOMER'] };
const ok = (data, config) => ({ data: { success: true, data }, status: 200, statusText: 'OK', headers: {}, config });

/** Fake backend for /auth/refresh only. */
function refreshServer(mode, user = admin) {
  api.defaults.adapter = async (config) => {
    if (config.url !== '/auth/refresh') throw new Error(`unexpected ${config.url}`);
    if (mode === 'ok') return ok({ accessToken: 'A2', refreshToken: 'R2', user }, config);
    if (mode === 'expired') throw new AxiosError('401', 'ERR_BAD_REQUEST', config, null, { status: 401, data: { error: { code: 'INVALID_REFRESH_TOKEN', message: 'Session expired' } }, headers: {}, config });
    throw new AxiosError('Network Error', 'ERR_NETWORK', config);          // backend unreachable
  };
}

beforeEach(() => { tokenStore.clear(); window.localStorage.clear(); });

const adminRoutes = (path = '/admin') => render(
  <AuthProvider>
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/admin" element={<RequireRole roles={['ADMIN']}><p>admin area</p></RequireRole>} />
        <Route path="/login" element={<p>login page</p>} />
        <Route path="/" element={<p>home page</p>} />
      </Routes>
    </MemoryRouter>
  </AuthProvider>,
);

test('refreshing /admin with a saved login stays on the admin page (no bounce to the sign-in page)', async () => {
  tokenStore.set(null, 'R1'); refreshServer('ok');
  adminRoutes();
  expect(screen.queryByText('login page')).toBeNull();            // never flashes the login page while restoring
  expect(await screen.findByText('admin area')).toBeTruthy();
  expect(tokenStore.get()).toBe('A2'); expect(window.localStorage.getItem('pr.refresh')).toBe('R2');
});

test('a saved login that belongs to a customer still cannot open /admin', async () => {
  tokenStore.set(null, 'R1'); refreshServer('ok', customer);
  adminRoutes();
  expect(await screen.findByText('home page')).toBeTruthy();
});

test('an expired saved login is forgotten and the visitor is sent to sign in', async () => {
  tokenStore.set(null, 'R1'); refreshServer('expired');
  adminRoutes();
  expect(await screen.findByText('login page')).toBeTruthy();
  expect(window.localStorage.getItem('pr.refresh')).toBeNull();
});

test('a network blip while restoring does NOT erase the saved login', async () => {
  tokenStore.set(null, 'R1'); refreshServer('network');
  adminRoutes();
  expect(await screen.findByText('login page')).toBeTruthy();
  expect(window.localStorage.getItem('pr.refresh')).toBe('R1');
});

test('anonymous visitors still go straight to login', async () => {
  adminRoutes();
  expect(await screen.findByText('login page')).toBeTruthy();
});

test('the admin console has a Home button that goes to the public site', () => {
  api.defaults.adapter = async (config) => ok({}, config);
  // The admin layout now also hosts the order-alert switch, which polls through react-query (the real app has the provider at its root).
  const { container } = render(
    <QueryClientProvider client={new QueryClient()}>
      <AuthProvider>
        <MemoryRouter initialEntries={['/admin']}>
          <Routes>
            <Route path="/admin" element={<FakeSignedIn user={admin}><AdminLayout /></FakeSignedIn>}>
              <Route index element={<p>dash</p>} />
            </Route>
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    </QueryClientProvider>,
  );
  const home = screen.getByRole('link', { name: /home/i });
  expect(home.getAttribute('href')).toBe('/');
  expect(container.querySelector('nav[aria-label="Admin"]')).toBeTruthy();
});

// Test helper: signs a user in through the real AuthContext before rendering children.
import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
function FakeSignedIn({ user, children }) {
  const { signIn, user: current } = useAuth();
  const [done, setDone] = useState(false);
  useEffect(() => { signIn({ accessToken: 'a', refreshToken: 'r', user }); setDone(true); }, [signIn, user]);
  return done && current ? children : null;
}

test('the public navbar gives the owner a way back to the admin dashboard, and customers nothing extra', async () => {
  const view = (user) => render(
    <AuthProvider><MemoryRouter><FakeSignedIn user={user}><Navbar /></FakeSignedIn></MemoryRouter></AuthProvider>,
  );
  const a = view(admin);
  expect((await screen.findAllByRole('link', { name: 'Admin dashboard' }))[0].getAttribute('href')).toBe('/admin');
  a.unmount();
  view(customer);
  await screen.findByText('My account');
  expect(screen.queryByRole('link', { name: 'Admin dashboard' })).toBeNull();
});

test('opening /login while already signed in sends the owner to the dashboard instead of the form', async () => {
  tokenStore.set(null, 'R1'); refreshServer('ok');
  const qc = new QueryClient();
  render(
    <QueryClientProvider client={qc}>
      <AuthProvider>
        <MemoryRouter initialEntries={['/login']}>
          <Routes>
            <Route path="/login" element={<AuthPage mode="login" />} />
            <Route path="/admin" element={<p>admin area</p>} />
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    </QueryClientProvider>,
  );
  expect(await screen.findByText('admin area')).toBeTruthy();
});
