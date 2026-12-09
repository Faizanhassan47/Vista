import React, { useState, useEffect, useRef } from 'react';
import toast from 'react-hot-toast';
import { authApi } from '../../api';
import { AuthContext } from './AuthContext';

function clearClientAuthCookies() {
  // csrf_token is readable; access_token is HttpOnly and cleared by the server.
  document.cookie = 'csrf_token=; Max-Age=0; path=/';
}

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sessionExpired, setSessionExpired] = useState(false);
  const userRef = useRef(user);
  userRef.current = user;

  const checkAuth = async () => {
    try {
      const res = await authApi.meRaw();
      if (res.ok) {
        const data = await res.json();
        setUser(data);
        return true;
      }
      setUser(null);
      return false;
    } catch {
      setUser(null);
      return false;
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let mounted = true;
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 12000);

    setSessionExpired(false);
    authApi.meRaw(controller.signal)
      .then(async (res) => {
        if (!mounted) return;
        if (res.ok) {
          const data = await res.json();
          if (mounted) setUser(data);
        } else if (mounted) {
          setUser(null);
        }
      })
      .catch(() => {
        if (mounted) setUser(null);
      })
      .finally(() => {
        window.clearTimeout(timeout);
        if (mounted) setLoading(false);
      });

    const clearUser = (event) => {
      const url = event?.detail?.url || '';
      if (url.includes('/api/auth/me') && !userRef.current) return;
      if (userRef.current) {
        setSessionExpired(true);
        toast.error('Session expired — please sign in again', { id: 'session-expired' });
      }
      clearClientAuthCookies();
      setUser(null);
    };
    window.addEventListener('auth:unauthorized', clearUser);
    return () => {
      mounted = false;
      controller.abort();
      window.clearTimeout(timeout);
      window.removeEventListener('auth:unauthorized', clearUser);
    };
  }, []);

  const login = async (username, password) => {
    const formData = new URLSearchParams();
    formData.append('username', username);
    formData.append('password', password);

    const res = await authApi.login(formData);

    if (res.ok) {
      setSessionExpired(false);
      const ok = await checkAuth();
      if (!ok) return { success: false, message: 'Signed in, but the session could not be established' };
      return { success: true };
    }
    const data = await res.json().catch(() => ({}));
    return { success: false, message: data.detail || 'Login failed' };
  };

  const logout = async () => {
    try {
      await authApi.logout();
    } finally {
      clearClientAuthCookies();
      setSessionExpired(false);
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, loading, sessionExpired }}>
      {children}
    </AuthContext.Provider>
  );
};

export { useAuth } from './useAuth';
