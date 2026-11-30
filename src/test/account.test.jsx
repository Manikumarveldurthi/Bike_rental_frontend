import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { vi, test, expect, describe, it } from 'vitest';
import { summarize, describeStatus, canCancelOnline } from '../utils/bookings';
import { passwordSchema } from '../validations/account';
import MyBookingsPage from '../pages/Account/MyBookingsPage';

const NOW = new Date('2030-01-10T00:00:00Z');
const q = { billedDays: 1, rentalAmount: 500, deliveryAmount: 0, discountAmount: 0, taxAmount: 0, depositAmount: 0, totalAmount: 500, advanceAmount: 500, balanceAmount: 0 };
const mk = (o) => ({ reference: 'PR' + Math.random(), bikeName: 'Dev Scooter', status: 'CONFIRMED', fulfilmentStatus: 'CONFIRMED', pickup: '2030-02-01T04:00:00Z', return: '2030-02-02T04:00:00Z',
  paymentDueBy: '2030-01-01T00:00:00Z', quote: q, deliveryRequested: false, deliveryAddress: null, ...o });

test('summarize picks active, next upcoming, pending-payment and counts', () => {
  const list = [
    mk({ reference: 'A', fulfilmentStatus: 'RENTAL_ACTIVE', pickup: '2030-01-09T04:00:00Z' }),
    mk({ reference: 'B', pickup: '2030-03-01T04:00:00Z' }), mk({ reference: 'C', pickup: '2030-02-01T04:00:00Z' }),
    mk({ reference: 'D', status: 'COMPLETED', fulfilmentStatus: 'COMPLETED' }),
    mk({ reference: 'E', status: 'PENDING_PAYMENT', paymentDueBy: '2030-01-10T00:10:00Z' }),
    mk({ reference: 'F', status: 'PENDING_PAYMENT', paymentDueBy: '2030-01-09T00:00:00Z' }),
    mk({ reference: 'G', status: 'CANCELLED' }),
  ];
  const s = summarize(list, NOW);
  expect(s.active.reference).toBe('A');
  expect(s.upcoming.reference).toBe('C');                       // earliest not-yet-delivered
  expect(s.pending.map((b) => b.reference)).toEqual(['E']);     // expired F excluded
  expect(s.total).toBe(4); expect(s.completed).toBe(1);         // cancelled/pending not counted
});

test('customer-facing status text hides internal workflow names', () => {
  expect(describeStatus(mk({ fulfilmentStatus: 'OUT_FOR_DELIVERY' }), NOW).label).toBe('On the way');
  expect(describeStatus(mk({ status: 'PENDING_PAYMENT', paymentDueBy: '2030-01-09T00:00:00Z' }), NOW).label).toBe('Expired');
});

test('only an unpaid booking inside its payment window can be cancelled online', () => {
  expect(canCancelOnline(mk({ status: 'PENDING_PAYMENT', paymentDueBy: '2030-01-10T00:10:00Z' }), NOW)).toBe(true);
  expect(canCancelOnline(mk({ status: 'PENDING_PAYMENT', paymentDueBy: '2030-01-09T00:00:00Z' }), NOW)).toBe(false);
  expect(canCancelOnline(mk({ status: 'CONFIRMED' }), NOW)).toBe(false);
});

test('password rules: match, different from current, min length', () => {
  const ok = { currentPassword: 'oldpassword', newPassword: 'newpassword1', confirm: 'newpassword1' };
  expect(passwordSchema.safeParse(ok).success).toBe(true);
  expect(passwordSchema.safeParse({ ...ok, confirm: 'nope' }).success).toBe(false);
  expect(passwordSchema.safeParse({ ...ok, newPassword: 'oldpassword', confirm: 'oldpassword' }).success).toBe(false);
  expect(passwordSchema.safeParse({ ...ok, newPassword: 'short', confirm: 'short' }).success).toBe(false);
});

