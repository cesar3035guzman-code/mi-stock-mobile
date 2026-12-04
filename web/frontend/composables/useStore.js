import { reactive } from 'vue';
import { api, connectStream, clearSession, saveSession, getToken, onUnauthorized } from '../services/api';

const state = reactive({
  user: null,
  route: 'dashboard',
  branchId: '',
  branches: [],
  unreadAlerts: 0,
  activeTransfers: 0,
  sseOnline: false,
  mongo: { connected: false, engine: 'MongoDB', db_name: 'mi_stock', total_documentos: 0 },
  soloLecturaMovil: true,
  pendingSearch: '',
  refreshTick: 0,
  toasts: [],
  drawerOpen: false,
  quickModal: null, // { type: 'movement' | 'transfer', payload }
});

let toastId = 0;

export function toast(message, type = 'info', ms = 3600) {
  const id = ++toastId;
  state.toasts.push({ id, message, type });
  setTimeout(() => {
    const idx = state.toasts.findIndex((t) => t.id === id);
    if (idx >= 0) state.toasts.splice(idx, 1);
  }, ms);
}

export function triggerRefresh() {
  state.refreshTick++;
}

export function navigate(route, opts = {}) {
  state.route = route;
  if (opts.search !== undefined) state.pendingSearch = opts.search;
  if (opts.branchId !== undefined) state.branchId = opts.branchId;
}

export async function refreshBranches() {
  const res = await api.get('/sucursales');
  state.branches = res.sucursales || [];
  if (state.branchId && !state.branches.some((b) => b._id === state.branchId)) {
    state.branchId = '';
  }
}

export async function refreshBadges() {
  try {
    const [alRes, trfRes, sysRes] = await Promise.all([
      api.get('/notificaciones/no-leidas', { sucursal_id: state.branchId }),
      api.get('/inventario/transferencias', { sucursal_id: state.branchId }),
      api.get('/system/info'),
    ]);
    state.unreadAlerts = (alRes.notificaciones || []).length;
    state.activeTransfers = (trfRes.transferencias || []).filter(
      (t) => t.estado === 'pendiente' || t.estado === 'enviada'
    ).length;
    if (sysRes.mongodb) state.mongo = sysRes.mongodb;
    if (sysRes.solo_lectura_movil !== undefined) state.soloLecturaMovil = sysRes.solo_lectura_movil;
  } catch {
    /* ignore */
  }
}

export async function enterApp(user) {
  state.user = user;
  await refreshBranches();
  await refreshBadges();

  let timer = null;
  connectStream({
    onStatus: (ok) => {
      state.sseOnline = ok;
    },
    onEvent: (ev, payload) => {
      if (ev === 'movement' && payload.origen && payload.origen !== 'web') {
        const dev = payload.origen === 'smartwatch' ? '⌚ Smartwatch' : '📱 App Móvil';
        const m = payload.movimiento;
        toast(`${dev}: ${m.tipo} ×${m.cantidad} de ${m.producto_nombre} (${m.sucursal_nombre})`, 'mint', 5000);
      } else if (ev === 'session' && payload.dispositivo && !/web/i.test(payload.dispositivo)) {
        toast(`🔗 ${payload.usuario} conectado desde ${payload.dispositivo}`, 'info', 4500);
      }
      clearTimeout(timer);
      timer = setTimeout(() => {
        refreshBadges();
        triggerRefresh();
      }, 300);
    },
  });
}

export async function logout() {
  try {
    await api.post('/auth/logout', {});
  } catch {
    /* ignore */
  }
  clearSession();
  state.user = null;
  state.sseOnline = false;
  toast('Sesión cerrada correctamente', 'info');
}

export async function bootAuth() {
  onUnauthorized(() => {
    toast('Tu sesión ha expirado. Inicia sesión nuevamente.', 'warning');
    clearSession();
    state.user = null;
    state.sseOnline = false;
  });

  const token = getToken();
  if (!token) return;
  try {
    const res = await api.get('/auth/perfil');
    saveSession(token, res.usuario);
    await enterApp(res.usuario);
  } catch {
    clearSession();
  }
}

export function useStore() {
  return {
    state,
    toast,
    navigate,
    triggerRefresh,
    refreshBranches,
    refreshBadges,
    enterApp,
    logout,
    bootAuth,
  };
}
