<script setup>
import { computed, onMounted, ref, watch } from 'vue';
import IonIcon from '../components/IonIcon.vue';
import BranchChart from '../components/BranchChart.vue';
import CategoryDonut from '../components/CategoryDonut.vue';
import { api, fmtMoney, fmtNum, fmtDate, statusMeta } from '../services/api';
import { useStore } from '../composables/useStore';

const { state, navigate, toast, refreshBadges, triggerRefresh } = useStore();

const resumen = ref(null);
const movs = ref([]);
const trfs = ref([]);
const alerts = ref([]);

const branchLabel = computed(() => {
  if (!state.branchId) {
    return `${resumen.value?.sucursales_activas || state.branches.length} sucursales activas`;
  }
  return state.branches.find((b) => b._id === state.branchId)?.nombre || 'Sucursal';
});

async function load() {
  const q = { sucursal_id: state.branchId };
  const [rRes, mRes, tRes, aRes] = await Promise.all([
    api.get('/reportes/resumen', q),
    api.get('/inventario/movimientos', { ...q, limite: 8 }),
    api.get('/inventario/transferencias', q),
    api.get('/notificaciones/no-leidas', q),
  ]);
  resumen.value = rRes.resumen;
  movs.value = mRes.movimientos || [];
  trfs.value = (tRes.transferencias || []).filter((t) => t.estado === 'pendiente' || t.estado === 'enviada');
  alerts.value = aRes.notificaciones || [];
}

onMounted(load);
watch(() => [state.branchId, state.refreshTick], load);

async function doTransfer(id, accion) {
  try {
    const res = await api.patch(`/inventario/transferencias/${id}/${accion}`);
    toast(res.mensaje, 'success');
    await refreshBadges();
    triggerRefresh();
  } catch (err) {
    toast(err.message, 'error');
  }
}
</script>

