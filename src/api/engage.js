import { api } from './client';

// Reviews
export const bikeReviews = (modelId, page = 0) => api.get(`/bikes/${modelId}/reviews`, { params: { page, size: 6 } });
export const submitReview = (body) => api.post('/reviews', body);
export const myReviews = () => api.get('/customers/reviews');

// Saved bikes
export const wishlistIds = () => api.get('/customers/wishlist/ids');
export const savedBikes = () => api.get('/customers/wishlist');
export const saveBike = (modelId) => api.put(`/customers/wishlist/${modelId}`);
export const unsaveBike = (modelId) => api.delete(`/customers/wishlist/${modelId}`);
