<script setup>
import { reactive, ref, watch } from 'vue';
import BaseModal from './BaseModal.vue';
import { api } from '../services/api';
import { useStore } from '../composables/useStore';

const { state, toast, triggerRefresh, refreshBadges } = useStore();
const productos = ref([]);
const busy = ref(false);

const movForm = reactive({
  tipo: 'entrada',
  sucursal_id: '',
  producto_id: '',
  cantidad: 5,
  ubicacion: '',
  motivo: '',
  observaciones: '',
});

const trfForm = reactive({
  sucursal_origen_id: '',
  sucursal_destino_id: '',
  producto_id: '',
  cantidad: 10,
  observaciones: '',
});

watch(
  () => state.quickModal,
  async (qm) => {
    if (!qm) return;
    const res = await api.get('/productos', { limite: 200 });
    productos.value = res.productos || [];

    if (qm.type === 'movement') {
      const p = qm.payload || {};
      movForm.tipo = p.tipo || 'entrada';
      movForm.sucursal_id = p.sucursal_id || state.branchId || state.branches[0]?._id || '';
      movForm.producto_id = p.producto_id || productos.value[0]?._id || '';
      movForm.cantidad = movForm.tipo === 'ajuste' ? 10 : 5;
      movForm.ubicacion = '';
      movForm.motivo =
        movForm.tipo === 'entrada'
          ? 'Recepción de mercancía en almacén'
          : movForm.tipo === 'salida'
            ? 'Despacho operativo de sucursal'
            : 'Ajuste por verificación de inventario';
      movForm.observaciones = '';
    } else if (qm.type === 'transfer') {
      const p = qm.payload || {};
      trfForm.sucursal_origen_id = p.origen_id || state.branches[state.branches.length - 1]?._id || state.branches[0]?._id || '';
      trfForm.sucursal_destino_id = p.destino_id || state.branches[0]?._id || '';
      trfForm.producto_id = p.producto_id || productos.value[0]?._id || '';
      trfForm.cantidad = p.cantidad || 10;
      trfForm.observaciones = p.observaciones || '';
    }
  }
);

function close() {
  state.quickModal = null;
}

async function submitMovement() {
  busy.value = true;
  try {
    const ep =
      movForm.tipo === 'entrada'
        ? '/inventario/entradas'
        : movForm.tipo === 'salida'
          ? '/inventario/salidas'
          : '/inventario/ajustes';
    const res = await api.post(ep, {
      producto_id: movForm.producto_id,
      sucursal_id: movForm.sucursal_id,
      cantidad: Number(movForm.cantidad),
      motivo: movForm.motivo,
      observaciones: movForm.observaciones || null,
      ubicacion: movForm.ubicacion || undefined,
      origen: 'web',
    });
    toast(res.mensaje, 'success');
    close();
    await refreshBadges();
    triggerRefresh();
  } catch (err) {
    toast(err.message, 'error');
  } finally {
    busy.value = false;
  }
}

