// Global auth state: current user, login/logout, token persistence.

import { createContext, useContext, useEffect, useState } from 'react';
import { authAPI } from '../services/api';
import { connectSocket, disconnectSocket } from '../services/socket';
import { clearUserDrafts } from '../services/drafts';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // On load, if a token exists, fetch the current user.
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      setLoading(false);
      return;
    }
    authAPI
      .me()
      .then((res) => {
        setUser(res.data.user);
        connectSocket();
      })
      .catch(() => localStorage.removeItem('token'))
      .finally(() => setLoading(false));
  }, []);

  const login = (token, userData) => {
    localStorage.setItem('token', token);
    setUser(userData);
    connectSocket();
  };

  // Explicit logout deletes this account's saved form drafts (shared phones).
  // An expired session passes { keepDrafts: true } so the work survives re-login.
  const logout = (opts = {}) => {
    if (!opts.keepDrafts && user?.id) clearUserDrafts(user.id);
    localStorage.removeItem('token');
    setUser(null);
    disconnectSocket();
  };

  // Let pages update the cached user (e.g. after going online).
  const updateUser = (patch) => setUser((u) => ({ ...u, ...patch }));

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
