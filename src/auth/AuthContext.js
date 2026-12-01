// Authentication state for the whole app. Holds the current user, restores the saved
// session on launch, and exposes login / logout. Uses the same JWT the web portal issues.
import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { setToken, getToken, setUnauthorizedHandler } from '../api/client';
import { AuthAPI } from '../api/endpoints';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [booting, setBooting] = useState(true);   // restoring session on launch
  const [error, setError] = useState('');

  const doLogout = useCallback(async () => {
    await setToken(null);
    setUser(null);
  }, []);

  // Force logout from anywhere a 401 happens.
  useEffect(() => { setUnauthorizedHandler(() => { setUser(null); }); }, []);

  // Restore a saved session: if a token exists, verify it with /auth/me.
  useEffect(() => {
    (async () => {
      try {
        const t = await getToken();
        if (t) {
          const { user: u } = await AuthAPI.me();
          setUser(u);
        }
      } catch { await setToken(null); }
      finally { setBooting(false); }
    })();
  }, []);

  const login = useCallback(async (username, password, role) => {
    setError('');
    const { token, user: u } = await AuthAPI.login(username.trim(), password, role);
    await setToken(token);
    setUser(u);
    return u;
  }, []);

  const refreshUser = useCallback(async () => {
    try { const { user: u } = await AuthAPI.me(); setUser(u); } catch { /* ignore */ }
  }, []);

  const isHead = user?.role === 'head';

  return (
    <AuthContext.Provider value={{ user, isHead, booting, error, setError, login, logout: doLogout, refreshUser, setUser }}>
      {children}
    </AuthContext.Provider>
  );
}
