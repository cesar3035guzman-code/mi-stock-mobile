<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue';
import BaseModal from '../components/BaseModal.vue';
import IonIcon from '../components/IonIcon.vue';
import { api, fmtMoney, fmtNum } from '../services/api';
import { useStore } from '../composables/useStore';

const { state, navigate, toast, refreshBranches, triggerRefresh } = useStore();

const sucursales = ref([]);
const cols = ref([]);
const matriz = ref([]);
const search = ref('');
const onlyAlerts = ref(false);
const modalOpen = ref(false);

const form = reactive({
  nombre: '',
  codigo: '',
  encargado: '',
  telefono: '',
  correo: '',
  direccion: '',
});

async function load() {
  const [sRes, mRes] = await Promise.all([api.get('/sucursales'), api.get('/inventario/matriz')]);
  sucursales.value = sRes.sucursales || [];
  cols.value = mRes.sucursales || [];
  matriz.value = mRes.matriz || [];
}

onMounted(load);
watch(() => state.refreshTick, load);

const filteredMatrix = computed(() => {
  const q = search.value.toLowerCase();
  return matriz.value.filter(
    (row) => (!onlyAlerts.value || row.tiene_alerta) && (!q || row.nombre.toLowerCase().includes(q) || row.codigo.toLowerCase().includes(q))
  );
});

function openSuggestedTransfer(row) {
  const s = row.sugerencia;
  state.quickModal = {
    type: 'transfer',
    payload: {
      origen_id: s.origen_id,
      destino_id: s.destino_id,
      producto_id: row.producto_id,
      cantidad: s.cantidad_sugerida,
      observaciones: `Equilibrio automático hacia ${s.destino_nombre}`,
    },
  };
}

async function createBranch() {
  try {
    await api.post('/sucursales', { ...form });
    toast('Sucursal registrada e interconectada al catálogo global', 'success');
    Object.assign(form, { nombre: '', codigo: '', encargado: '', telefono: '', correo: '', direccion: '' });
    modalOpen.value = false;
    await refreshBranches();
    triggerRefresh();
  } catch (err) {
    toast(err.message, 'error');
  }
}
</script>

