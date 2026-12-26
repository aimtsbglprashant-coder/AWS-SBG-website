import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../api/axios';
import { getOrCreateDeviceId } from '../utils/deviceId';

const AuthContext = createContext(null);
const TOKEN_STORAGE_KEY = 'aws_sbg_admin_token';

const clearStoredTokens = () => {
  sessionStorage.removeItem(TOKEN_STORAGE_KEY);
  localStorage.removeItem(TOKEN_STORAGE_KEY);
};

export const AuthProvider = ({ children }) => {
  const [admin, setAdmin] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkAuth = async () => {
      try {
        // Clear any legacy persistent localStorage token
        localStorage.removeItem(TOKEN_STORAGE_KEY);

        const token = sessionStorage.getItem(TOKEN_STORAGE_KEY);
        if (!token) {
          setLoading(false);
          return;
        }
        const res = await api.get('/api/admin/me');
        if (res.data?.success) {
          setAdmin(res.data.admin);
        } else {
          clearStoredTokens();
          setAdmin(null);
        }
      } catch (err) {
        clearStoredTokens();
        setAdmin(null);
      } finally {
        setLoading(false);
      }
    };

    checkAuth();
  }, []);

  const login = async (email, password) => {
    const res = await api.post(
      '/api/admin/login',
      { email, password },
      {
        headers: {
          'x-device-id': getOrCreateDeviceId()
        }
      }
    );
    if (res.data?.success) {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      if (res.data.token) {
        sessionStorage.setItem(TOKEN_STORAGE_KEY, res.data.token);
      }
      setAdmin(res.data.admin);
      return res.data;
    }
    throw new Error(res.data.message || 'Login failed');
  };

  const changePassword = async (currentPassword, newPassword) => {
    const res = await api.post('/api/admin/change-password', {
      currentPassword,
      newPassword
    });
    if (res.data?.success) {
      if (res.data.token) {
        sessionStorage.setItem(TOKEN_STORAGE_KEY, res.data.token);
      }
      return res.data;
    }
    throw new Error(res.data?.message || 'Password change failed');
  };

  const logout = async () => {
    try {
      await api.post('/api/admin/logout');
    } catch (err) {
      // Continue client cleanup
    } finally {
      clearStoredTokens();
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
