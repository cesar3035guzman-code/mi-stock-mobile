// src/services/apiClient.js
import axios from 'axios';
import { API_BASE_URL, TIMEOUT } from '../constants/api';

const instance = axios.create({
  baseURL: API_BASE_URL,
  timeout: TIMEOUT,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

// Request interceptor
instance.interceptors.request.use(
  (config) => {
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor — manejo global de errores
instance.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const message = error.response?.data?.message || 'Error de conexión';

    if (status === 401) {
      // Token expirado — el navigator lo manejará via AuthContext
      return Promise.reject({ type: 'UNAUTHORIZED', message });
    }
    if (status === 403) {
      return Promise.reject({ type: 'FORBIDDEN', message: 'Sin permisos para esta acción' });
    }
    if (status === 422) {
      return Promise.reject({ type: 'VALIDATION', errors: error.response.data.errors, message });
    }
    if (status === 404) {
      return Promise.reject({ type: 'NOT_FOUND', message: 'Recurso no encontrado' });
    }
    if (status >= 500) {
      return Promise.reject({ type: 'SERVER_ERROR', message: 'Error del servidor, intenta más tarde' });
    }

    return Promise.reject({ type: 'NETWORK_ERROR', message });
  }
);

const apiClient = {
  get: (url, config) => instance.get(url, config),
  post: (url, data, config) => instance.post(url, data, config),
  put: (url, data, config) => instance.put(url, data, config),
  patch: (url, data, config) => instance.patch(url, data, config),
  delete: (url, config) => instance.delete(url, config),

  setAuthToken: (token) => {
    instance.defaults.headers.common['Authorization'] = `Bearer ${token}`;
  },

  clearAuthToken: () => {
    delete instance.defaults.headers.common['Authorization'];
  },
};

export default apiClient;
