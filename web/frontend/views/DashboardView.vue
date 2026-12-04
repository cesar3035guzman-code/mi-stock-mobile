<script setup>
import { computed, onMounted, ref, watch } from 'vue';
import BranchChart from '../components/BranchChart.vue';
import CategoryDonut from '../components/CategoryDonut.vue';
import OriginBar from '../components/OriginBar.vue';
import { api, fmtMoney, fmtNum, fmtDate, originMeta, statusMeta } from '../services/api';
import { useStore } from '../composables/useStore';

const { state, navigate, toast, refreshBadges, triggerRefresh } = useStore();

const resumen = ref(null);
const movs = ref([]);
const trfs = ref([]);
const alerts = ref([]);

const branchLabel = computed(() => {
  if (!state.branchId) {
    return `Red global (${resumen.value?.sucursales_activas || state.branches.length} sucursales interconectadas)`;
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
        <h1>Panel de Control · Mi-Stock</h1>
        <p>{{ branchLabel }} · Sincronización en tiempo real con App Móvil Android y Smartwatch Wear OS</p>
      </div>
      <div class="header-actions">
        <button class="btn btn-success" @click="state.quickModal = { type: 'movement', payload: { tipo: 'entrada' } }">＋ Entrada rápida</button>
        <button class="btn btn-warning" @click="state.quickModal = { type: 'movement', payload: { tipo: 'salida' } }">－ Salida rápida</button>
        <button class="btn btn-mint" @click="state.quickModal = { type: 'transfer', payload: {} }">🔁 Nueva transferencia</button>
      </div>
    </div>

    <div class="grid grid-4" style="margin-bottom: 18px;">
      <div class="kpi-card" style="--kpi-accent: var(--mint);">
        <div class="kpi-top">
          <span class="kpi-label">Unidades en Stock</span>
          <span class="kpi-icon">📦</span>
        </div>
        <div class="kpi-value num">{{ fmtNum(resumen.unidades_totales) }}</div>
        <div class="kpi-sub">{{ resumen.productos_activos }} productos activos · Costo {{ fmtMoney(resumen.valor_inventario_costo) }}</div>
      </div>

      <div class="kpi-card" style="--kpi-accent: var(--primary-light);">
        <div class="kpi-top">
          <span class="kpi-label">Valor Comercial</span>
          <span class="kpi-icon">💰</span>
        </div>
        <div class="kpi-value num">{{ fmtMoney(resumen.valor_inventario_venta) }}</div>
        <div class="kpi-sub">Ventas acumuladas: {{ fmtMoney(resumen.total_ventas) }} ({{ resumen.ventas_count }})</div>
      </div>

      <div class="kpi-card" style="--kpi-accent: var(--danger);">
        <div class="kpi-top">
          <span class="kpi-label">Alertas Stock Bajo</span>
          <span class="kpi-icon">⚠️</span>
        </div>
        <div class="kpi-value num" :style="{ color: resumen.alertas_bajo_stock ? '#FF8A80' : '#69F0AE' }">
          {{ fmtNum(resumen.alertas_bajo_stock) }}
        </div>
        <div class="kpi-sub">{{ alerts.length }} notificación(es) sin leer en red</div>
      </div>

      <div class="kpi-card" style="--kpi-accent: var(--cyan);">
        <div class="kpi-top">
          <span class="kpi-label">Transferencias Activas</span>
          <span class="kpi-icon">🔁</span>
        </div>
        <div class="kpi-value num">{{ fmtNum(resumen.transferencias_en_transito + resumen.transferencias_pendientes) }}</div>
        <div class="kpi-sub">{{ resumen.transferencias_en_transito }} en tránsito · {{ resumen.transferencias_pendientes }} pendientes</div>
      </div>
    </div>

    <div class="grid grid-2-1" style="margin-bottom: 18px;">
      <div class="card">
        <div class="card-header">
          <div>
            <div class="card-title">🏢 Existencias y Valor por Sucursal</div>
            <div class="card-subtitle">Distribución en tiempo real del almacén interconectado</div>
          </div>
          <button class="btn btn-secondary btn-sm" @click="navigate('sucursales')">Ver matriz completa →</button>
        </div>
        <BranchChart :branches="resumen.por_sucursal" />
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <div class="card-title">📡 Actividad por Dispositivo</div>
            <div class="card-subtitle">Web Vue 3 + App Móvil Android + Wear OS</div>
          </div>
          <button class="btn btn-secondary btn-xs" @click="navigate('movil')">Conectar móvil</button>
        </div>
        <OriginBar :por-origen="resumen.por_origen" />
        <div style="margin-top: 18px; padding-top: 16px; border-top: 1px solid var(--border);">
          <div class="card-title" style="margin-bottom: 12px;">🏷️ Stock por Categoría</div>
          <CategoryDonut :categories="resumen.por_categoria" />
        </div>
      </div>
    </div>

    <div class="grid grid-2-1">
      <div class="card">
        <div class="card-header">
          <div>
            <div class="card-title">⚡ Últimos Movimientos en Vivo</div>
            <div class="card-subtitle">Entradas, salidas y transferencias desde cualquier dispositivo</div>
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
                <th>Origen</th>
                <th>Fecha</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="m in movs" :key="m._id">
                <td>
                  <strong>{{ m.producto_nombre }}</strong>
                  <div style="font-size: 11px; color: var(--text-2);">{{ m.motivo }}</div>
                </td>
                <td>{{ m.sucursal_nombre }}</td>
                <td>
                  <span class="badge" :class="m.tipo === 'entrada' ? 'badge-success' : m.tipo === 'salida' ? 'badge-danger' : 'badge-info'">
                    {{ m.tipo }}
                  </span>
                </td>
                <td class="num"><strong>{{ m.tipo === 'salida' ? '-' : '+' }}{{ fmtNum(m.cantidad) }}</strong></td>
                <td class="num">{{ fmtNum(m.stock_anterior) }} → <strong>{{ fmtNum(m.stock_actual) }}</strong></td>
                <td><span class="badge" :class="originMeta(m.origen).cls">{{ originMeta(m.origen).label }}</span></td>
                <td style="font-size: 12px; color: var(--text-2);">{{ fmtDate(m.fecha) }}</td>
              </tr>
              <tr v-if="!movs.length">
                <td colspan="7" class="empty-state">Aún no hay movimientos registrados</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <div class="card-title">🔁 Traslados y Alertas Prioritarias</div>
            <div class="card-subtitle">Acción inmediata entre sucursales</div>
          </div>
          <button class="btn btn-secondary btn-xs" @click="navigate('transferencias')">Ver todas</button>
        </div>

        <div v-for="t in trfs.slice(0, 3)" :key="t._id" class="alert-item" style="border-left-color: var(--cyan);">
          <div style="display: flex; justify-content: space-between; align-items: center; gap: 8px;">
            <strong class="mono">{{ t.folio }}</strong>
            <span class="badge" :class="statusMeta(t.estado).cls">{{ statusMeta(t.estado).label }}</span>
          </div>
          <div style="font-size: 12.5px; margin: 6px 0;">
            {{ t.sucursal_origen_nombre }} <strong style="color: var(--mint);">→</strong> {{ t.sucursal_destino_nombre }}
          </div>
          <div style="font-size: 11.5px; color: var(--text-2); margin-bottom: 8px;">
            {{ t.productos.map((p) => `${p.nombre} (×${p.cantidad})`).join(', ') }}
          </div>
          <div style="display: flex; gap: 6px;">
            <button v-if="t.estado === 'pendiente'" class="btn btn-primary btn-xs" @click="doTransfer(t._id, 'enviar')">Despachar</button>
            <button v-if="t.estado === 'enviada'" class="btn btn-mint btn-xs" @click="doTransfer(t._id, 'recibir')">Confirmar recepción</button>
          </div>
        </div>
        <div v-if="!trfs.length" style="font-size: 12.5px; color: var(--text-2); margin-bottom: 14px;">Sin transferencias pendientes.</div>

        <div style="margin-top: 14px;">
          <div style="font-size: 12px; font-weight: 700; color: var(--warning); margin-bottom: 8px; text-transform: uppercase;">⚠️ Stock Crítico</div>
          <div v-for="a in alerts.slice(0, 3)" :key="a._id" class="alert-item critical">
            <div style="display: flex; justify-content: space-between; gap: 8px;">
              <strong>{{ a.producto_nombre || a.titulo }}</strong>
              <span class="badge badge-danger">{{ a.existencia ?? 0 }} / mín {{ a.stock_minimo ?? 0 }}</span>
            </div>
            <div style="font-size: 12px; color: var(--text-2); margin-top: 4px;">{{ a.mensaje }}</div>
          </div>
          <div v-if="!alerts.length" class="badge badge-success">✓ Todo el inventario sobre el stock mínimo</div>
        </div>
      </div>
    </div>
  </div>
</template>