<template>
  <div>
    <div class="page-header">
      <div>
        <h1>Sucursales</h1>
        <p>Existencias por almacén y sugerencias de traslado</p>
      </div>
      <div class="header-actions">
        <button class="btn btn-secondary" @click="state.quickModal = { type: 'transfer', payload: {} }">
          <IonIcon name="swap" :size="15" />
          <span>Transferir</span>
        </button>
        <button class="btn btn-primary" @click="modalOpen = true">
          <IonIcon name="add" :size="15" />
          <span>Nueva sucursal</span>
        </button>
      </div>
    </div>

    <div class="grid grid-4" style="margin-bottom: 20px;">
      <div
        v-for="s in sucursales"
        :key="s._id"
        class="card"
        :style="{ padding: '16px', borderTop: `3px solid ${s.es_matriz ? 'var(--primary)' : 'var(--border)'}` }"
      >
        <div style="display: flex; justify-content: space-between; align-items: start; gap: 8px;">
          <div>
            <strong style="font-size: 15px;">{{ s.nombre }}</strong>
            <div class="mono" style="font-size: 11px; color: var(--primary-light);">{{ s.codigo }} {{ s.es_matriz ? '· MATRIZ' : '' }}</div>
          </div>
          <span class="badge" :class="s.estado ? 'badge-success' : 'badge-danger'">{{ s.estado ? 'Activa' : 'Inactiva' }}</span>
        </div>
        <div style="font-size: 12px; color: var(--text2); margin: 10px 0;">
          <div>{{ s.direccion || 'Sin dirección' }}</div>
          <div>Encargado: {{ s.encargado || 'No asignado' }}</div>
        </div>
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px; padding-top: 10px; border-top: 1px solid var(--border);">
          <div>
            <small style="color: var(--text2); font-size: 11px;">Existencias</small>
            <div class="num" style="font-weight: 800; font-size: 16px;">{{ fmtNum(s.total_unidades) }} u.</div>
          </div>
          <div>
            <small style="color: var(--text2); font-size: 11px;">Valor costo</small>
            <div class="num" style="font-weight: 800; font-size: 15px; color: var(--primary-light);">{{ fmtMoney(s.valor_inventario) }}</div>
          </div>
        </div>
        <div style="margin-top: 10px; display: flex; justify-content: space-between; align-items: center;">
          <span v-if="s.alertas_bajo_stock > 0" class="badge badge-danger">{{ s.alertas_bajo_stock }} stock bajo</span>
          <span v-else class="badge badge-success">Stock óptimo</span>
          <button class="btn btn-secondary btn-xs" @click="navigate('inventario', { branchId: s._id })">Ver inventario</button>
        </div>
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <div>
          <div class="card-title">Matriz de stock por sucursal</div>
          <div class="card-subtitle">Comparación de existencias y reposición rápida</div>
        </div>
        <div class="toolbar" style="margin: 0;">
          <input v-model="search" class="input" placeholder="Filtrar producto o SKU..." style="width: 240px;" />
          <label style="display: flex; align-items: center; gap: 6px; font-size: 12.5px; cursor: pointer;">
            <input v-model="onlyAlerts" type="checkbox" /> Solo con alerta
          </label>
        </div>
      </div>

      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Producto</th>
              <th>Mín.</th>
              <th v-for="c in cols" :key="c._id" style="text-align: center;">
                {{ c.nombre }}
                <div class="mono" style="font-size: 10px; color: var(--cyan);">{{ c.codigo }}</div>
              </th>
              <th style="text-align: center;">Total Red</th>
              <th>Equilibrio Sugerido</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in filteredMatrix" :key="row.producto_id">
              <td>
                <strong>{{ row.nombre }}</strong>
                <div class="mono" style="font-size: 11px; color: var(--text-2);">{{ row.codigo }} · {{ row.categoria }}</div>
              </td>
              <td class="num">{{ row.stock_minimo }}</td>
              <td v-for="cell in row.sucursales" :key="cell.sucursal_id" style="text-align: center;">
                <span class="matrix-cell" :class="cell.bajo_stock ? 'low' : 'ok'" :title="cell.ubicacion">
                  <span class="num">{{ fmtNum(cell.existencia) }}</span>
                  <small>{{ cell.bajo_stock ? 'BAJO' : 'OK' }}</small>
                </span>
              </td>
              <td style="text-align: center;" class="num"><strong>{{ fmtNum(row.total) }}</strong></td>
              <td>
                <button v-if="row.sugerencia" class="btn btn-primary btn-xs" @click="openSuggestedTransfer(row)">
                  Enviar {{ row.sugerencia.cantidad_sugerida }} ({{ row.sugerencia.origen_nombre.split(' ')[0] }} → {{ row.sugerencia.destino_nombre.split(' ')[0] }})
                </button>
                <span v-else style="font-size: 12px; color: var(--text-2);">Equilibrado</span>
              </td>
            </tr>
            <tr v-if="!filteredMatrix.length">
              <td :colspan="cols.length + 4" class="empty-state">No hay coincidencias</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <BaseModal :open="modalOpen" title="Registrar nueva sucursal" @close="modalOpen = false">
      <form @submit.prevent="createBranch">
        <div class="form-row">
          <div class="form-group">
            <label class="field-label">Nombre de la sucursal *</label>
            <input v-model="form.nombre" class="input" required placeholder="Ej. Sucursal Poniente" />
          </div>
          <div class="form-group">
            <label class="field-label">Código *</label>
            <input v-model="form.codigo" class="input mono" required placeholder="Ej. SUC-005" />
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="field-label">Encargado</label>
            <input v-model="form.encargado" class="input" placeholder="Nombre del responsable" />
          </div>
          <div class="form-group">
            <label class="field-label">Teléfono</label>
            <input v-model="form.telefono" class="input" placeholder="3312345678" />
          </div>
        </div>
        <div class="form-group">
          <label class="field-label">Correo de contacto</label>
          <input v-model="form.correo" class="input" type="email" placeholder="poniente@mistock.com" />
        </div>
        <div class="form-group">
          <label class="field-label">Dirección</label>
          <input v-model="form.direccion" class="input" placeholder="Av. Patria 1200, Zapopan, Jal." />
        </div>
        <div style="display: flex; justify-content: flex-end; gap: 10px; margin-top: 14px;">
          <button type="button" class="btn btn-secondary" @click="modalOpen = false">Cancelar</button>
          <button type="submit" class="btn btn-primary">Guardar sucursal</button>
        </div>
      </form>
    </BaseModal>
  </div>
</template>
