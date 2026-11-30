import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { vi, test, expect } from 'vitest';
import NotificationsPage from '../admin/pages/NotificationsPage';
import SettingsPage from '../admin/pages/SettingsPage';

const retry = vi.fn(() => Promise.resolve('QUEUED'));
const save = vi.fn(() => Promise.resolve('SAVED'));
vi.mock('../api/admin', () => ({
  listNotifications: () => Promise.resolve({ total: 2, page: 0, size: 20, items: [
    { id: 1, channel: 'WHATSAPP', recipient: '•••3210', template: 'BOOKING_CONFIRMED', status: 'SENT', attempts: 1, lastError: null, createdAt: '2030-01-01T00:00:00Z', sentAt: null },
    { id: 2, channel: 'EMAIL', recipient: 'a@b.io', template: 'NEW_BOOKING', status: 'DEAD', attempts: 5, lastError: 'HTTP 400 template not found', createdAt: '2030-01-01T00:00:00Z', sentAt: null }] }),
  retryNotification: (id) => retry(id),
  listSettings: () => Promise.resolve([{ key: 'notify.delivery_reminder_hours', value: '24,2', description: '' }]),
  saveSetting: (k, v) => save(k, v),
}));
const wrap = (ui) => render(<QueryClientProvider client={new QueryClient()}><MemoryRouter>{ui}</MemoryRouter></QueryClientProvider>);

test('only failed notifications offer retry, and the error is shown to the owner', async () => {
  wrap(<NotificationsPage />);
  expect(await screen.findByText(/template not found/)).toBeTruthy();
  const buttons = screen.getAllByRole('button', { name: 'Retry' });
  expect(buttons).toHaveLength(1);
  fireEvent.click(buttons[0]);
  await waitFor(() => expect(retry).toHaveBeenCalledWith(2));
});

test('settings save sends the edited value for the right key', async () => {
  wrap(<SettingsPage />);
  const input = await screen.findByDisplayValue('24,2');
  fireEvent.change(input, { target: { value: '48,24,2' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save' }));
  await waitFor(() => expect(save).toHaveBeenCalledWith('notify.delivery_reminder_hours', '48,24,2'));
});
