<script setup>
import { ref, watch } from 'vue';
import { api, fmtDate } from '../services/api';
import { useStore } from '../composables/useStore';
import IonIcon from './IonIcon.vue';

const { state, toast, refreshBadges } = useStore();
const list = ref([]);
const loading = ref(false);

async function load() {
  loading.value = true;
  try {
    const res = await api.get('/notificaciones', { sucursal_id: state.branchId });
    list.value = res.notificaciones || [];
  } finally {
    loading.value = false;
  }
}

watch(
  () => [state.drawerOpen, state.refreshTick, state.branchId],
  ([open]) => {
    if (open) load();
  }
);

async function markRead(id) {
  await api.patch(`/notificaciones/${id}/leer`);
  await load();
  await refreshBadges();
}

async function markAll() {
  await api.patch('/notificaciones/leer-todas', null, { query: { sucursal_id: state.branchId } });
  toast('Todas las alertas fueron marcadas como leídas', 'success');
  await load();
  await refreshBadges();
}
</script>

<template>
  <Teleport to="body">
    <div v-if="state.drawerOpen" class="drawer-backdrop" @click.self="state.drawerOpen = false">
      <div class="drawer-panel">
        <div class="modal-header">
          <div>
            <h3>Alertas de stock</h3>
            <small style="color: var(--text2);">Productos por debajo del mínimo</small>
          </div>
          <button class="icon-btn" style="width: 32px; height: 32px;" @click="state.drawerOpen = false" title="Cerrar">
            <IonIcon name="close" :size="16" />
          </button>
        </div>

        <div style="padding: 12px 20px; border-bottom: 1px solid var(--border); display: flex; justify-content: space-between; align-items: center;">
          <span style="font-size: 12px; color: var(--text2);">
            {{ list.filter((n) => !n.leida).length }} sin leer · {{ list.length }} total
          </span>
          <button class="btn btn-secondary btn-xs" @click="markAll">Marcar todas leídas</button>
        </div>

        <div class="modal-body" style="flex: 1;">
          <div v-if="loading" class="empty-state">Cargando alertas...</div>
          <div v-else-if="!list.length" class="empty-state">No hay alertas pendientes</div>
          <div v-else>
            <div v-for="n in list" :key="n._id" class="alert-item" :class="n.leida ? 'read' : 'critical'">
              <div style="display: flex; justify-content: space-between; align-items: center; gap: 8px;">
                <strong>{{ n.producto_nombre || n.titulo }}</strong>
                <span v-if="n.leida" class="badge badge-muted">Leída</span>
                <span v-else class="badge badge-danger">{{ n.existencia ?? 0 }} / mín {{ n.stock_minimo ?? 0 }}</span>
              </div>
              <div style="font-size: 12.5px; color: var(--text2); margin: 5px 0;">{{ n.mensaje }}</div>
              <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 8px;">
                <small style="color: var(--muted);">{{ fmtDate(n.fecha_creacion) }}</small>
                <button v-if="!n.leida" class="btn btn-secondary btn-xs" @click="markRead(n._id)">Marcar leída</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>
