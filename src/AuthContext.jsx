import { createContext, useContext, useEffect, useState } from 'react';
import { api, getToken, setToken, clearToken } from './api.js';

const AuthCtx = createContext(null);
export const useAuth = () => useContext(AuthCtx);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!getToken()) return setReady(true);
    api.me().then(setUser).catch(clearToken).finally(() => setReady(true));
  }, []);

  useEffect(() => {
    const expired = () => setUser(null);
    window.addEventListener('auth:expired', expired);
    return () => window.removeEventListener('auth:expired', expired);
  }, []);

  const finish = ({ token, user }) => {
    setToken(token);
    setUser(user);
  };

  const value = {
    user,
    ready,
    login: async (form) => finish(await api.login(form)),
    register: async (form) => finish(await api.register(form)),
    logout: () => {
      clearToken();
      setUser(null);
    },
  };

  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}
