// src/services/authService.js
// Sección 8.1 de la documentación: POST /auth/login { correo, password } -> { mensaje, usuario, token }
import apiClient from './apiClient';
import { ENDPOINTS } from '../constants/api';

export const authService = {
  login: (email, password) =>
    apiClient.post(ENDPOINTS.LOGIN, { correo: email, password }),

  logout: () =>
    apiClient.post(ENDPOINTS.LOGOUT),

  profile: () =>
    apiClient.get(ENDPOINTS.PROFILE),

  recoverPassword: (email) =>
    apiClient.post(ENDPOINTS.RECOVER_PASSWORD, { correo: email }),
};
