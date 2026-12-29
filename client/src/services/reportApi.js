import api from '../api/axios';

export const reportApi = {
  async getDashboard() {
    const res = await api.get('/api/reports/dashboard', { params: { _t: Date.now() } });
    return res.data;
  },

  async getDefaultTeam() {
    const res = await api.get('/api/reports/team-defaults');
    return res.data;
  },

  async getEventPrefill(eventId) {
    const res = await api.get(`/api/reports/prefill/${eventId}`);
    return res.data;
  },

  async listReports(params = {}) {
    const res = await api.get('/api/reports', {
      params: { ...params, _t: Date.now() }
    });
    return res.data;
  },

  async getReport(id) {
    const res = await api.get(`/api/reports/${id}`, { params: { _t: Date.now() } });
    return res.data;
  },

  async createReport(payload) {
    const res = await api.post('/api/reports', payload);
    return res.data;
  },

  async updateReport(id, payload) {
    const res = await api.put(`/api/reports/${id}`, payload);
    return res.data;
  },

  async autosaveReport(id, payload) {
    const res = await api.patch(`/api/reports/${id}/autosave`, payload);
    return res.data;
  },

  async approveReport(id) {
    const res = await api.post(`/api/reports/${id}/approve`);
    return res.data;
  },

  async duplicateReport(id) {
    const res = await api.post(`/api/reports/${id}/duplicate`);
    return res.data;
  },

  async deleteReport(id) {
    const res = await api.delete(`/api/reports/${id}`);
    return res.data;
  },

  async generateAiSection(id, section) {
    const res = await api.post(`/api/reports/${id}/ai-draft`, { section });
    return res.data;
  },

  async uploadAttachment(reportId, category, file, caption = '', onProgress) {
    const formData = new FormData();
    formData.append('category', category);
    if (caption) formData.append('caption', caption);
    formData.append('file', file);

    const res = await api.post(`/api/reports/${reportId}/attachments`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (evt) => {
        if (onProgress && evt.total) {
          onProgress(Math.round((evt.loaded / evt.total) * 100));
        }
      }
    });
    return res.data;
  },

  async generatePdf(id) {
    const res = await api.post(`/api/reports/${id}/pdf`);
    return res.data;
  },

  async fetchPdfBlobUrl(id, version = null) {
    const path = version ? `/api/reports/${id}/pdf/${version}` : `/api/reports/${id}/pdf`;
    const res = await api.get(path, {
      params: { disposition: 'inline', _t: Date.now() },
      responseType: 'blob'
    });
    const blob = new Blob([res.data], { type: 'application/pdf' });
    return window.URL.createObjectURL(blob);
  },

  async downloadPdf(id, { version = null, filename = 'event-report.pdf' } = {}) {
    const path = version ? `/api/reports/${id}/pdf/${version}` : `/api/reports/${id}/pdf`;
    const res = await api.get(path, {
      params: { disposition: 'attachment', _t: Date.now() },
      responseType: 'blob'
    });
    const blobUrl = window.URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
    const link = document.createElement('a');
    link.href = blobUrl;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => window.URL.revokeObjectURL(blobUrl), 1000);
  },

  async downloadAttachment(url, filename = 'attachment') {
    const res = await api.get(url, { responseType: 'blob' });
    const blobUrl = window.URL.createObjectURL(res.data);
    const link = document.createElement('a');
    link.href = blobUrl;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => window.URL.revokeObjectURL(blobUrl), 1000);
  },

  async getBranding() {
    const res = await api.get('/api/reports/branding', { params: { _t: Date.now() } });
    return res.data;
  },

  async updateBranding(payload) {
    const res = await api.put('/api/reports/branding', payload);
    return res.data;
  },

  async uploadBrandingLogo(file) {
    const formData = new FormData();
    formData.append('file', file);
    const res = await api.post('/api/reports/branding/logo', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
    return res.data;
  },

  async removeBrandingLogo(mode = 'placeholder') {
    const res = await api.delete('/api/reports/branding/logo', { params: { mode } });
    return res.data;
  },

  async extractProposalFromPdf({ reportId = null, file = null } = {}) {
    if (file) {
      const formData = new FormData();
      formData.append('file', file);
      const res = await api.post('/api/reports/extract-proposal-pdf', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      return res.data;
    }
    const res = await api.post('/api/reports/extract-proposal-pdf', { reportId });
    return res.data;
  },

  async generateProposal(id) {
    const res = await api.post(`/api/reports/${id}/proposal/generate`);
    return res.data;
  },

  async approveProposal(id) {
    const res = await api.post(`/api/reports/${id}/proposal/approve`);
    return res.data;
  },

  async fetchProtectedBlobUrl(url, fallbackMime = 'application/pdf') {
    const res = await api.get(url, { responseType: 'blob' });
    const headerMime = String(res.headers?.['content-type'] || '').toLowerCase();
    if (headerMime.includes('application/json') || headerMime.includes('text/html')) {
      throw new Error('Unexpected response format while loading attachment.');
    }
    const resolvedMime =
      headerMime && !headerMime.includes('application/octet-stream')
        ? headerMime.split(';')[0].trim()
        : fallbackMime;
    return URL.createObjectURL(new Blob([res.data], { type: resolvedMime }));
  },

  async fetchPosterPreviewImageUrl(attachmentUrl) {
    const clean = String(attachmentUrl || '').replace(/\/+$/, '');
    const res = await api.get(`${clean}/preview-image`, {
      params: { _t: Date.now() },
      responseType: 'blob'
    });
    const headerMime = String(res.headers?.['content-type'] || '').toLowerCase();
    if (!headerMime.includes('image/')) {
      throw new Error('Preview image unavailable');
    }
    return URL.createObjectURL(new Blob([res.data], { type: 'image/png' }));
  }
};
