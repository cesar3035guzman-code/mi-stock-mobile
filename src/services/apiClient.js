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

let unauthorizedHandler = null;

// Response interceptor — manejo global de errores (códigos de la sección 6.4)
instance.interceptors.response.use(
  (response) => response,
  (error) => {
    if (!error.response) {
      return Promise.reject({
        type: 'NETWORK_ERROR',
        message: `No se pudo conectar con ${API_BASE_URL}. Revisa la URL y tu red.`,
      });
    }
    const { status, data } = error.response;
    const message = data?.mensaje || data?.message || `Error HTTP ${status}`;

    if (status === 401) {
      // No cerrar sesión por un login fallido; solo por token vencido.
      if (!error.config?.url?.includes('/auth/login') && unauthorizedHandler) unauthorizedHandler();
      return Promise.reject({ type: 'UNAUTHORIZED', message });
    }
    if (status === 403) {
      return Promise.reject({ type: 'FORBIDDEN', message: data?.mensaje || 'Sin permisos para esta acción' });
    }
    if (status === 404) {
      return Promise.reject({ type: 'NOT_FOUND', message: data?.mensaje || 'Recurso no encontrado' });
    }
    if (status === 409) {
      return Promise.reject({ type: 'CONFLICT', message });
    }
    if (status === 400 || status === 422) {
      const errors = data?.errores || data?.errors;
      const firstError = errors && Object.values(errors).flat()[0];
      return Promise.reject({ type: 'VALIDATION', errors, message: firstError || message });
    }
    if (status >= 500) {
      return Promise.reject({ type: 'SERVER_ERROR', message: 'Error del servidor, intenta más tarde' });
    }
    return Promise.reject({ type: 'HTTP_ERROR', message });
  }
);

const apiClient = {
  get: (url, config) => instance.get(url, config),
  post: (url, data, config) => instance.post(url, data, config),
  put: (url, data, config) => instance.put(url, data, config),
  patch: (url, data, config) => instance.patch(url, data, config),
  delete: (url, config) => instance.delete(url, config),

  setAuthToken: (token) => {
    instance.defaults.headers.common.Authorization = `Bearer ${token}`;
  },

  clearAuthToken: () => {
    delete instance.defaults.headers.common.Authorization;
  },

  /** AuthContext registra aquí qué hacer cuando el token venció (401). */
  onUnauthorized: (handler) => {
    unauthorizedHandler = handler;
  },
};

export default apiClient;
