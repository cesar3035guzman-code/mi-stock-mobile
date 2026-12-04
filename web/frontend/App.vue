<script setup>
import { computed, onMounted, ref } from 'vue';
import { useStore } from './composables/useStore';
import AlertsDrawer from './components/AlertsDrawer.vue';
import QuickModals from './components/QuickModals.vue';

import LoginView from './views/LoginView.vue';
import DashboardView from './views/DashboardView.vue';
import SucursalesView from './views/SucursalesView.vue';
import InventarioView from './views/InventarioView.vue';
import TransferenciasView from './views/TransferenciasView.vue';
import ConteosView from './views/ConteosView.vue';
import ProductosView from './views/ProductosView.vue';
import ComprasView from './views/ComprasView.vue';
import VentasView from './views/VentasView.vue';
import ReportesView from './views/ReportesView.vue';
import UsuariosView from './views/UsuariosView.vue';
import AuditoriaView from './views/AuditoriaView.vue';
import MovilView from './views/MovilView.vue';
import ConfiguracionView from './views/ConfiguracionView.vue';

const { state, navigate, logout, bootAuth, refreshBadges } = useStore();
const sidebarOpen = ref(false);
const globalSearch = ref('');

const VIEW_MAP = {
  dashboard: DashboardView,
  sucursales: SucursalesView,
  inventario: InventarioView,
  transferencias: TransferenciasView,
  conteos: ConteosView,
  productos: ProductosView,
  compras: ComprasView,
  ventas: VentasView,
  reportes: ReportesView,
  usuarios: UsuariosView,
  auditoria: AuditoriaView,
  movil: MovilView,
  configuracion: ConfiguracionView,
};

const NAV_GROUPS = [
  {
    title: 'Principal',
    items: [
      { id: 'dashboard', icon: '📊', label: 'Dashboard' },
      { id: 'sucursales', icon: '🏢', label: 'Red de Sucursales' },
    ],
  },
  {
    title: 'Almacén Interconectado',
    items: [
      { id: 'inventario', icon: '📦', label: 'Inventario & Kardex' },
      { id: 'transferencias', icon: '🔁', label: 'Transferencias', badgeKey: 'transfers' },
      { id: 'conteos', icon: '📋', label: 'Conteos Físicos' },
    ],
  },
  {
    title: 'Catálogo y Comercial',
    items: [
      { id: 'productos', icon: '🏷️', label: 'Productos & Categorías' },
      { id: 'compras', icon: '🚚', label: 'Compras & Proveedores' },
      { id: 'ventas', icon: '🧾', label: 'Ventas & Clientes' },
    ],
  },
  {
    title: 'Control y Ecosistema',
    items: [
      { id: 'reportes', icon: '📈', label: 'Reportes' },
      { id: 'usuarios', icon: '👥', label: 'Usuarios & Roles' },
      { id: 'auditoria', icon: '🛡️', label: 'Auditoría' },
      { id: 'movil', icon: '📱', label: 'App Móvil & Reloj', live: true },
      { id: 'configuracion', icon: '⚙️', label: 'Configuración SaaS' },
    ],
  },
];

const currentComponent = computed(() => VIEW_MAP[state.route] || DashboardView);

const userFullName = computed(() => {
  const u = state.user;
  if (!u) return '';
  return [u.nombre, u.apellidos].filter(Boolean).join(' ') || u.correo;
});

const userInitials = computed(() =>
  userFullName.value
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase() || 'MS'
);

function go(route) {
  navigate(route);
  sidebarOpen.value = false;
}

function submitGlobalSearch() {
  navigate('productos', { search: globalSearch.value.trim() });
}

onMounted(bootAuth);
</script>

