import { api } from './client';

export const getDashboard = () => api.get('/admin/dashboard');

export const listDeliveries = (mode, status) => api.get(`/${mode === 'staff' ? 'staff' : 'admin'}/deliveries`, { params: { status } });
export const assignDelivery = (body) => api.post('/admin/deliveries/assign', body);
export const setDeliveryStatus = (mode, reference, status, note) =>
  api.put(`/${mode === 'staff' ? 'staff' : 'admin'}/deliveries/${reference}/status`, { status, note });

export const listBookings = (params) => api.get('/admin/bookings', { params });
export const listCustomers = (params) => api.get('/admin/customers', { params });

export const listUnits = () => api.get('/admin/bikes');
export const createUnit = (body) => api.post('/admin/bikes', body);
export const setBikeStatus = (id, status) => api.put(`/admin/bikes/${id}/status`, { status });
export const listModels = () => api.get('/bikes');

export const listStaff = () => api.get('/admin/staff');
export const createStaff = (body) => api.post('/admin/staff', body);
export const setStaffActive = (id, active) => api.put(`/admin/staff/${id}/active`, { active });

export const listNotifications = (params) => api.get('/admin/notifications', { params });
export const retryNotification = (id) => api.post(`/admin/notifications/${id}/retry`);
export const listRefunds = () => api.get('/admin/refunds');
export const retryRefund = (id) => api.post(`/admin/refunds/${id}/retry`);
export const refundPayment = (paymentId) => api.post(`/admin/refunds/payments/${paymentId}`);
export const listReviews = (params) => api.get('/admin/reviews', { params });
export const setReviewStatus = (id, status) => api.put(`/admin/reviews/${id}/status`, { status });
export const listCoupons = () => api.get('/admin/coupons');
export const createCoupon = (body) => api.post('/admin/coupons', body);
export const setCouponActive = (id, active) => api.put(`/admin/coupons/${id}/active`, { active });
export const pendingAlerts = () => api.get('/admin/alerts/pending');
export const recentAlerts = () => api.get('/admin/alerts/recent');
export const ackAlert = (id) => api.post(`/admin/alerts/${id}/ack`);
export const ackAllAlerts = () => api.post('/admin/alerts/ack-all');
export const listSettings = () => api.get('/admin/settings');
export const saveSetting = (key, value) => api.put(`/admin/settings/${key}`, { value });

// Catalogue management (owner)
export const adminModels = () => api.get('/admin/bikes/models');
export const createCategory = (name) => api.post('/admin/bikes/categories', { name });
export const createModel = (body) => api.post('/admin/bikes/models', body);
export const updateModel = (id, body) => api.put(`/admin/bikes/models/${id}`, body);
export const uploadImage = (modelId, file) => {
  const form = new FormData();
  form.append('file', file);
  return api.post(`/admin/bikes/models/${modelId}/images`, form, { headers: { 'Content-Type': 'multipart/form-data' } });
};
export const deleteImage = (imageId) => api.delete(`/admin/bikes/images/${imageId}`);
export const setPrimaryImage = (imageId) => api.put(`/admin/bikes/images/${imageId}/primary`);

// Finance (owner). Dates are local business dates, yyyy-MM-dd.
export const financeSummary = (from, to) => api.get('/admin/finance/summary', { params: { from, to } });
export const financeDaily = (from, to) => api.get('/admin/finance/daily', { params: { from, to } });
export const downloadFinanceCsv = (kind, from, to) => api.get(`/admin/finance/${kind}.csv`, { params: { from, to }, responseType: 'blob' });
