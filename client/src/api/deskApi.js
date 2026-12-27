import axios from 'axios';
import { getOrCreateDeviceId } from '../utils/deviceId';

const DESK_TOKEN_STORAGE_KEY = 'aws_sbg_desk_token';
const DESK_SESSION_ID_STORAGE_KEY = 'aws_sbg_desk_sid';

const normalizeBaseOrigin = (rawUrl) => {
  if (!rawUrl) return '';
  return rawUrl.trim().replace(/\/+$/, '').replace(/\/api$/, '');
};

const API_BASE_ORIGIN = normalizeBaseOrigin(import.meta.env.VITE_API_URL || '');

const safeGetDeviceId = () => {
  try {
    return getOrCreateDeviceId() || '';
  } catch {
    return '';
  }
};

export const getDeskToken = () => {
  try {
    return sessionStorage.getItem(DESK_TOKEN_STORAGE_KEY) || '';
  } catch {
    return '';
  }
};

export const setDeskToken = (token) => {
  try {
    if (token) {
      sessionStorage.setItem(DESK_TOKEN_STORAGE_KEY, token);
    }
  } catch {
    // ignore storage quota / privacy mode errors
  }
};

export const getDeskSessionId = () => {
  try {
    return sessionStorage.getItem(DESK_SESSION_ID_STORAGE_KEY) || '';
  } catch {
    return '';
  }
};

export const setDeskSessionId = (sessionId) => {
  try {
    if (sessionId) {
      sessionStorage.setItem(DESK_SESSION_ID_STORAGE_KEY, String(sessionId).trim());
    }
  } catch {
    // ignore storage quota / privacy mode errors
  }
};

export const clearDeskSessionId = () => {
  try {
    sessionStorage.removeItem(DESK_SESSION_ID_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
  try {
    localStorage.removeItem(DESK_SESSION_ID_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
};

export const clearDeskToken = () => {
  try {
    sessionStorage.removeItem(DESK_TOKEN_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
  try {
    localStorage.removeItem(DESK_TOKEN_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
  clearDeskSessionId();
};

export const clearDeskSession = clearDeskToken;

const deskApi = axios.create({
  baseURL: API_BASE_ORIGIN,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json'
  }
});

deskApi.interceptors.request.use(
  (config) => {
    config.headers = config.headers || {};

    const token = getDeskToken();
    if (token && !config.headers.Authorization) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    const sessionId = getDeskSessionId();
    if (sessionId && !config.headers['x-desk-session-id']) {
      config.headers['x-desk-session-id'] = sessionId;
    }

    const deviceId = safeGetDeviceId();
    if (deviceId) {
      config.headers['x-device-id'] = deviceId;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

deskApi.interceptors.response.use(
  (response) => {
    const reqUrl = response.config?.url || '';
    if (
      reqUrl.includes('/api/desk/login') &&
      response.data?.success &&
      response.data?.sessionId
    ) {
      setDeskSessionId(response.data.sessionId);
    }
    return response;
  },
  (error) => {
    const status = error.response?.status;
    const reqUrl = error.config?.url || '';
    // Clear stored credentials only on explicit 401; preserve 409/423/429 metadata and avoid clearing on transient network/5xx errors
    if (status === 401 && !reqUrl.includes('/api/desk/login')) {
      clearDeskToken();
    }
    return Promise.reject(error);
  }
);

export const deskAuthApi = {
  login: (payload) => deskApi.post('/api/desk/login', payload),
  logout: (sessionIdOverride) => {
    const sessionId = sessionIdOverride || getDeskSessionId();
    const headers = sessionId ? { 'x-desk-session-id': sessionId } : {};
    return deskApi.post(
      '/api/desk/logout',
      sessionId ? { sessionId } : {},
      { headers }
    );
  },
  me: () => deskApi.get('/api/desk/me')
};

export const deskOpsApi = {
  getEvents: () => deskApi.get('/api/desk/events'),
  scanAttendance: (payload) => deskApi.post('/api/desk/attendance/scan', payload),
  getAttendanceOverview: (params) => deskApi.get('/api/desk/attendance/overview', { params }),
  verifyRefreshment: (payload) => deskApi.post('/api/desk/refreshment/verify', payload),
  confirmRefreshment: (payload) => deskApi.post('/api/desk/refreshment/confirm', payload),
  getRefreshmentSummary: (params) => deskApi.get('/api/desk/refreshment/summary', { params }),
  getRefreshmentHistory: (params) => deskApi.get('/api/desk/refreshment/history', { params })
};

export default deskApi;