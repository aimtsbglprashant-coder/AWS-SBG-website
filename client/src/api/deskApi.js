import axios from 'axios';
import { getOrCreateDeviceId } from '../utils/deviceId';

const DESK_TOKEN_STORAGE_KEY = 'aws_sbg_desk_token';

const normalizeBaseOrigin = (rawUrl) => {
  if (!rawUrl) return '';
  return rawUrl.trim().replace(/\/+$/, '').replace(/\/api$/, '');
};

const API_BASE_ORIGIN = normalizeBaseOrigin(import.meta.env.VITE_API_URL || '');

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

export const clearDeskToken = () => {
  try {
    sessionStorage.removeItem(DESK_TOKEN_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
};

const deskApi = axios.create({
  baseURL: API_BASE_ORIGIN,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json'
  }
});

deskApi.interceptors.request.use(
  (config) => {
    const token = getDeskToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    config.headers['x-device-id'] = getOrCreateDeviceId();
    return config;
  },
  (error) => Promise.reject(error)
);

deskApi.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const reqUrl = error.config?.url || '';
    if (status === 401 && !reqUrl.includes('/api/desk/login')) {
      clearDeskToken();
    }
    return Promise.reject(error);
  }
);

export const deskAuthApi = {
  login: (payload) => deskApi.post('/api/desk/login', payload),
  logout: () => deskApi.post('/api/desk/logout'),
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