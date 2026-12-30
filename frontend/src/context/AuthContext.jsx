import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { authAPI } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('preppulse_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [loading, setLoading] = useState(true);

  const persistAuth = useCallback((token, userData) => {
    localStorage.setItem('preppulse_token', token);
    localStorage.setItem('preppulse_user', JSON.stringify(userData));
    setUser(userData);
  }, []);

  useEffect(() => {
    const token = localStorage.getItem('preppulse_token');
    if (!token) {
      setLoading(false);
      return;
    }
    authAPI
      .me()
      .then((res) => {
        setUser(res.data);
        localStorage.setItem('preppulse_user', JSON.stringify(res.data));
      })
      .catch(() => {
        localStorage.removeItem('preppulse_token');
        localStorage.removeItem('preppulse_user');
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const login = async (email, password) => {
    const { data } = await authAPI.login({ email, password });
    persistAuth(data.access_token, data.user);
    return data.user;
  };

  const register = async (payload) => {
    const { data } = await authAPI.register(payload);
    persistAuth(data.access_token, data.user);
    return data.user;
  };

  const loginDemo = async () => {
    const { data } = await authAPI.demo();
    persistAuth(data.access_token, data.user);
    return data.user;
  };

  const updateProfile = async (payload) => {
    const { data } = await authAPI.updateMe(payload);
    setUser(data);
    localStorage.setItem('preppulse_user', JSON.stringify(data));
    return data;
  };

  const logout = () => {
    localStorage.removeItem('preppulse_token');
    localStorage.removeItem('preppulse_user');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, loginDemo, updateProfile, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
