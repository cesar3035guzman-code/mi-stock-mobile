// src/constants/api.js

export const API_BASE_URL = 'https://api.mi-stock.com/api/v1';
// Para desarrollo local usa: 'http://192.168.x.x:8000/api/v1'

export const ENDPOINTS = {
  // Auth
  LOGIN: '/auth/login',
  LOGOUT: '/auth/logout',
  ME: '/auth/me',
  REFRESH_TOKEN: '/auth/refresh',

  // Licencia
  CHECK_LICENSE: '/license/check',

  // Sucursales
  BRANCHES: '/branches',
  BRANCH_BY_ID: (id) => `/branches/${id}`,

  // Inventario
  PRODUCTS: '/products',
  PRODUCT_BY_ID: (id) => `/products/${id}`,
  PRODUCT_BY_BARCODE: (code) => `/products/barcode/${code}`,
  PRODUCT_STOCK: (id) => `/products/${id}/stock`,

  // Movimientos
  MOVEMENTS: '/movements',
  MOVEMENT_CREATE: '/movements',
  MOVEMENT_HISTORY: '/movements/history',

  // Alertas
  ALERTS: '/alerts',
  ALERT_MARK_READ: (id) => `/alerts/${id}/read`,
};

export const TIMEOUT = 15000; // 15 segundos
