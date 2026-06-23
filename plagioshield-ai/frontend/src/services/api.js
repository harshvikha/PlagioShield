import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  timeout: 120000,
});

// Attach token
api.interceptors.request.use(config => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Handle 401
api.interceptors.response.use(
  res => res,
  err => {
    if (err.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

// Auth
export const register = (data) => api.post('/auth/register', data);
export const login = (data) => api.post('/auth/login', data);
export const getMe = () => api.get('/auth/me');

// Checks
export const checkStandard = (formData, onProgress) =>
  api.post('/checks/standard', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress: e => onProgress && onProgress(Math.round((e.loaded * 100) / e.total))
  });

export const checkResearch = (formData, onProgress) =>
  api.post('/checks/research', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress: e => onProgress && onProgress(Math.round((e.loaded * 100) / e.total))
  });

export const checkGithub = (data) => api.post('/checks/github', data);

export const getHistory = (params) => api.get('/checks/history', { params });
export const getCheckById = (id) => api.get(`/checks/${id}`);
export const deleteCheck = (id) => api.delete(`/checks/${id}`);
export const getStats = () => api.get('/checks/stats');
export const downloadReport = (id) =>
  api.get(`/checks/report/${id}`, { responseType: 'blob' });

export default api;
