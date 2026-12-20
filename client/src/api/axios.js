import axios from 'axios';

const normalizeBaseOrigin = (rawUrl) => {
  if (!rawUrl) return '';
  return rawUrl.trim().replace(/\/+$/, '').replace(/\/api$/, '');
};

export const API_BASE_ORIGIN = normalizeBaseOrigin(import.meta.env.VITE_API_URL || '');

export const buildApiUrl = (path) => {
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  return `${API_BASE_ORIGIN}${cleanPath}`;
};

const api = axios.create({
  baseURL: API_BASE_ORIGIN,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json'
  }
});

api.interceptors.request.use((config) => {
  const token = sessionStorage.getItem('aws_sbg_admin_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
}, (error) => {
  return Promise.reject(error);
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const reqUrl = error.config?.url || '';
    if (status === 401 && !reqUrl.includes('/api/admin/login')) {
      sessionStorage.removeItem('aws_sbg_admin_token');
      localStorage.removeItem('aws_sbg_admin_token');
    }
    return Promise.reject(error);
  }
);

export const downloadAuthenticatedFile = async (path, filename) => {
  const res = await api.get(path, { responseType: 'blob' });
  const isXlsx = /\.xlsx$/i.test(filename);
  const headerType = res.headers?.['content-type'] || res.headers?.get?.('content-type') || '';
  const mimeType =
    headerType ||
    (isXlsx
      ? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      : 'text/csv;charset=utf-8;');
  const blobUrl = window.URL.createObjectURL(
    new Blob([res.data], { type: mimeType })
  );
  const link = document.createElement('a');
  link.href = blobUrl;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => window.URL.revokeObjectURL(blobUrl), 1000);
};

export const downloadAuthenticatedCsv = downloadAuthenticatedFile;

export default api;