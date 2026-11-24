// src/services/branchService.js
// Sección 8.3 de la documentación: GET /sucursales
import apiClient from './apiClient';
import { ENDPOINTS } from '../constants/api';
import { extractItem, extractList, normalizeBranch } from './normalizers';

export const branchService = {
  getBranches: async () => {
    const res = await apiClient.get(ENDPOINTS.BRANCHES);
    return { data: extractList(res.data, 'sucursales').map(normalizeBranch).filter((b) => b.active) };
  },

  getBranchById: async (id) => {
    const res = await apiClient.get(ENDPOINTS.BRANCH_BY_ID(id));
    return { data: normalizeBranch(extractItem(res.data, 'sucursal')) };
  },
};
