import { api } from './client';

export const myBookings = () => api.get('/customers/bookings');
export const cancelBooking = (reference) => api.post(`/bookings/${reference}/cancel`);
export const cancellationQuote = (reference) => api.get(`/bookings/${reference}/cancellation-quote`);
export const cancelPaidBooking = (reference, reason) => api.post(`/bookings/${reference}/cancel`, reason ? { reason } : {});
export const bookingRefund = (reference) => api.get(`/bookings/${reference}/refund`);
export const paymentHistory = () => api.get('/payments/history');
export const updateProfile = (fullName) => api.put('/users/me', { fullName });
export const changePassword = (body) => api.post('/users/me/password', body);

export const sendPhoneOtp = () => api.post('/customers/phone/send-otp');
export const verifyPhoneOtp = (code) => api.post('/customers/phone/verify', { code });
export const sendVerification = () => api.post('/users/me/verify-email/send');
