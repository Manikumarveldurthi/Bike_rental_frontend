import { configure, render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { vi, test, expect, beforeEach } from 'vitest';
import BookingPage from '../pages/Booking/BookingPage';
import * as booking from '../api/booking';

vi.mock('../context/AuthContext', () => ({ useAuth: () => ({ user: { fullName: 'Asha K', email: 'asha@example.com', phone: '9876543210' } }) }));
vi.mock('../api/info', () => ({ usePublicInfo: () => ({ deliveryCenterLat: 11.9416, deliveryCenterLng: 79.8083, maxRadiusKm: 5, address: '1 Shop Street' }) }));
vi.mock('../components/booking/MapCanvas', () => ({ default: ({ onPick }) => <button type="button" onClick={() => onPick(11.95, 79.81)}>tap map</button> }));
vi.mock('../utils/osm', () => ({ searchPlaces: vi.fn(), reverseGeocode: vi.fn().mockResolvedValue(null) }));
vi.mock('../utils/razorpay', () => ({ loadRazorpay: vi.fn().mockResolvedValue() }));
vi.mock('../api/booking');

configure({ asyncUtilTimeout: 5000 });   // this file renders a full page per test; allow for a busy CI machine

const quote = { billedDays: 2, rentalAmount: '1000.00', deliveryAmount: '100.00', discountAmount: '0.00', taxAmount: '0.00', depositAmount: '2000.00', totalAmount: '3100.00', advanceAmount: '3100.00', balanceAmount: '0.00' };
let rzOptions;
const open = vi.fn();

beforeEach(() => {
  vi.clearAllMocks();
  rzOptions = null;
  window.Razorpay = function Razorpay(o) { rzOptions = o; this.open = open; this.on = vi.fn(); };
  booking.getQuote.mockResolvedValue(quote);
  booking.createHold.mockResolvedValue({ holdId: 7 });
  booking.createBooking.mockResolvedValue({ reference: 'PRABCD2345', paymentDueBy: new Date(Date.now() + 20 * 60_000).toISOString() });
  booking.createOrder.mockResolvedValue({ orderId: 'order_1', amountPaise: 310000, currency: 'INR', keyId: 'rzp_test_x' });
  booking.verifyPayment.mockResolvedValue('VERIFIED');
  booking.cancelBooking.mockResolvedValue({});
});

const renderPage = () => render(
  <QueryClientProvider client={new QueryClient()}>
    <MemoryRouter initialEntries={['/book/3?pickup=2099-12-01T09:00&return=2099-12-03T09:00&location=Hotel%20Bleu']}>
      <Routes>
        <Route path="/book/:id" element={<BookingPage />} />
        <Route path="/booking/success/:reference" element={<p>success page</p>} />
      </Routes>
    </MemoryRouter>
  </QueryClientProvider>,
);
const pay = async () => { const b = await screen.findByRole('button', { name: 'Pay & confirm' }); await waitFor(() => expect(b.disabled).toBe(false)); fireEvent.click(b); };
const pinNearShop = async () => { fireEvent.click(await screen.findByText('tap map')); await waitFor(() => expect(screen.getByText(/We deliver here/)).toBeTruthy()); };

test('delivery without a pin is stopped before anything is reserved, with a clear message', async () => {
  renderPage();
  await pay();
  expect(await screen.findByText(/drop a pin on the map/)).toBeTruthy();
  expect(booking.createHold).not.toHaveBeenCalled();
});

test('a pin outside the delivery radius is refused client-side before payment', async () => {
  renderPage();
  // the mocked map only drops a near pin, so place a far one with GPS
  Object.defineProperty(navigator, 'geolocation', { value: { getCurrentPosition: (ok) => ok({ coords: { latitude: 12.3, longitude: 79.8 } }) }, configurable: true });
  fireEvent.click(await screen.findByRole('button', { name: /current location/i }));
  expect(await screen.findByText(/Outside our delivery area/)).toBeTruthy();
  await pay();
  expect(await screen.findByText(/we deliver within 5 km\. Move the pin, or untick delivery/)).toBeTruthy();
  expect(booking.createHold).not.toHaveBeenCalled();
});

test('happy path: hold -> booking -> order -> Razorpay opens -> verify -> success page', async () => {
  renderPage();
  await pinNearShop();
  await pay();
  await waitFor(() => expect(open).toHaveBeenCalled());
  expect(booking.createHold).toHaveBeenCalledWith({ modelId: 3, pickup: '2099-12-01T09:00', return: '2099-12-03T09:00' }, expect.any(String));
  expect(booking.createBooking).toHaveBeenCalledWith(expect.objectContaining({ holdId: 7, deliveryRequested: true, delivery: expect.objectContaining({ address: 'Hotel Bleu', lat: 11.95, lng: 79.81 }) }), expect.any(String));
  expect(booking.createOrder).toHaveBeenCalledWith('PRABCD2345');
  expect(rzOptions).toMatchObject({ key: 'rzp_test_x', order_id: 'order_1', amount: 310000 });
  expect(await screen.findByText(/Your bike is reserved/)).toBeTruthy();

  await rzOptions.handler({ razorpay_order_id: 'order_1', razorpay_payment_id: 'pay_1', razorpay_signature: 'sig' });
  expect(booking.verifyPayment).toHaveBeenCalledWith({ orderId: 'order_1', paymentId: 'pay_1', signature: 'sig' });
  expect(await screen.findByText('success page')).toBeTruthy();
});

test('closing the payment window and paying again reuses the same reservation keys', async () => {
  renderPage();
  await pinNearShop();
  await pay();
  await waitFor(() => expect(open).toHaveBeenCalledTimes(1));
  rzOptions.modal.ondismiss();
  await pay();
  await waitFor(() => expect(open).toHaveBeenCalledTimes(2));
  expect(booking.createHold.mock.calls[1][1]).toBe(booking.createHold.mock.calls[0][1]);
  expect(booking.createBooking.mock.calls[1][1]).toBe(booking.createBooking.mock.calls[0][1]);
  expect(booking.cancelBooking).not.toHaveBeenCalled();
});

test('changing the details after an attempt releases the old unpaid booking first', async () => {
  renderPage();
  await pinNearShop();
  await pay();
  await waitFor(() => expect(open).toHaveBeenCalledTimes(1));
  rzOptions.modal.ondismiss();
  fireEvent.change(screen.getByLabelText(/Full name/), { target: { value: 'Asha Kumar' } });
  await pay();
  await waitFor(() => expect(booking.cancelBooking).toHaveBeenCalledWith('PRABCD2345'));
  await waitFor(() => expect(open).toHaveBeenCalledTimes(2));
  expect(booking.createHold.mock.calls[1][1]).not.toBe(booking.createHold.mock.calls[0][1]);
});

test('a server error is shown and the button works again', async () => {
  booking.createHold.mockRejectedValueOnce({ code: 'NO_BIKE_AVAILABLE', message: 'No bike of this model is free for those dates' });
  renderPage();
  await pinNearShop();
  await pay();
  expect(await screen.findByText(/No bike of this model is free/)).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Pay & confirm' }).disabled).toBe(false);
});

test('if verification fails after paying, the customer lands on the status page instead of being left guessing', async () => {
  booking.verifyPayment.mockRejectedValueOnce({ code: 'NETWORK_ERROR', message: 'Unable to reach the server. Please try again.' });
  renderPage();
  await pinNearShop();
  await pay();
  await waitFor(() => expect(open).toHaveBeenCalled());
  await rzOptions.handler({ razorpay_order_id: 'order_1', razorpay_payment_id: 'pay_1', razorpay_signature: 'sig' });
  expect(await screen.findByText('success page')).toBeTruthy();
});

test('a coupon is checked by the server, shown to the customer, and its code (never an amount) goes with the booking', async () => {
  booking.getQuote.mockImplementation((b) => Promise.resolve(b.couponCode ? { ...quote, discountAmount: '110.00', totalAmount: '2990.00', advanceAmount: '2990.00' } : quote));
  renderPage();
  await pinNearShop();
  fireEvent.change(await screen.findByLabelText('Coupon code'), { target: { value: 'save10' } });
  fireEvent.click(screen.getByRole('button', { name: 'Apply' }));
  expect(await screen.findByText(/SAVE10 applied/)).toBeTruthy();
  expect(booking.getQuote).toHaveBeenCalledWith(expect.objectContaining({ couponCode: 'SAVE10' }));
  await pay();
  await waitFor(() => expect(booking.createBooking).toHaveBeenCalled());
  const body = booking.createBooking.mock.calls[0][0];
  expect(body.couponCode).toBe('SAVE10');
  expect(Object.keys(body).some((k) => /amount|discount|total|price/i.test(k))).toBe(false);   // the browser never sends money values
});

test('a rejected coupon shows the reason and the booking carries no coupon', async () => {
  booking.getQuote.mockImplementation((b) => (b.couponCode ? Promise.reject(Object.assign(new Error('This coupon has expired.'), { code: 'COUPON_INVALID' })) : Promise.resolve(quote)));
  renderPage();
  await pinNearShop();
  fireEvent.change(await screen.findByLabelText('Coupon code'), { target: { value: 'OLD50' } });
  fireEvent.click(screen.getByRole('button', { name: 'Apply' }));
  expect(await screen.findByText('This coupon has expired.')).toBeTruthy();
  await pay();
  await waitFor(() => expect(booking.createBooking).toHaveBeenCalled());
  expect(booking.createBooking.mock.calls[0][0].couponCode).toBeUndefined();
});
