import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AxiosError } from 'axios';
import { vi, test, expect, beforeEach } from 'vitest';
import { jsPDF } from 'jspdf';
import { drawInvoice, invoiceLines } from '../utils/invoice';
import { api } from '../api/client';
import FinancePage from '../admin/pages/FinancePage';
import SettingsPage from '../admin/pages/SettingsPage';

const inv = { invoiceNumber: 'INV-PRABC123', issuedAt: '2030-01-01T04:00:00Z', status: 'CONFIRMED',
  business: { legalName: 'Pondy Rides', address: '12 Rue Dumas, Pondicherry', gstin: '33ABCDE1234F1Z5', phone: '9876543210', email: 'hi@pondy.example' },
  customerName: 'Asha K', customerPhone: '9876543210', customerEmail: 'asha@example.com', bikeName: 'Dev Scooter', pickup: '2030-02-01T04:00:00Z', return: '2030-02-03T04:00:00Z',
  billedDays: 2, deliveryRequested: true, deliveryAddress: '12 Rue Dumas', rental: 1000, delivery: 150, discount: 0, tax: 207, deposit: 2000, total: 3357, paidOnline: 1000, balanceDue: 2357 };

test('invoice lines: only charges that exist, amounts in Indian format', () => {
  const lines = invoiceLines({ ...inv, delivery: 0, tax: 0 });
  expect(lines.map((l) => l[0])).toEqual(['Bike rental (2 days)', 'Refundable security deposit']);
  expect(invoiceLines(inv)[0][1]).toBe('Rs. 1,000.00');
  expect(invoiceLines({ ...inv, discount: 100 }).some((l) => l[1] === '- Rs. 100.00')).toBe(true);
});

test('invoice PDF is a real one-page PDF containing the invoice number, customer, totals and business details', () => {
  const doc = drawInvoice(new jsPDF({ unit: 'mm', format: 'a4', compress: false }), inv);
  const raw = doc.output();
  expect(raw.startsWith('%PDF-')).toBe(true);
  expect(doc.getNumberOfPages()).toBe(1);
  for (const needle of ['INV-PRABC123', 'Asha K', 'Dev Scooter', 'Rs. 3,357.00', 'Rs. 2,357.00', 'GSTIN: 33ABCDE1234F1Z5', 'Pondy Rides']) expect(raw).toContain(needle);
  expect(doc.output('arraybuffer').byteLength).toBeGreaterThan(1500);
});

test('invoice PDF still renders when the owner has not entered business details', () => {
  const doc = drawInvoice(new jsPDF({ compress: false }), { ...inv, business: { legalName: null, address: null, gstin: null, phone: null, email: null } });
  expect(doc.output()).toContain('INV-PRABC123');
});

test('a JSON error that arrives as a Blob (failed CSV download) becomes a readable message', async () => {
  const body = new Blob([JSON.stringify({ success: false, error: { code: 'RANGE_TOO_LARGE', message: 'That period has more than 50000 rows.' } })], { type: 'application/json' });
  api.defaults.adapter = async (config) => { throw new AxiosError('x', 'ERR_BAD_REQUEST', config, null, { status: 400, data: body, headers: {}, config }); };
  await expect(api.get('/admin/finance/bookings.csv', { responseType: 'blob' })).rejects.toMatchObject({ code: 'RANGE_TOO_LARGE', message: expect.stringContaining('50000'), status: 400 });
});

const summary = vi.fn(); const daily = vi.fn(); const dl = vi.fn(); const save = vi.fn();
vi.mock('../api/admin', () => ({
  financeSummary: (...a) => summary(...a), financeDaily: (...a) => daily(...a), downloadFinanceCsv: (...a) => dl(...a),
  listSettings: () => Promise.resolve([{ key: 'owner.whatsapp_number', value: '', description: null }, { key: 'business.gstin', value: '33ABCDE1234F1Z5', description: null }]),
  saveSetting: vi.fn(),
}));
vi.mock('../utils/download', () => ({ saveBlob: (...a) => save(...a) }));
beforeEach(() => { summary.mockReset(); daily.mockReset(); dl.mockReset(); save.mockReset(); });
const wrap = (ui) => render(<QueryClientProvider client={new QueryClient()}><MemoryRouter>{ui}</MemoryRouter></QueryClientProvider>);

test('finance page shows the figures, and downloads a CSV for the chosen dates', async () => {
  summary.mockResolvedValue({ collected: 43136500, payments: 12142, bookings: 12781, averageBooking: 2500, balanceToCollect: 1200, depositsOnActiveRentals: 8000, refundsOwed: 0, refundsOwedCount: 0 });
  daily.mockResolvedValue([{ date: '2030-01-01', amount: 100, payments: 1 }, { date: '2030-01-02', amount: 0, payments: 0 }]);
  dl.mockResolvedValue(new Blob(['a,b']));
  wrap(<FinancePage />);
  expect(await screen.findByText('12142')).toBeTruthy();
  fireEvent.change(screen.getByLabelText('From'), { target: { value: '2030-01-01' } });
  fireEvent.change(screen.getByLabelText('To'), { target: { value: '2030-01-31' } });
  fireEvent.click(screen.getByRole('button', { name: /bookings csv/i }));
  await waitFor(() => expect(save).toHaveBeenCalledTimes(1));
  expect(dl).toHaveBeenCalledWith('bookings', '2030-01-01', '2030-01-31');
  expect(save.mock.calls[0][1]).toBe('bookings_2030-01-01_2030-01-31.csv');
});

test('finance page: an inverted date range is refused before any request, and a failed download shows the server message', async () => {
  summary.mockResolvedValue({ collected: 0, payments: 0, bookings: 0, averageBooking: 0, balanceToCollect: 0, depositsOnActiveRentals: 0, refundsOwed: 0, refundsOwedCount: 0 });
  daily.mockResolvedValue([]);
  dl.mockRejectedValue({ message: 'That period has more than 50000 rows. Choose a shorter period.' });
  wrap(<FinancePage />);
  await screen.findByText('Payments');
  fireEvent.click(screen.getByRole('button', { name: /payments csv/i }));
  expect(await screen.findByText(/more than 50000 rows/)).toBeTruthy();
  fireEvent.change(screen.getByLabelText('From'), { target: { value: '2031-01-01' } });
  fireEvent.change(screen.getByLabelText('To'), { target: { value: '2030-01-01' } });
  expect(screen.getByText(/start date that is not after the end date/i)).toBeTruthy();
  expect(screen.getByRole('button', { name: /bookings csv/i }).disabled).toBe(true);
});

test('settings page now shows unset settings as empty fields the owner can fill in', async () => {
  wrap(<SettingsPage />);
  expect(await screen.findByText(/Owner WhatsApp/)).toBeTruthy();
  const inputs = await screen.findAllByRole('textbox');
  expect(inputs.some((i) => i.value === '')).toBe(true);
  expect(inputs.some((i) => i.value === '33ABCDE1234F1Z5')).toBe(true);
});
