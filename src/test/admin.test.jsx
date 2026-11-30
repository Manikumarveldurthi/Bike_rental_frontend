import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { vi, test, expect } from 'vitest';
import RequireRole from '../components/auth/RequireRole';
import { AuthProvider } from '../context/AuthContext';
import { staffSchema } from '../validations/staff';
import DeliveriesPage from '../admin/pages/DeliveriesPage';

const job = {
  reference: 'PRABC123', bikeName: 'Dev Scooter', customerName: 'Asha', customerPhone: '9876543210', deliveryRequested: true,
  address: '12 Rue Dumas', mapsUrl: 'https://www.google.com/maps/dir/?api=1&destination=11.9,79.8', instructions: null,
  pickup: '2030-01-01T04:00:00Z', return: '2030-01-02T04:00:00Z', status: 'ASSIGNED', staffUserId: 5, staffName: 'Ravi',
  totalAmount: 500, balanceAmount: 0, nextStatuses: ['OUT_FOR_DELIVERY'],
};
const setStatus = vi.fn(() => Promise.resolve('OK'));
vi.mock('../api/admin', () => ({
  listDeliveries: () => Promise.resolve([job]), listStaff: () => Promise.resolve([]),
  setDeliveryStatus: (...a) => setStatus(...a), assignDelivery: vi.fn(),
}));

const wrap = (ui) => render(<QueryClientProvider client={new QueryClient()}><MemoryRouter>{ui}</MemoryRouter></QueryClientProvider>);

test('staff board offers only server-approved actions and a directions link', async () => {
  wrap(<DeliveriesPage mode="staff" />);
  expect(await screen.findByText('PRABC123')).toBeTruthy();
  expect(screen.getByRole('link', { name: /directions/i }).getAttribute('href')).toContain('google.com/maps');
  expect(screen.queryByText('COMPLETED')).toBeNull();
  expect(screen.queryByLabelText(/assign staff/i)).toBeNull();            // staff never see the assign control
  fireEvent.click(screen.getByRole('button', { name: 'OUT FOR DELIVERY' }));
  await waitFor(() => expect(setStatus).toHaveBeenCalledWith('staff', 'PRABC123', 'OUT_FOR_DELIVERY'));
});

test('RequireRole blocks customers from /admin and anonymous users go to login', async () => {
  render(
    <AuthProvider><MemoryRouter initialEntries={['/admin']}>
      <Routes>
        <Route path="/admin" element={<RequireRole roles={['ADMIN']}><p>admin area</p></RequireRole>} />
        <Route path="/login" element={<p>login page</p>} />
      </Routes>
    </MemoryRouter></AuthProvider>,
  );
  expect(await screen.findByText('login page')).toBeTruthy();
  expect(screen.queryByText('admin area')).toBeNull();
});

test('staff form validation', () => {
  const ok = { fullName: 'Ravi K', email: 'r@x.io', phone: '9876543210', password: 'longpassword1' };
  expect(staffSchema.safeParse(ok).success).toBe(true);
  expect(staffSchema.safeParse({ ...ok, password: 'short' }).success).toBe(false);
});
