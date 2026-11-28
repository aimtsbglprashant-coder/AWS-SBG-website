import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../api/axios';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [admin, setAdmin] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const token = localStorage.getItem('aws_sbg_admin_token');
        if (!token) {
          setLoading(false);
          return;
        }
        const res = await api.get('/api/admin/me');
        if (res.data?.success) {
          setAdmin(res.data.admin);
        } else {
          localStorage.removeItem('aws_sbg_admin_token');
          setAdmin(null);
        }
      } catch (err) {
        localStorage.removeItem('aws_sbg_admin_token');
        setAdmin(null);
      } finally {
        setLoading(false);
      }
    };

    checkAuth();
  }, []);

  const login = async (email, password) => {
    const res = await api.post('/api/admin/login', { email, password });
    if (res.data?.success) {
      if (res.data.token) {
        localStorage.setItem('aws_sbg_admin_token', res.data.token);
      }
      setAdmin(res.data.admin);
      return res.data;
    }
    throw new Error(res.data.message || 'Login failed');
  };

  const logout = async () => {
    try {
      await api.post('/api/admin/logout');
    } catch (err) {
      // Continue client cleanup
    } finally {
      localStorage.removeItem('aws_sbg_admin_token');
      setAdmin(null);
    }
  };

  return (
    <AuthContext.Provider value={{ admin, loading, login, logout, isAuthenticated: !!admin }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};
