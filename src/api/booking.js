import { api } from './client';

const idem = (key) => ({ headers: { 'Idempotency-Key': key } });

export const getBike = (id) => api.get(`/bikes/${id}`);
export const getQuote = (body) => api.post('/pricing/quote', body);
export const createHold = (body, key) => api.post('/bookings/holds', body, idem(key));
export const createBooking = (body, key) => api.post('/bookings', body, idem(key));
export const createOrder = (reference) => api.post('/payments/create-order', { reference });
export const verifyPayment = (body) => api.post('/payments/verify', body);
export const getBooking = (reference) => api.get(`/bookings/${reference}`);
export const cancelBooking = (reference) => api.post(`/bookings/${reference}/cancel`);

export const getInvoice = (reference) => api.get(`/bookings/${reference}/invoice`);
