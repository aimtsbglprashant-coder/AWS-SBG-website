// Services API layer
import api from '../api/axios';
import { getOrCreateDeviceId } from '../utils/deviceId';

export { getOrCreateDeviceId };

export const eventService = {
  getEvents: (params) => api.get('/api/events', { params }),
  getEventBySlug: (slug) => api.get(`/api/events/${slug}`),
  registerInitiate: (eventId, data) => api.post(`/api/events/${eventId}/register`, data),
  registerConfirm: (data) => api.post('/api/events/registration/confirm', data),
  toggleRegistrationStatus: (id, data = {}) =>
    api.patch(`/api/events/admin/${id}/registration-status`, data)
};

export const certificateService = {
  lookup: (data) => api.post('/api/certificates/lookup', data)
};

export const contactService = {
  submitMessage: (data) => api.post('/api/contact', data)
};

export const quizService = {
  // Public
  getPublicQuizzes: () => api.get('/api/quizzes'),
  getPublicQuizDetails: (idOrSlug) => api.get(`/api/quizzes/details/${idOrSlug}`),
  startAttempt: (quizId, data) => api.post(`/api/quizzes/${quizId}/start`, data),
  getAttempt: (attemptId) => api.get(`/api/quizzes/attempt/${attemptId}`),
  saveAnswer: (attemptId, data) => api.post(`/api/quizzes/attempt/${attemptId}/answer`, data),
  submitAttempt: (attemptId, data) => api.post(`/api/quizzes/attempt/${attemptId}/submit`, data),
  getAttemptResult: (attemptId) => api.get(`/api/quizzes/attempt/${attemptId}/result`),
  getLeaderboard: (quizId) => api.get(`/api/quizzes/${quizId}/leaderboard`),

  // Admin CMS
  getAdminQuizzes: () => api.get('/api/quizzes/admin/all'),
  getAdminQuizById: (id) => api.get(`/api/quizzes/admin/${id}`),
  createQuiz: (data) => api.post('/api/quizzes/admin/create', data),
  updateQuiz: (id, data) => api.put(`/api/quizzes/admin/${id}`, data),
  deleteQuiz: (id) => api.delete(`/api/quizzes/admin/${id}`),
  publishQuiz: (id) => api.patch(`/api/quizzes/admin/${id}/publish`),
  closeQuiz: (id) => api.patch(`/api/quizzes/admin/${id}/close`),
  addQuestion: (id, data) => api.post(`/api/quizzes/admin/${id}/questions`, data),
  updateQuestion: (id, questionId, data) => api.put(`/api/quizzes/admin/${id}/questions/${questionId}`, data),
  deleteQuestion: (id, questionId) => api.delete(`/api/quizzes/admin/${id}/questions/${questionId}`),
  uploadPdfAndExtract: (id, formData) =>
    api.post(id ? `/api/quizzes/admin/${id}/pdf-upload` : '/api/quizzes/admin/pdf-upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  getDraftQuestions: (id) => api.get(id ? `/api/quizzes/admin/${id}/drafts` : '/api/quizzes/admin/drafts/all'),
  approveDraftQuestions: (id, data) => api.post(`/api/quizzes/admin/${id}/approve-drafts`, data),
  getQuizParticipants: (id) => api.get(`/api/quizzes/admin/${id}/participants`),
  exportCsv: (id, format = 'csv') => {
    const query = format === 'xlsx' ? '?format=xlsx' : '';
    return api.get(`/api/quizzes/admin/${id}/export${query}`, { responseType: 'blob' });
  },
  exportExcel: (id) =>
    api.get(`/api/quizzes/admin/${id}/export?format=xlsx`, { responseType: 'blob' }),
};

export default api;
