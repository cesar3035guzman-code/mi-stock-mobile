// src/services/inventoryService.js
// Productos, inventario y notificaciones según las secciones 8.8, 8.9 y 8.14 de la documentación.
// Cada función devuelve { data } ya normalizado para que las pantallas no dependan del formato del backend.
import apiClient from './apiClient';
import { ENDPOINTS, QUERY } from '../constants/api';
import {
  extractItem, extractList, normalizeAlert, normalizeMovement, normalizeProduct,
} from './normalizers';

const branchParams = (branchId, extra = {}) =>
  (branchId ? { [QUERY.BRANCH]: branchId, ...extra } : extra);

export const inventoryService = {
  getProducts: async (branchId, { search, limit = 50 } = {}) => {
    const url = search ? ENDPOINTS.PRODUCT_SEARCH : ENDPOINTS.PRODUCTS;
    const params = branchParams(branchId, { [QUERY.LIMIT]: limit, ...(search ? { [QUERY.SEARCH]: search } : {}) });
    const res = await apiClient.get(url, { params });
    return { data: extractList(res.data, 'productos').map(normalizeProduct) };
  },

  getProductById: async (id, branchId) => {
    const res = await apiClient.get(ENDPOINTS.PRODUCT_BY_ID(id), { params: branchParams(branchId) });
    return { data: normalizeProduct(extractItem(res.data, 'producto')) };
  },

  // 8.8 "Buscar productos" admite código de barras como criterio.
  getProductByBarcode: async (code, branchId) => {
    const res = await apiClient.get(ENDPOINTS.PRODUCT_SEARCH, {
      params: branchParams(branchId, { [QUERY.BARCODE]: code }),
    });
    const product = extractList(res.data, 'productos')[0];
    if (!product) throw { type: 'NOT_FOUND', message: 'Producto no encontrado' };
    return { data: normalizeProduct(product) };
  },

  getProductStock: (productId, branchId) =>
    apiClient.get(ENDPOINTS.PRODUCT_STOCK(productId), { params: branchParams(branchId) }),

  /**
   * data: { product_id, branch_id, type: 'entrada'|'salida', quantity, notes, location }
   * Se envía a POST /inventario/entradas o /inventario/salidas (sección 9.4).
   */
  registerMovement: ({ product_id, branch_id, type, quantity, notes, location }) => {
    const url = type === 'salida' ? ENDPOINTS.INVENTORY_EXIT : ENDPOINTS.INVENTORY_ENTRY;
    const ubicacion = location && (location.aisle || location.shelf)
      ? `Pasillo ${location.aisle || '-'} · Anaquel ${location.shelf || '-'}`
      : undefined;
    return apiClient.post(url, {
      producto_id: product_id,
      sucursal_id: branch_id,
      cantidad: quantity,
      motivo: notes || (type === 'salida' ? 'Salida de mercancía' : 'Entrada de mercancía'),
      observaciones: notes || null,
      ...(ubicacion ? { ubicacion } : {}),
      origen: 'app-movil',
    });
  },

  getMovementHistory: async (branchId, { productId, limit = 50 } = {}) => {
    const res = productId
      ? await apiClient.get(ENDPOINTS.KARDEX(productId), { params: branchParams(branchId) })
      : await apiClient.get(ENDPOINTS.MOVEMENTS, { params: branchParams(branchId, { [QUERY.LIMIT]: limit }) });
    return { data: extractList(res.data, 'movimientos', 'kardex').map(normalizeMovement) };
  },

  // Alertas = notificaciones no leídas (stock bajo, etc.).
  getAlerts: async (branchId) => {
    const res = await apiClient.get(ENDPOINTS.NOTIFICATIONS_UNREAD, { params: branchParams(branchId) });
    return { data: extractList(res.data, 'notificaciones').map(normalizeAlert) };
  },

  markAlertRead: (id) => apiClient.patch(ENDPOINTS.NOTIFICATION_READ(id)),

  markAllAlertsRead: () => apiClient.patch(ENDPOINTS.NOTIFICATIONS_READ_ALL),
};
