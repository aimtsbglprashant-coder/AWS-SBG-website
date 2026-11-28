// Services API layer
import api from '../api/axios';

export const eventService = {
  getEvents: (params) => api.get('/api/events', { params }),
  getEventBySlug: (slug) => api.get(`/api/events/${slug}`),
  registerInitiate: (eventId, data) => api.post(`/api/events/${eventId}/register`, data),
  registerConfirm: (data) => api.post('/api/events/registration/confirm', data)
};

export const certificateService = {
  lookup: (data) => api.post('/api/certificates/lookup', data)
};

export const contactService = {
  submitMessage: (data) => api.post('/api/contact', data)
};

export default api;
