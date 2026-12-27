import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../api/axios';
import { getOrCreateDeviceId } from '../utils/deviceId';

const AuthContext = createContext(null);
const TOKEN_STORAGE_KEY = 'aws_sbg_admin_token';
const SESSION_ID_STORAGE_KEY = 'aws_sbg_admin_sid';

const safeGetDeviceId = () => {
  try {
    return getOrCreateDeviceId() || '';
  } catch {
    return '';
  }
};

const getSessionValue = (key) => {
  try {
    return sessionStorage.getItem(key) || '';
  } catch {
    return '';
  }
};

const setSessionValue = (key, value) => {
  try {
    if (value) {
      sessionStorage.setItem(key, value);
    }
  } catch {
    // Ignore storage quota / privacy mode errors
  }
};

const removeStorageKey = (storage, key) => {
  try {
    storage.removeItem(key);
  } catch {
    // Ignore storage errors
  }
};

const clearLegacyLocalStorage = () => {
  removeStorageKey(localStorage, TOKEN_STORAGE_KEY);
  removeStorageKey(localStorage, SESSION_ID_STORAGE_KEY);
};

const clearStoredSession = () => {
  removeStorageKey(sessionStorage, TOKEN_STORAGE_KEY);
  removeStorageKey(sessionStorage, SESSION_ID_STORAGE_KEY);
  clearLegacyLocalStorage();
};

const buildStructuredError = (res, fallbackMessage) => {
  const data = res?.data || {};
  const err = new Error(data.message || fallbackMessage);
  err.status = res?.status;
  err.code = data.code;
  err.lockUntil = data.lockUntil;
  err.retryAfterSeconds = data.retryAfterSeconds;
  err.response = {
    status: res?.status,
    data
  };
  return err;
};

const buildAuthHeaders = ({ token = '', sessionId = '' } = {}) => {
  const headers = {};
  const deviceId = safeGetDeviceId();
  if (deviceId) {
    headers['x-device-id'] = deviceId;
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  if (sessionId) {
    headers['x-admin-session-id'] = sessionId;
  }
  return headers;
};

export const AuthProvider = ({ children }) => {
  const [admin, setAdmin] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const checkAuth = async () => {
      try {
        clearLegacyLocalStorage();

        const token = getSessionValue(TOKEN_STORAGE_KEY);
        if (!token) {
          if (active) setLoading(false);
          return;
        }

        const sessionId = getSessionValue(SESSION_ID_STORAGE_KEY);
        const res = await api.get('/api/admin/me', {
          headers: buildAuthHeaders({ token, sessionId })
        });

        if (!active) return;

        if (res.data?.success) {
          setAdmin(res.data.admin);
        } else {
          clearStoredSession();
          setAdmin(null);
        }
      } catch (err) {
        if (!active) return;
        const status = err?.response?.status;
        // Clear stored token & sessionId only on explicit auth failure; avoid orphaning slots on transient network/5xx blips
        if (status === 401 || status === 403) {
          clearStoredSession();
        }
        setAdmin(null);
      } finally {
        if (active) setLoading(false);
      }
    };

    checkAuth();

    return () => {
      active = false;
    };
  }, []);

  const login = async (email, password) => {
    const res = await api.post(
      '/api/admin/login',
      { email, password },
      {
        headers: buildAuthHeaders()
      }
    );

    if (res.data?.success) {
      clearLegacyLocalStorage();
      if (res.data.token) {
        setSessionValue(TOKEN_STORAGE_KEY, res.data.token);
      }
      if (res.data.sessionId) {
        setSessionValue(SESSION_ID_STORAGE_KEY, res.data.sessionId);
      }
      setAdmin(res.data.admin);
      return res.data;
    }

    throw buildStructuredError(res, 'Login failed');
  };

  const changePassword = async (currentPassword, newPassword) => {
    const token = getSessionValue(TOKEN_STORAGE_KEY);
    const sessionId = getSessionValue(SESSION_ID_STORAGE_KEY);

    const res = await api.post(
      '/api/admin/change-password',
      { currentPassword, newPassword },
      {
        headers: buildAuthHeaders({ token, sessionId })
      }
    );

    if (res.data?.success) {
      if (res.data.token) {
        setSessionValue(TOKEN_STORAGE_KEY, res.data.token);
      }
      if (res.data.sessionId) {
        setSessionValue(SESSION_ID_STORAGE_KEY, res.data.sessionId);
      }
      return res.data;
    }

    throw buildStructuredError(res, 'Password change failed');
  };

  const logout = async () => {
    const token = getSessionValue(TOKEN_STORAGE_KEY);
    const sessionId = getSessionValue(SESSION_ID_STORAGE_KEY);

    try {
      await api.post(
        '/api/admin/logout',
        sessionId ? { sessionId } : {},
        {
          headers: buildAuthHeaders({ token, sessionId })
        }
      );
    } catch {
      // Continue client cleanup even if server session already expired
    } finally {
      clearStoredSession();
      setAdmin(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        admin,
        loading,
        login,
        logout,
        changePassword,
        isAuthenticated: !!admin
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};