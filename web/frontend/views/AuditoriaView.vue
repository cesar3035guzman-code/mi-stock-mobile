<script setup>
import { computed, onMounted, ref, watch } from 'vue';
import { api, fmtDate } from '../services/api';
import { useStore } from '../composables/useStore';

const { state } = useStore();
const logs = ref([]);
const search = ref('');
const modFilter = ref('');

async function load() {
  const res = await api.get('/auditoria');
  logs.value = res.auditoria || [];
}

onMounted(load);
watch(() => state.refreshTick, load);

const modules = computed(() => [...new Set(logs.value.map((l) => l.modulo))]);
const filtered = computed(() => {
  const q = search.value.toLowerCase();
  return logs.value.filter(
    (l) =>
      (!modFilter.value || l.modulo === modFilter.value) &&
      (!q || [l.usuario_nombre, l.accion, l.descripcion, l.modulo].some((v) => String(v || '').toLowerCase().includes(q)))
  );
});
</script>

<template>
  <div>
    <div class="page-header">
      <div>
        <h1>Bitácora de Auditoría</h1>
        <p>Registro inmutable de todas las acciones críticas realizadas en Web, App Móvil y Smartwatch</p>
      </div>
    </div>

    <div class="card">
      <div class="toolbar">
        <input v-model="search" class="input" placeholder="Filtrar por usuario, acción o descripción..." />
        <select v-model="modFilter" class="input" style="max-width: 200px;">
          <option value="">Todos los módulos</option>
          <option v-for="m in modules" :key="m" :value="m">{{ m }}</option>
        </select>
      </div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Fecha</th><th>Usuario</th><th>Módulo</th><th>Acción</th><th>Descripción</th><th>IP</th></tr></thead>
          <tbody>
            <tr v-for="l in filtered" :key="l._id">
              <td style="font-size: 12px; white-space: nowrap;">{{ fmtDate(l.fecha) }}</td>
              <td><strong>{{ l.usuario_nombre }}</strong></td>
              <td><span class="badge badge-info">{{ l.modulo }}</span></td>
              <td><span class="badge badge-muted">{{ l.accion }}</span></td>
              <td style="font-size: 12.5px;">{{ l.descripcion }}</td>
              <td class="mono" style="font-size: 11.5px; color: var(--text-2);">{{ l.direccion_ip }}</td>
            </tr>
            <tr v-if="!filtered.length"><td colspan="6" class="empty-state">Sin registros de auditoría</td></tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>