<template>
  <LoginView v-if="!state.user" />

  <div v-else class="app-shell">
    <aside class="sidebar" :class="{ open: sidebarOpen }">
      <div class="sidebar-header">
        <div class="brand-wordmark" style="font-size: 19px;">
          <span class="brand-icon" style="width: 32px; height: 32px;">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
              <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
              <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
              <line x1="12" y1="22.08" x2="12" y2="12" />
            </svg>
          </span>
          <span><span class="brand-text-mi">MI-</span><span class="brand-text-stock">STOCK</span></span>
          <span class="badge badge-mint" style="font-size: 10px; padding: 1px 6px;">Vue 3</span>
        </div>
      </div>

      <nav class="sidebar-nav">
        <div v-for="group in NAV_GROUPS" :key="group.title" class="nav-group">
          <div class="nav-group-title">{{ group.title }}</div>
          <button
            v-for="item in group.items"
            :key="item.id"
            class="nav-item"
            :class="{ active: state.route === item.id }"
            @click="go(item.id)"
          >
            <span>{{ item.icon }}</span>
            <span>{{ item.label }}</span>
            <span v-if="item.badgeKey === 'transfers' && state.activeTransfers > 0" class="nav-badge mint">
              {{ state.activeTransfers }}
            </span>
            <span v-else-if="item.live" class="nav-badge mint">LIVE</span>
          </button>
        </div>
      </nav>

      <div class="sidebar-footer">
        <a class="repo-pill" href="https://github.com/gio123789/mi-stock-mobile" target="_blank" rel="noopener">
          <span style="font-size: 18px;">📲</span>
          <div>
            <strong>mi-stock-mobile</strong>
            <small>Android + Wear OS conectado ↗</small>
          </div>
        </a>
      </div>
    </aside>

    <div class="main-area">
      <header class="topbar">
        <button class="menu-toggle" title="Menú" @click="sidebarOpen = !sidebarOpen">☰</button>

        <div class="branch-switcher" title="Filtrar vista por sucursal">
          <span>🏢</span>
          <select v-model="state.branchId" @change="refreshBadges">
            <option value="">Todas las sucursales ({{ state.branches.length }})</option>
            <option v-for="b in state.branches" :key="b._id" :value="b._id">{{ b.nombre }} ({{ b.codigo }})</option>
          </select>
        </div>

        <div class="topbar-search">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
            <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input
            v-model="globalSearch"
            type="search"
            placeholder="Buscar producto, SKU o código de barras (Enter)..."
            @keydown.enter="submitGlobalSearch"
          />
        </div>

        <div class="topbar-actions">
          <button
            class="badge"
            :class="state.mongo.connected ? 'badge-success' : 'badge-warning'"
            style="padding: 6px 11px; font-size: 11.5px; cursor: pointer;"
            title="Ver estado de MongoDB y respaldos"
            @click="go('configuracion')"
          >
            🍃 {{ state.mongo.connected ? `MongoDB · ${state.mongo.db_name}` : state.mongo.engine }}
          </button>

          <div class="sync-pill" :class="{ offline: !state.sseOnline }" title="Sincronización en tiempo real con API REST /api/v1">
            <span class="pulse-dot" />
            <span class="sync-label">{{ state.sseOnline ? 'En vivo · API v1' : 'Reconectando...' }}</span>
          </div>

          <button class="icon-btn" title="Alertas de stock bajo" @click="state.drawerOpen = true">
            <span>🔔</span>
            <span v-if="state.unreadAlerts > 0" class="dot-badge">{{ state.unreadAlerts > 99 ? '99+' : state.unreadAlerts }}</span>
          </button>

          <div class="user-chip">
            <div class="user-avatar">{{ userInitials }}</div>
            <div class="user-meta">
              <strong>{{ userFullName }}</strong>
              <small>{{ state.user.rol_nombre || state.user.rol }}</small>
            </div>
          </div>

          <button class="icon-btn" title="Cerrar sesión" @click="logout">🚪</button>
        </div>
      </header>

      <main class="page-body">
        <component :is="currentComponent" />
      </main>
    </div>

    <AlertsDrawer />
    <QuickModals />
  </div>

  <!-- Toast stack -->
  <div class="toast-stack">
    <div v-for="t in state.toasts" :key="t.id" class="toast" :class="t.type">
      {{ t.message }}
    </div>
  </div>
</template>
