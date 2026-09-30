// src/services/branchService.js
import apiClient from './apiClient';
import { ENDPOINTS } from '../constants/api';

export const branchService = {
  getBranches: () =>
    apiClient.get(ENDPOINTS.BRANCHES),

  getBranchById: (id) =>
    apiClient.get(ENDPOINTS.BRANCH_BY_ID(id)),
};
