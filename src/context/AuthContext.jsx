import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { restoreSession } from '../api/client';
import { tokenStore } from '../api/tokenStore';

// `ready` is false only while a saved login is being restored after a reload. Guarded pages wait for it,
// so an admin who refreshes /admin is NOT bounced to the sign-in page before the session comes back.
const AuthContext = createContext({ user: null, ready: true, signIn: () => {}, signOut: () => {}, updateUser: () => {} });

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(() => !tokenStore.getRefresh());

  const signIn = useCallback((auth) => { tokenStore.set(auth.accessToken, auth.refreshToken); setUser(auth.user); setReady(true); }, []);
  const signOut = useCallback(() => { tokenStore.clear(); setUser(null); }, []);
  const updateUser = useCallback((u) => setUser(u), []);

  // Restore the session once on start-up from the saved refresh token.
  useEffect(() => {
    if (ready) return undefined;
    let alive = true;
    restoreSession()
      .then((auth) => { if (alive) setUser((cur) => cur ?? auth.user); })
      .catch((e) => { if (e?.status === 401) tokenStore.clear(); })   // only a real "session expired" forgets the login; a network blip keeps it
      .finally(() => { if (alive) setReady(true); });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // The API client fires this when a login can no longer be renewed (revoked, expired, password changed elsewhere).
  useEffect(() => {
    const expired = () => setUser(null);
    window.addEventListener('session-expired', expired);
    return () => window.removeEventListener('session-expired', expired);
  }, []);
  const value = useMemo(() => ({ user, ready, signIn, signOut, updateUser }), [user, ready, signIn, signOut, updateUser]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
