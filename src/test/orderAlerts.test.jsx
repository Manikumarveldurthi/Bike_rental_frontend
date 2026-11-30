import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { vi, test, expect, beforeEach } from 'vitest';

let pendingData = [];
const pendingAlerts = vi.fn(() => Promise.resolve(pendingData));
// The fake server forgets an alert once it is acknowledged, like the real one, so the follow-up poll does not bring the banner back.
const ackAlert = vi.fn((id) => { pendingData = pendingData.filter((a) => a.id !== id); return Promise.resolve(null); });
const ackAllAlerts = vi.fn(() => { pendingData = []; return Promise.resolve(2); });
vi.mock('../api/admin', () => ({ pendingAlerts: () => pendingAlerts(), ackAlert: (id) => ackAlert(id), ackAllAlerts: () => ackAllAlerts(), recentAlerts: () => Promise.resolve([]) }));

const { sound } = vi.hoisted(() => ({ sound: { unlock: vi.fn(() => Promise.resolve(true)), isReady: vi.fn(() => true), startRinging: vi.fn(), stopRinging: vi.fn(), chime: vi.fn(), test: vi.fn(), isRinging: vi.fn(() => false) } }));
vi.mock('../admin/alerts/alertSound', () => ({ alertSound: sound }));

let role = 'ADMIN';
vi.mock('../context/AuthContext', () => ({ useAuth: () => ({ user: { id: 1, fullName: 'Owner', roles: [role] }, signOut: vi.fn() }) }));

import OrderAlerts from '../admin/alerts/OrderAlerts';
import AdminLayout from '../admin/layouts/AdminLayout';

const booking = { id: 7, type: 'NEW_BOOKING', priority: 'HIGH', title: 'New booking PR12345', body: 'Activa 6G for Asha Kumar (9876543210).', reference: 'PR12345' };
const reminder = { id: 8, type: 'OWNER_DELIVERY_REMINDER', priority: 'NORMAL', title: 'Delivery due soon - PR12345', body: 'Activa to Asha.', reference: 'PR12345' };
const renderIt = (ui = <OrderAlerts />) => render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><MemoryRouter>{ui}</MemoryRouter></QueryClientProvider>);

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  pendingData = [];
  role = 'ADMIN';
  sound.isReady.mockReturnValue(true);
});

test('a new booking shows a banner with who/what, and "Got it" acknowledges it', async () => {
  pendingData = [booking];
  renderIt();
  expect(await screen.findByText('New booking PR12345')).toBeTruthy();
  expect(screen.getByText(/Asha Kumar/)).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Got it' }));
  await waitFor(() => expect(ackAlert).toHaveBeenCalledWith(7));
  await waitFor(() => expect(screen.queryByText('New booking PR12345')).toBeNull());      // banner disappears at once
});

test('nothing rings until the owner turns sound on for this device', async () => {
  pendingData = [booking];
  renderIt();
  await screen.findByText('New booking PR12345');
  expect(sound.startRinging).not.toHaveBeenCalled();
  fireEvent.click(screen.getAllByRole('button', { name: /Turn on order alerts/ })[0]);
  await waitFor(() => expect(sound.unlock).toHaveBeenCalled());
  await waitFor(() => expect(sound.startRinging).toHaveBeenCalled());
  expect(localStorage.getItem('pr_alert_sound')).toBe('1');
});

test('the ring stops as soon as the alert is acknowledged', async () => {
  localStorage.setItem('pr_alert_sound', '1');
  pendingData = [booking];
  renderIt();
  await waitFor(() => expect(sound.startRinging).toHaveBeenCalled());
  fireEvent.click(screen.getByRole('button', { name: 'Got it' }));
  await waitFor(() => expect(sound.stopRinging).toHaveBeenCalled());
});

test('a reminder never rings the loop; it only shows and chimes once when it arrives later', async () => {
  localStorage.setItem('pr_alert_sound', '1');
  pendingData = [];
  const view = renderIt();
  await waitFor(() => expect(pendingAlerts).toHaveBeenCalled());
  expect(sound.startRinging).not.toHaveBeenCalled();
  pendingData = [reminder];
  view.unmount();
  renderIt();
  expect(await screen.findByText('Delivery due soon - PR12345')).toBeTruthy();
  expect(sound.startRinging).not.toHaveBeenCalled();
});

test('"Got it - all" clears several waiting alerts with one call', async () => {
  pendingData = [booking, { ...booking, id: 9, title: 'Bike overdue - PR9' }];
  renderIt();
  fireEvent.click(await screen.findByRole('button', { name: /Got it - all 2/ }));
  await waitFor(() => expect(ackAllAlerts).toHaveBeenCalledTimes(1));
});

test('staff members get no owner alerts (no switch, no polling)', async () => {
  role = 'STAFF';
  renderIt(<AdminLayout />);
  await new Promise((r) => setTimeout(r, 30));
  expect(screen.queryByText(/Turn on order alerts/)).toBeNull();
  expect(pendingAlerts).not.toHaveBeenCalled();
});

test('the owner sees the switch in the admin menu', async () => {
  renderIt(<AdminLayout />);
  expect(await screen.findByRole('button', { name: /Turn on order alerts/ })).toBeTruthy();
});
