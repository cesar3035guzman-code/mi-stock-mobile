// src/services/authService.js
import apiClient from './apiClient';
import { ENDPOINTS } from '../constants/api';

export const authService = {
  login: (email, password) =>
    apiClient.post(ENDPOINTS.LOGIN, { email, password }),

  logout: () =>
    apiClient.post(ENDPOINTS.LOGOUT),

  me: () =>
    apiClient.get(ENDPOINTS.ME),

  checkLicense: () =>
    apiClient.get(ENDPOINTS.CHECK_LICENSE),
};
