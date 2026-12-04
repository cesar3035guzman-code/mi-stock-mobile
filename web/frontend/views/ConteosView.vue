<script setup>
import { onMounted, ref, watch } from 'vue';
import BaseModal from '../components/BaseModal.vue';
import IonIcon from '../components/IonIcon.vue';
import { api, fmtNum, fmtDate, statusMeta } from '../services/api';
import { useStore } from '../composables/useStore';

const { state, toast, triggerRefresh } = useStore();

const list = ref([]);
const modalOpen = ref(false);
const countBranch = ref('');
const observaciones = ref('');
const aplicarAjuste = ref(true);
const countRows = ref([]);

async function load() {
  const res = await api.get('/inventario/conteos', { sucursal_id: state.branchId });
  list.value = res.conteos || [];
}

onMounted(load);
watch(() => [state.branchId, state.refreshTick], load);

async function loadBranchRows(branchId) {
  const res = await api.get('/inventario', { sucursal_id: branchId });
  countRows.value = (res.inventario || []).slice(0, 8).map((r) => ({
    producto_id: r.producto_id,
    producto_nombre: r.producto_nombre,
    codigo: r.codigo,
    existencia_sistema: r.existencia,
    existencia_fisica: r.existencia,
  }));
}

async function openNew() {
  countBranch.value = state.branchId || state.branches[0]?._id || '';
  observaciones.value = '';
  aplicarAjuste.value = true;
  await loadBranchRows(countBranch.value);
  modalOpen.value = true;
}

async function submitCount() {
  try {
    const res = await api.post('/inventario/conteos', {
      sucursal_id: countBranch.value,
      observaciones: observaciones.value,
      aplicar_ajuste: aplicarAjuste.value,
      productos: countRows.value.map((r) => ({
        producto_id: r.producto_id,
        existencia_fisica: Number(r.existencia_fisica),
      })),
    });
    toast(res.mensaje, 'success');
    modalOpen.value = false;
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
        <h1>Conteos físicos</h1>
        <p>Verificación de existencias físicas contra sistema</p>
      </div>
      <div class="header-actions">
        <button class="btn btn-primary" @click="openNew">
          <IonIcon name="clipboard" :size="15" />
          <span>Nuevo conteo</span>
        </button>
      </div>
    </div>

    <div class="card">
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Folio</th>
              <th>Sucursal</th>
              <th>Responsable</th>
              <th>Resultados (Sistema vs Físico)</th>
              <th>Estado</th>
              <th>Fecha</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="c in list" :key="c._id">
              <td class="mono"><strong>{{ c.folio }}</strong></td>
              <td>{{ c.sucursal_nombre }}</td>
              <td>{{ c.usuario_nombre }}</td>
              <td>
                <div v-for="p in c.productos" :key="p.producto_id" style="font-size: 12.5px; margin: 2px 0;">
                  {{ p.nombre }}: Sis <strong class="num">{{ p.existencia_sistema }}</strong> / Fís <strong class="num">{{ p.existencia_fisica }}</strong>
                  <span class="badge" :class="p.diferencia === 0 ? 'badge-success' : p.diferencia < 0 ? 'badge-danger' : 'badge-info'" style="margin-left: 4px;">
                    {{ p.diferencia > 0 ? '+' : '' }}{{ p.diferencia }}
                  </span>
                </div>
                <div v-if="c.observaciones" style="font-size: 11.5px; color: var(--text-2); margin-top: 4px;">{{ c.observaciones }}</div>
              </td>
              <td><span class="badge" :class="statusMeta(c.estado).cls">{{ statusMeta(c.estado).label }}</span></td>
              <td style="font-size: 12px;">{{ fmtDate(c.fecha_inicio) }}</td>
            </tr>
            <tr v-if="!list.length">
              <td colspan="6" class="empty-state">No hay conteos registrados</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <BaseModal :open="modalOpen" title="Ejecutar Conteo Físico" wide @close="modalOpen = false">
      <form @submit.prevent="submitCount">
        <div class="form-row">
          <div class="form-group">
            <label class="field-label">Sucursal auditada</label>
            <select v-model="countBranch" class="input" @change="loadBranchRows(countBranch)">
              <option v-for="b in state.branches" :key="b._id" :value="b._id">{{ b.nombre }}</option>
            </select>
          </div>
          <div class="form-group">
            <label class="field-label">Observaciones</label>
            <input v-model="observaciones" class="input" placeholder="Ej. Conteo cíclico semanal" />
          </div>
        </div>

        <div class="table-wrap" style="margin-bottom: 14px;">
          <table>
            <thead><tr><th>Producto</th><th>En Sistema</th><th>Conteo Físico Real</th><th>Dif.</th></tr></thead>
            <tbody>
              <tr v-for="r in countRows" :key="r.producto_id">
                <td><strong>{{ r.producto_nombre }}</strong> <span class="mono" style="font-size: 11px; color: var(--text-2);">{{ r.codigo }}</span></td>
                <td class="num">{{ fmtNum(r.existencia_sistema) }}</td>
                <td><input v-model.number="r.existencia_fisica" type="number" min="0" class="input" style="max-width: 110px; padding: 6px 10px;" /></td>
                <td>
                  <span class="badge" :class="r.existencia_fisica - r.existencia_sistema === 0 ? 'badge-success' : r.existencia_fisica < r.existencia_sistema ? 'badge-danger' : 'badge-info'">
                    {{ r.existencia_fisica - r.existencia_sistema > 0 ? '+' : '' }}{{ r.existencia_fisica - r.existencia_sistema }}
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <label style="display: flex; align-items: center; gap: 8px; font-size: 13px; margin-bottom: 14px; cursor: pointer;">
          <input v-model="aplicarAjuste" type="checkbox" />
          Ajustar automáticamente las existencias del inventario si hay diferencias
        </label>

        <div style="display: flex; justify-content: flex-end; gap: 10px;">
          <button type="button" class="btn btn-secondary" @click="modalOpen = false">Cancelar</button>
          <button type="submit" class="btn btn-primary">Guardar conteo</button>
        </div>
      </form>
    </BaseModal>
  </div>
</template>
