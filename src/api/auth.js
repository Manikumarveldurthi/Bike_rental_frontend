import { api } from './client';

export const registerUser = (body) => api.post('/auth/register', body);
export const loginUser = (body) => api.post('/auth/login', body);

export const forgotPassword = (email) => api.post('/auth/forgot-password', { email });
export const resetPassword = (token, newPassword) => api.post('/auth/reset-password', { token, newPassword });
export const verifyEmail = (token) => api.post('/auth/verify-email', { token });
