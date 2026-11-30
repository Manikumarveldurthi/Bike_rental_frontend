// The short-lived ACCESS token lives in memory only (never in storage) to limit XSS exposure.
// The REFRESH token is also kept in localStorage so a page reload, a typed URL (/admin) or a new tab can
// silently restore the login instead of dropping the user (admins included) on the sign-in page.
// Trade-off: anything that can run script on this origin could read it, so keep the site free of injected HTML.
// A httpOnly-cookie refresh token (planned) would remove that trade-off.
const KEY = 'pr.refresh';

const read = () => { try { return window.localStorage.getItem(KEY); } catch { return null; } };
const write = (v) => {
  try { if (v) window.localStorage.setItem(KEY, v); else window.localStorage.removeItem(KEY); } catch { /* storage blocked: stay in-memory only */ }
};

let accessToken = null;
let refreshToken = read();

export const tokenStore = {
  get: () => accessToken,
  getRefresh: () => refreshToken,
  set: (access, refresh = refreshToken) => { accessToken = access; refreshToken = refresh; write(refresh); },
  clear: () => { accessToken = null; refreshToken = null; write(null); },
};