<template>
  <div v-if="resumen">
    <div class="page-header">
      <div>
        <h1>Inicio</h1>
        <p>{{ branchLabel }}</p>
      </div>
    </div>

    <!-- Acciones rápidas -->
    <div class="grid grid-4" style="margin-bottom: 18px;">
      <button class="action-card" @click="state.quickModal = { type: 'movement', payload: { tipo: 'entrada' } }">
        <span class="action-icon" style="background: rgba(0, 200, 83, 0.14); color: var(--success);">
          <IonIcon name="entry" :size="22" />
        </span>
        <div>
          <span class="action-label">Entrada</span>
          <span class="action-sub">Registrar ingreso</span>
        </div>
      </button>

      <button class="action-card" @click="state.quickModal = { type: 'movement', payload: { tipo: 'salida' } }">
        <span class="action-icon" style="background: rgba(244, 67, 54, 0.14); color: var(--danger);">
          <IonIcon name="exit" :size="22" />
        </span>
        <div>
          <span class="action-label">Salida</span>
          <span class="action-sub">Descontar stock</span>
        </div>
      </button>

      <button class="action-card" @click="state.quickModal = { type: 'transfer', payload: {} }">
        <span class="action-icon" style="background: rgba(30, 136, 229, 0.15); color: var(--primary);">
          <IonIcon name="swap" :size="22" />
        </span>
        <div>
          <span class="action-label">Transferir</span>
          <span class="action-sub">Entre sucursales</span>
        </div>
      </button>

      <button class="action-card" @click="navigate('productos')">
        <span class="action-icon" style="background: rgba(41, 182, 246, 0.14); color: var(--info);">
          <IonIcon name="barcode" :size="22" />
        </span>
        <div>
          <span class="action-label">Catálogo</span>
          <span class="action-sub">Buscar productos</span>
        </div>
      </button>
    </div>

    <!-- Resumen -->
    <div class="grid grid-4" style="margin-bottom: 18px;">
      <div class="kpi-card">
        <div class="kpi-top">
          <span class="kpi-label">Unidades en stock</span>
          <span class="kpi-icon"><IonIcon name="layers" :size="18" /></span>
        </div>
        <div class="kpi-value num">{{ fmtNum(resumen.unidades_totales) }}</div>
        <div class="kpi-sub">{{ resumen.productos_activos }} productos · Costo {{ fmtMoney(resumen.valor_inventario_costo) }}</div>
      </div>

      <div class="kpi-card">
        <div class="kpi-top">
          <span class="kpi-label">Valor comercial</span>
          <span class="kpi-icon"><IonIcon name="chart" :size="18" /></span>
        </div>
        <div class="kpi-value num">{{ fmtMoney(resumen.valor_inventario_venta) }}</div>
        <div class="kpi-sub">Ventas: {{ fmtMoney(resumen.total_ventas) }} ({{ resumen.ventas_count }})</div>
      </div>

      <div class="kpi-card">
        <div class="kpi-top">
          <span class="kpi-label">Stock bajo</span>
          <span
            class="kpi-icon"
            :style="{
              background: resumen.alertas_bajo_stock ? 'rgba(244, 67, 54, 0.14)' : 'rgba(0, 200, 83, 0.14)',
              color: resumen.alertas_bajo_stock ? 'var(--danger)' : 'var(--success)',
            }"
          >
            <IonIcon name="warning" :size="18" />
          </span>
        </div>
        <div class="kpi-value num" :style="{ color: resumen.alertas_bajo_stock ? 'var(--danger)' : 'var(--success)' }">
          {{ fmtNum(resumen.alertas_bajo_stock) }}
        </div>
        <div class="kpi-sub">{{ alerts.length }} alertas sin leer</div>
      </div>

      <div class="kpi-card">
        <div class="kpi-top">
          <span class="kpi-label">Transferencias</span>
          <span class="kpi-icon"><IonIcon name="swap" :size="18" /></span>
        </div>
        <div class="kpi-value num">{{ fmtNum(resumen.transferencias_en_transito + resumen.transferencias_pendientes) }}</div>
        <div class="kpi-sub">{{ resumen.transferencias_en_transito }} en tránsito · {{ resumen.transferencias_pendientes }} pendientes</div>
      </div>
    </div>

    <div class="grid grid-2-1" style="margin-bottom: 18px;">
      <div class="card">
        <div class="card-header">
          <div>
            <div class="card-title">Existencias por sucursal</div>
            <div class="card-subtitle">Distribución actual de unidades y valor</div>
          </div>
          <button class="btn btn-secondary btn-sm" @click="navigate('sucursales')">Ver matriz</button>
        </div>
        <BranchChart :branches="resumen.por_sucursal" />
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <div class="card-title">Stock por categoría</div>
            <div class="card-subtitle">Distribución del inventario</div>
          </div>
          <button class="btn btn-secondary btn-sm" @click="navigate('productos')">Catálogo</button>
        </div>
        <CategoryDonut :categories="resumen.por_categoria" />
      </div>
    </div>

    <div class="grid grid-2-1">
      <div class="card">
        <div class="card-header">
          <div>
            <div class="card-title">Últimos movimientos</div>
            <div class="card-subtitle">Entradas, salidas y ajustes recientes</div>
          </div>
          <button class="btn btn-secondary btn-sm" @click="navigate('inventario')">Ver historial</button>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Producto</th>
                <th>Sucursal</th>
                <th>Tipo</th>
                <th>Cant.</th>
                <th>Stock</th>
                <th>Fecha</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="m in movs" :key="m._id">
                <td>
                  <strong>{{ m.producto_nombre }}</strong>
                  <div style="font-size: 11px; color: var(--text2);">{{ m.motivo }}</div>
                </td>
                <td>{{ m.sucursal_nombre }}</td>
                <td>
                  <span class="badge" :class="m.tipo === 'entrada' ? 'badge-success' : m.tipo === 'salida' ? 'badge-danger' : 'badge-info'">
                    {{ m.tipo }}
                  </span>
                </td>
                <td class="num"><strong>{{ m.tipo === 'salida' ? '-' : '+' }}{{ fmtNum(m.cantidad) }}</strong></td>
                <td class="num">{{ fmtNum(m.stock_anterior) }} → <strong>{{ fmtNum(m.stock_actual) }}</strong></td>
                <td style="font-size: 12px; color: var(--text2);">{{ fmtDate(m.fecha) }}</td>
              </tr>
              <tr v-if="!movs.length">
                <td colspan="6" class="empty-state">Sin movimientos registrados</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <div class="card-title">Pendientes</div>
            <div class="card-subtitle">Transferencias y stock bajo</div>
          </div>
          <button class="btn btn-secondary btn-xs" @click="navigate('transferencias')">Ver todas</button>
        </div>

        <div v-for="t in trfs.slice(0, 3)" :key="t._id" class="alert-item info-box">
          <div style="display: flex; justify-content: space-between; align-items: center; gap: 8px;">
            <strong class="mono">{{ t.folio }}</strong>
            <span class="badge" :class="statusMeta(t.estado).cls">{{ statusMeta(t.estado).label }}</span>
          </div>
          <div style="font-size: 12.5px; margin: 6px 0;">
            {{ t.sucursal_origen_nombre }} <strong style="color: var(--primary-light);">→</strong> {{ t.sucursal_destino_nombre }}
          </div>
          <div style="font-size: 11.5px; color: var(--text2); margin-bottom: 8px;">
            {{ t.productos.map((p) => `${p.nombre} (x${p.cantidad})`).join(', ') }}
          </div>
          <div style="display: flex; gap: 6px;">
            <button v-if="t.estado === 'pendiente'" class="btn btn-primary btn-xs" @click="doTransfer(t._id, 'enviar')">Despachar</button>
            <button v-if="t.estado === 'enviada'" class="btn btn-primary btn-xs" @click="doTransfer(t._id, 'recibir')">Confirmar recepción</button>
          </div>
        </div>
        <div v-if="!trfs.length" style="font-size: 12.5px; color: var(--muted); margin-bottom: 14px;">Sin transferencias pendientes.</div>

        <div style="margin-top: 14px;">
          <div style="font-size: 12px; font-weight: 700; color: var(--warning); margin-bottom: 8px; text-transform: uppercase;">Stock bajo</div>
          <div v-for="a in alerts.slice(0, 3)" :key="a._id" class="alert-item critical">
            <div style="display: flex; justify-content: space-between; gap: 8px;">
              <strong>{{ a.producto_nombre || a.titulo }}</strong>
              <span class="badge badge-danger">{{ a.existencia ?? 0 }} / mín {{ a.stock_minimo ?? 0 }}</span>
            </div>
            <div style="font-size: 12px; color: var(--text2); margin-top: 4px;">{{ a.mensaje }}</div>
          </div>
          <div v-if="!alerts.length" class="badge badge-success">Todo el inventario sobre el mínimo</div>
        </div>
      </div>
    </div>
  </div>
</template>
