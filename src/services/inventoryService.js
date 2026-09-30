// src/services/inventoryService.js
import apiClient from './apiClient';
import { ENDPOINTS } from '../constants/api';

export const inventoryService = {
  getProducts: (branchId, params = {}) =>
    apiClient.get(ENDPOINTS.PRODUCTS, { params: { branch_id: branchId, ...params } }),

  getProductById: (id) =>
    apiClient.get(ENDPOINTS.PRODUCT_BY_ID(id)),

  getProductByBarcode: (code, branchId) =>
    apiClient.get(ENDPOINTS.PRODUCT_BY_BARCODE(code), { params: { branch_id: branchId } }),

  getProductStock: (id, branchId) =>
    apiClient.get(ENDPOINTS.PRODUCT_STOCK(id), { params: { branch_id: branchId } }),

  registerMovement: (data) =>
    apiClient.post(ENDPOINTS.MOVEMENT_CREATE, data),
  // data: { product_id, branch_id, type: 'entrada'|'salida', quantity, notes, location }

  getMovementHistory: (branchId, params = {}) =>
    apiClient.get(ENDPOINTS.MOVEMENT_HISTORY, { params: { branch_id: branchId, ...params } }),

  getAlerts: (branchId) =>
    apiClient.get(ENDPOINTS.ALERTS, { params: { branch_id: branchId } }),

  markAlertRead: (id) =>
    apiClient.patch(ENDPOINTS.ALERT_MARK_READ(id)),
};