async function submitTransfer() {
  busy.value = true;
  try {
    const res = await api.post('/inventario/transferencias', {
      sucursal_origen_id: trfForm.sucursal_origen_id,
      sucursal_destino_id: trfForm.sucursal_destino_id,
      productos: [{ producto_id: trfForm.producto_id, cantidad: Number(trfForm.cantidad) }],
      observaciones: trfForm.observaciones,
    });
    toast(res.mensaje, 'success');
    close();
    await refreshBadges();
    triggerRefresh();
  } catch (err) {
    toast(err.message, 'error');
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <!-- Modal Movimiento -->
  <BaseModal
    :open="state.quickModal?.type === 'movement'"
    :title="movForm.tipo === 'entrada' ? 'Registrar Entrada de Inventario' : movForm.tipo === 'salida' ? 'Registrar Salida de Inventario' : 'Registrar Ajuste de Existencia'"
    @close="close"
  >
    <form @submit.prevent="submitMovement">
      <div class="form-group">
        <label class="field-label">Sucursal *</label>
        <select v-model="movForm.sucursal_id" class="input" required>
          <option v-for="b in state.branches" :key="b._id" :value="b._id">{{ b.nombre }} ({{ b.codigo }})</option>
        </select>
      </div>
      <div class="form-group">
        <label class="field-label">Producto *</label>
        <select v-model="movForm.producto_id" class="input" required>
          <option v-for="p in productos" :key="p._id" :value="p._id">{{ p.nombre }} · {{ p.codigo }} ({{ p.codigo_barras }})</option>
        </select>
      </div>
      <div class="form-row">
        <div class="form-group">
          <label class="field-label">{{ movForm.tipo === 'ajuste' ? 'Nueva existencia exacta *' : 'Cantidad *' }}</label>
          <input v-model.number="movForm.cantidad" class="input" type="number" :min="movForm.tipo === 'ajuste' ? 0 : 1" required />
        </div>
        <div class="form-group">
          <label class="field-label">Ubicación (opcional)</label>
          <input v-model="movForm.ubicacion" class="input" placeholder="Ej. Pasillo A1 · Estante 02" />
        </div>
      </div>
      <div class="form-group">
        <label class="field-label">Motivo *</label>
        <input v-model="movForm.motivo" class="input" required />
      </div>
      <div class="form-group">
        <label class="field-label">Observaciones</label>
        <textarea v-model="movForm.observaciones" class="input" rows="2" placeholder="Detalles adicionales..." />
      </div>
      <div style="display: flex; justify-content: flex-end; gap: 10px; margin-top: 14px;">
        <button type="button" class="btn btn-secondary" @click="close">Cancelar</button>
        <button
          type="submit"
          class="btn"
          :class="movForm.tipo === 'entrada' ? 'btn-mint' : movForm.tipo === 'salida' ? 'btn-warning' : 'btn-primary'"
          :disabled="busy"
        >
          Confirmar {{ movForm.tipo }}
        </button>
      </div>
    </form>
  </BaseModal>

  <!-- Modal Transferencia -->
  <BaseModal :open="state.quickModal?.type === 'transfer'" title="Nueva Transferencia entre Sucursales" @close="close">
    <form @submit.prevent="submitTransfer">
      <div class="form-row">
        <div class="form-group">
          <label class="field-label">Sucursal Origen (envía) *</label>
          <select v-model="trfForm.sucursal_origen_id" class="input" required>
            <option v-for="b in state.branches" :key="b._id" :value="b._id">{{ b.nombre }} ({{ b.codigo }})</option>
          </select>
        </div>
        <div class="form-group">
          <label class="field-label">Sucursal Destino (recibe) *</label>
          <select v-model="trfForm.sucursal_destino_id" class="input" required>
            <option v-for="b in state.branches" :key="b._id" :value="b._id">{{ b.nombre }} ({{ b.codigo }})</option>
          </select>
        </div>
      </div>
      <div class="form-row">
        <div class="form-group">
          <label class="field-label">Producto *</label>
          <select v-model="trfForm.producto_id" class="input" required>
            <option v-for="p in productos" :key="p._id" :value="p._id">{{ p.nombre }} ({{ p.codigo }})</option>
          </select>
        </div>
        <div class="form-group">
          <label class="field-label">Cantidad a trasladar *</label>
          <input v-model.number="trfForm.cantidad" class="input" type="number" min="1" required />
        </div>
      </div>
      <div class="form-group">
        <label class="field-label">Observaciones</label>
        <input v-model="trfForm.observaciones" class="input" placeholder="Ej. Reposición por alerta de stock bajo" />
      </div>
      <div style="display: flex; justify-content: flex-end; gap: 10px; margin-top: 14px;">
        <button type="button" class="btn btn-secondary" @click="close">Cancelar</button>
        <button type="submit" class="btn btn-mint" :disabled="busy">Crear transferencia</button>
      </div>
    </form>
  </BaseModal>
</template>
