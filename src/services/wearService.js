// src/services/wearService.js
// Envía la sesión activa (token + sucursal + URL de API) al smartwatch Wear OS.
// El reloj usa esos datos para llamar directamente a las mismas APIs REST que la app.
import { Platform } from 'react-native';
import MiStockWear from '../../modules/mistock-wear';
import { API_BASE_URL } from '../constants/api';

const available = Platform.OS === 'android' && !!MiStockWear;

export const wearService = {
  isAvailable: () => available,

  /** Lista de relojes conectados: [{ id, displayName, nearby }] */
  getConnectedNodes: async () => {
    if (!available) return [];
    try {
      return await MiStockWear.getConnectedNodes();
    } catch {
      return [];
    }
  },

  syncSession: async ({ token, user, branch }) => {
    if (!available || !token || !branch?.id) return false;
    await MiStockWear.syncSession({
      token,
      apiBaseUrl: API_BASE_URL,
      branchId: String(branch.id),
      branchName: branch.name || '',
      userName: user?.name || '',
      userEmail: user?.email || '',
    });
    return true;
  },

  clearSession: async () => {
    if (!available) return;
    try {
      await MiStockWear.clearSession();
    } catch (error) {
      console.warn('No se pudo cerrar la sesión del reloj:', error?.message);
    }
  },
};
