import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { vi, test, expect } from 'vitest';
import AppRoutes from '../routes/AppRoutes';

globalThis.IntersectionObserver = class { observe() {} unobserve() {} disconnect() {} };

vi.mock('../api/info', () => ({ usePublicInfo: () => ({ advancePercent: 30, deliveryCharge: 150, contactPhone: '+91 90000 00000' }) }));
vi.mock('../api/bikes', () => ({ listCatalogue: () => Promise.resolve([]), listCategories: () => Promise.resolve([]), searchAvailability: () => Promise.resolve([]) }));

const renderAt = (path) =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter initialEntries={[path]}>
        <AppRoutes />
      </MemoryRouter>
    </QueryClientProvider>,
  );

test('home route renders the headline and never shows developer/API status text', async () => {
  renderAt('/');
  expect(await screen.findByRole('heading', { level: 1 })).toBeTruthy();
  expect(screen.queryByText(/API (UP|unreachable|Checking)/i)).toBeNull();
});

test('FAQ on the home page uses the shop settings and the footer shows contact details', async () => {
  renderAt('/');
  expect(await screen.findByText(/You pay 30% of the total online/)).toBeTruthy();
  expect(screen.getByText(/Delivery costs/)).toBeTruthy();
  expect(screen.getByText('+91 90000 00000')).toBeTruthy();
});

test('unknown route renders the 404 page inside the layout', async () => {
  renderAt('/nope');
  expect(await screen.findByText('Page not found')).toBeTruthy();
  expect(screen.getByLabelText('Main')).toBeTruthy();
});