const cancel = vi.fn(() => Promise.resolve({}));
const cancelPaid = vi.fn(() => Promise.resolve({}));
const quote = vi.fn(() => Promise.resolve({ allowed: true, message: null, paidAmount: 500, refundPercent: 50, refundAmount: 250 }));
vi.mock('../api/account', () => ({
  myBookings: () => Promise.resolve([
    { ...mk({}), reference: 'PRPAID', status: 'CONFIRMED' },
    { ...mk({}), reference: 'PRUNPAID', status: 'PENDING_PAYMENT', paymentDueBy: new Date(Date.now() + 600000).toISOString() }]),
  cancelBooking: (r) => cancel(r),
  cancellationQuote: (r) => quote(r),
  cancelPaidBooking: (r) => cancelPaid(r),
  bookingRefund: () => Promise.resolve(null),
}));

const renderBookings = () => render(<QueryClientProvider client={new QueryClient()}><MemoryRouter><MyBookingsPage /></MemoryRouter></QueryClientProvider>);

test('the unpaid booking cancels directly', async () => {
  vi.spyOn(window, 'confirm').mockReturnValue(true);
  renderBookings();
  expect(await screen.findByText('PRUNPAID')).toBeTruthy();
  const btns = screen.getAllByRole('button', { name: 'Cancel booking' });
  expect(btns).toHaveLength(2);                       // one per booking: unpaid (direct) and paid (asks the server for the refund first)
  fireEvent.click(btns[1]);
  await waitFor(() => expect(cancel).toHaveBeenCalledWith('PRUNPAID'));
});

test('the paid booking shows the refund before cancelling, and only cancels after the customer agrees', async () => {
  const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true);
  renderBookings();
  await screen.findByText('PRPAID');
  fireEvent.click(screen.getAllByRole('button', { name: 'Cancel booking' })[0]);
  await waitFor(() => expect(cancelPaid).toHaveBeenCalledWith('PRPAID'));
  expect(quote).toHaveBeenCalledWith('PRPAID');
  expect(confirm.mock.calls.at(-1)[0]).toContain('250');          // the refund amount was shown in the confirm dialog
});

test('when the owner has not enabled online cancellation, the customer sees the reason and nothing is cancelled', async () => {
  cancelPaid.mockClear();
  quote.mockResolvedValueOnce({ allowed: false, message: 'Paid bookings cannot be cancelled online right now. Please contact support.' });
  renderBookings();
  await screen.findByText('PRPAID');
  fireEvent.click(screen.getAllByRole('button', { name: 'Cancel booking' })[0]);
  expect(await screen.findByText(/cannot be cancelled online right now/i)).toBeTruthy();
  expect(cancelPaid).not.toHaveBeenCalled();
});

import { canTryPaidCancel, describeQuote } from '../utils/bookings';
describe('paid-booking cancellation helpers', () => {
  const fmt = (n) => `Rs ${n}`;
  const paid = (o) => ({ status: 'CONFIRMED', fulfilmentStatus: 'CONFIRMED', pickup: '2030-02-01T00:00:00Z', ...o });
  it('offers cancel only for confirmed, not-yet-prepared, future bookings', () => {
    const now = new Date('2030-01-09T00:00:00Z');
    expect(canTryPaidCancel(paid({}), now)).toBe(true);
    expect(canTryPaidCancel(paid({ fulfilmentStatus: 'ASSIGNED' }), now)).toBe(false);
    expect(canTryPaidCancel(paid({ pickup: '2030-01-08T00:00:00Z' }), now)).toBe(false);
    expect(canTryPaidCancel(paid({ status: 'PENDING_PAYMENT' }), now)).toBe(false);
  });
  it('words the refund clearly', () => {
    expect(describeQuote({ allowed: false, message: 'Contact support.' }, fmt)).toBe('Contact support.');
    expect(describeQuote({ allowed: true, paidAmount: 1000, refundAmount: 500, refundPercent: 50 }, fmt)).toContain('Rs 500 back (50%)');
    expect(describeQuote({ allowed: true, paidAmount: 1000, refundAmount: 0, refundPercent: 0 }, fmt)).toContain('no refund');
  });
});
