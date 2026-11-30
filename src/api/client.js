import axios from 'axios';
import { tokenStore } from './tokenStore';

export const api = axios.create({
  baseURL: `${import.meta.env.VITE_API_BASE_URL || ''}/api/v1`,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = tokenStore.get();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

const isAuthCall = (config) => (config?.url ?? '').startsWith('/auth/');
let refreshing = null;

/** One refresh at a time: ten requests that all hit an expired token share a single /auth/refresh call. */
function refreshSession() {
  refreshing ??= api.post('/auth/refresh', { refreshToken: tokenStore.getRefresh() })
    .then((auth) => { tokenStore.set(auth.accessToken, auth.refreshToken); return auth; })
    .finally(() => { refreshing = null; });
  return refreshing;
}

/** Used once at start-up: turns the stored refresh token into a live session (see AuthContext). */
export const restoreSession = () => refreshSession();

const normalise = async (err) => {
  let body = err.response?.data;
  if (typeof Blob !== 'undefined' && body instanceof Blob) {        // CSV endpoints: the JSON error arrives as a Blob
    try { body = JSON.parse(await body.text()); } catch { body = null; }
  }
  const apiError = body?.error;
  return {
    status: err.response?.status ?? 0,
    code: apiError?.code ?? 'NETWORK_ERROR',
    message: apiError?.message ?? 'Unable to reach the server. Please try again.',
    details: apiError?.details ?? [],
  };
};

/** Unwraps the backend ApiResponse envelope, silently renews an expired login once, and normalises errors. */
api.interceptors.response.use(
  (res) => res.data?.data ?? res.data,
  async (err) => {
    const config = err.config;
    if (err.response?.status === 401 && config && !config._retried && !isAuthCall(config) && tokenStore.getRefresh()) {
      try {
        await refreshSession();
        return api.request({ ...config, _retried: true, headers: { ...config.headers, Authorization: undefined } });   // request interceptor adds the new token
      } catch {
        tokenStore.clear();
        window.dispatchEvent(new Event('session-expired'));       // AuthContext signs the user out; guarded pages send them to /login
      }
    }
    return Promise.reject(await normalise(err));
  },
);
