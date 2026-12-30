import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL || '';

const api = axios.create({
  baseURL: API_BASE,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('preppulse_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error?.response?.status === 401 && !window.location.pathname.startsWith('/auth')) {
      localStorage.removeItem('preppulse_token');
      localStorage.removeItem('preppulse_user');
    }
    return Promise.reject(error);
  }
);

export const authAPI = {
  register: (data) => api.post('/api/auth/register', data),
  login: (data) => api.post('/api/auth/login', data),
  demo: () => api.post('/api/auth/demo'),
  me: () => api.get('/api/auth/me'),
  updateMe: (data) => api.patch('/api/auth/me', data),
};

export const interviewAPI = {
  create: (data) => api.post('/api/interviews', data),
  list: (params) => api.get('/api/interviews', { params }),
  get: (id) => api.get(`/api/interviews/${id}`),
  submitAnswer: (sessionId, answerId, data) =>
    api.post(`/api/interviews/${sessionId}/answers/${answerId}`, data),
  complete: (sessionId) => api.post(`/api/interviews/${sessionId}/complete`),
  remove: (sessionId) => api.delete(`/api/interviews/${sessionId}`),
};

export const questionAPI = {
  list: (params) => api.get('/api/questions', { params }),
  filters: () => api.get('/api/questions/meta/filters'),
  toggleBookmark: (id) => api.post(`/api/questions/${id}/bookmark`),
};

export const analyticsAPI = {
  dashboard: () => api.get('/api/analytics/dashboard'),
};

export const resumeAPI = {
  parse: (file) => {
    const formData = new FormData();
    formData.append('file', file);
    return api.post('/api/resume/parse', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
};

export const healthAPI = {
  check: () => api.get('/api/health'),
};

export default api;
