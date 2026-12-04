<script setup>
import { computed, onMounted, ref } from 'vue';
import { useStore } from './composables/useStore';
import IonIcon from './components/IonIcon.vue';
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
  configuracion: ConfiguracionView,
};

const NAV_GROUPS = [
  {
    title: 'Principal',
    items: [
      { id: 'dashboard', icon: 'grid', label: 'Inicio' },
      { id: 'sucursales', icon: 'business', label: 'Sucursales' },
    ],
  },
  {
    title: 'Inventario',
    items: [
      { id: 'inventario', icon: 'layers', label: 'Inventario' },
      { id: 'transferencias', icon: 'swap', label: 'Transferencias', badgeKey: 'transfers' },
      { id: 'conteos', icon: 'clipboard', label: 'Conteos físicos' },
    ],
  },
  {
    title: 'Operaciones',
    items: [
      { id: 'productos', icon: 'pricetag', label: 'Productos' },
      { id: 'compras', icon: 'cart', label: 'Compras' },
      { id: 'ventas', icon: 'receipt', label: 'Ventas' },
    ],
  },
  {
    title: 'Administración',
    items: [
      { id: 'reportes', icon: 'chart', label: 'Reportes' },
      { id: 'usuarios', icon: 'people', label: 'Usuarios' },
      { id: 'auditoria', icon: 'shield', label: 'Auditoría' },
      { id: 'configuracion', icon: 'settings', label: 'Configuración' },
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
        <div class="brand-mark">
          <IonIcon name="cube" :size="18" />
        </div>
        <span class="brand-name">Mi-Stock</span>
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
            <IonIcon :name="item.icon" :size="17" />
            <span>{{ item.label }}</span>
            <span v-if="item.badgeKey === 'transfers' && state.activeTransfers > 0" class="nav-badge">
              {{ state.activeTransfers }}
            </span>
          </button>
        </div>
      </nav>
    </aside>

    <div class="main-area">
      <header class="topbar">
        <button class="menu-toggle" title="Menú" @click="sidebarOpen = !sidebarOpen">
          <IonIcon name="menu" :size="18" />
        </button>

        <div class="branch-switcher" title="Filtrar por sucursal">
          <IonIcon name="business" :size="16" />
          <select v-model="state.branchId" @change="refreshBadges">
            <option value="">Todas las sucursales ({{ state.branches.length }})</option>
            <option v-for="b in state.branches" :key="b._id" :value="b._id">{{ b.nombre }} ({{ b.codigo }})</option>
          </select>
        </div>

        <div class="topbar-search">
          <span class="search-ic"><IonIcon name="search" :size="15" /></span>
          <input
            v-model="globalSearch"
            type="search"
            placeholder="Buscar producto, SKU o código..."
            @keydown.enter="submitGlobalSearch"
          />
        </div>

        <div class="topbar-actions">
          <button class="icon-btn" title="Alertas de stock bajo" @click="state.drawerOpen = true">
            <IonIcon name="notifications" :size="18" />
            <span v-if="state.unreadAlerts > 0" class="dot-badge">{{ state.unreadAlerts > 99 ? '99+' : state.unreadAlerts }}</span>
          </button>

          <div class="user-chip">
            <div class="user-avatar">{{ userInitials }}</div>
            <div class="user-meta">
              <strong>{{ userFullName }}</strong>
              <small>{{ state.user.rol_nombre || state.user.rol }}</small>
            </div>
          </div>

          <button class="icon-btn" title="Cerrar sesión" @click="logout">
            <IonIcon name="logout" :size="17" />
          </button>
        </div>
      </header>

      <main class="page-body">
        <component :is="currentComponent" />
      </main>
    </div>

    <AlertsDrawer />
    <QuickModals />
  </div>

  <div class="toast-stack">
    <div v-for="t in state.toasts" :key="t.id" class="toast" :class="t.type">
      {{ t.message }}
    </div>
  </div>
</template>
