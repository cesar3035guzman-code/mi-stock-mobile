// src/constants/api.js
// Rutas alineadas con la "Documentación técnica de las APIs REST del sistema Mi-Stock"
// (sección 6.1: /api/v1/<recurso>). Estas mismas rutas las usa el smartwatch.

// La URL se puede cambiar sin tocar código creando un archivo .env en la raíz:
//   EXPO_PUBLIC_API_BASE_URL=http://192.168.1.50:3000/api/v1   (backend simulado en tu PC)
// Emulador Android -> usa http://10.0.2.2:3000/api/v1
export const API_BASE_URL = (
  process.env.EXPO_PUBLIC_API_BASE_URL || 'https://api.mi-stock.com/api/v1'
).replace(/\/+$/, '');

export const ENDPOINTS = {
  // 8.1 Autenticación
  LOGIN: '/auth/login',
  LOGOUT: '/auth/logout',
  PROFILE: '/auth/perfil',
  RECOVER_PASSWORD: '/auth/recuperar-password',

  // 8.3 Sucursales
  BRANCHES: '/sucursales',
  BRANCH_BY_ID: (id) => `/sucursales/${id}`,

  // 8.8 Productos
  PRODUCTS: '/productos',
  PRODUCT_SEARCH: '/productos/buscar',
  PRODUCT_BY_ID: (id) => `/productos/${id}`,

  // 8.9 Inventario
  INVENTORY: '/inventario',
  PRODUCT_STOCK: (productId) => `/inventario/${productId}`,
  INVENTORY_ENTRY: '/inventario/entradas',
  INVENTORY_EXIT: '/inventario/salidas',
  MOVEMENTS: '/inventario/movimientos',
  KARDEX: (productId) => `/inventario/kardex/${productId}`,

  // 8.14 Notificaciones (alertas de stock bajo)
  NOTIFICATIONS: '/notificaciones',
  NOTIFICATIONS_UNREAD: '/notificaciones/no-leidas',
  NOTIFICATION_READ: (id) => `/notificaciones/${id}/leer`,
  NOTIFICATIONS_READ_ALL: '/notificaciones/leer-todas',
};

// Nombres de parámetros de consulta. Si el backend real usa otros, cámbialos aquí
// (y en smartwatch/app/.../ApiRoutes.kt para el reloj).
export const QUERY = {
  BRANCH: 'sucursal_id',
  SEARCH: 'q',
  BARCODE: 'codigo_barras',
  PRODUCT: 'producto_id',
  LIMIT: 'limite',
};

export const TIMEOUT = 15000; // 15 segundos
