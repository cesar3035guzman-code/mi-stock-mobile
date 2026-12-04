<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue';
import OriginBar from '../components/OriginBar.vue';
import { api, fmtDate, originMeta } from '../services/api';
import { useStore } from '../composables/useStore';

const { state, toast, triggerRefresh, refreshBadges } = useStore();

const sysInfo = ref(null);
const deviceMovs = ref([]);
const productos = ref([]);
const simBusy = ref(false);

const sim = reactive({
  origen: 'app-movil',
  tipo: 'salida',
  sucursal_id: '',
  producto_id: '',
  cantidad: 2,
});

const endpoints = [
  { method: 'POST', cls: 'badge-info', path: '/api/v1/auth/login', consumers: 'Web · Móvil (Login)' },
  { method: 'GET', cls: 'badge-success', path: '/api/v1/sucursales', consumers: 'Web · Móvil (Elegir sucursal)' },
  { method: 'GET', cls: 'badge-success', path: '/api/v1/productos?sucursal_id=', consumers: 'Web · Móvil · Reloj' },
  { method: 'GET', cls: 'badge-success', path: '/api/v1/productos/buscar?q=&codigo_barras=', consumers: 'Web · Móvil · Reloj (Escáner/Voz)' },
  { method: 'POST', cls: 'badge-info', path: '/api/v1/inventario/entradas', consumers: 'Web · Móvil · Reloj (Idempotency-Key)' },
  { method: 'POST', cls: 'badge-info', path: '/api/v1/inventario/salidas', consumers: 'Web · Móvil · Reloj (Idempotency-Key)' },
  { method: 'GET', cls: 'badge-success', path: '/api/v1/inventario/movimientos', consumers: 'Web · Móvil · Reloj (Historial)' },
  { method: 'GET', cls: 'badge-success', path: '/api/v1/inventario/kardex/{id}', consumers: 'Web · Móvil · Reloj (Kardex)' },
  { method: 'GET', cls: 'badge-success', path: '/api/v1/notificaciones/no-leidas', consumers: 'Web · Móvil · Reloj (Alertas)' },
  { method: 'PATCH', cls: 'badge-warning', path: '/api/v1/notificaciones/{id}/leer', consumers: 'Web · Móvil · Reloj' },
];

const lanUrl = computed(() => sysInfo.value?.api_bases_lan?.[0] || sysInfo.value?.api_base_local || '');

async function load() {
  const [info, mRes, pRes] = await Promise.all([
    api.get('/system/info'),
    api.get('/inventario/movimientos', { limite: 30 }),
    api.get('/productos', { limite: 100 }),
  ]);
  sysInfo.value = info;
  deviceMovs.value = (mRes.movimientos || []).filter((m) => m.origen === 'app-movil' || m.origen === 'smartwatch');
  productos.value = pRes.productos || [];
  if (!sim.sucursal_id && state.branches.length) sim.sucursal_id = state.branches[0]._id;
  if (!sim.producto_id && productos.value.length) sim.producto_id = productos.value[0]._id;
}

onMounted(load);
watch(() => state.refreshTick, load);

async function copyText(val) {
  try {
    await navigator.clipboard.writeText(val);
    toast(`Copiado: ${val}`, 'mint');
  } catch {
    toast('Copia manualmente el texto', 'info');
  }
}

async function runSim() {
  simBusy.value = true;
  try {
    const ep = sim.tipo === 'entrada' ? '/inventario/entradas' : '/inventario/salidas';
    const res = await api.post(
      ep,
      {
        producto_id: sim.producto_id,
        sucursal_id: sim.sucursal_id,
        cantidad: Number(sim.cantidad),
        motivo: sim.origen === 'smartwatch' ? 'Movimiento rápido desde Galaxy Watch6' : 'Escaneo de código de barras en App Móvil',
        origen: sim.origen,
      },
      { headers: { 'Idempotency-Key': `sim-${Date.now()}-${Math.random().toString(36).slice(2, 7)}` } }
    );
    toast(`Guardado en MongoDB (${sim.origen}): ${res.mensaje}`, 'mint');
    await refreshBadges();
    triggerRefresh();
  } catch (err) {
    toast(err.message, 'error');
  } finally {
    simBusy.value = false;
  }
}
</script>

<template>
  <div v-if="sysInfo">
    <div class="page-header">
      <div>
        <h1>Conexión App Móvil Android &amp; Smartwatch Wear OS</h1>
        <p>
          La <strong>Web Principal (Vue 3 + MongoDB)</strong> administra todo el negocio y comparte la API <code>/api/v1</code> con
          <a :href="sysInfo.repo_movil" target="_blank" rel="noopener"><strong>gio123789/mi-stock-mobile ↗</strong></a>
          conservando el 100% de sus funciones en GitHub.
        </p>
      </div>
      <div class="header-actions">
        <span class="badge badge-success" style="padding: 7px 12px;">🍃 MongoDB · {{ sysInfo.mongodb?.db_name }}</span>
        <a class="btn btn-secondary" :href="sysInfo.repo_movil" target="_blank" rel="noopener">Abrir repositorio en GitHub ↗</a>
      </div>
    </div>

    <div class="grid grid-2" style="margin-bottom: 18px;">
      <div class="card">
        <div class="card-header">
          <div>
            <div class="card-title">🔗 URLs del Servidor para la App Android</div>
            <div class="card-subtitle">Pega esta dirección en el botón <strong>Servidor</strong> del login de <code>mi-stock-mobile</code></div>
          </div>
          <span class="badge badge-success">● API Activa</span>
        </div>

        <div class="form-group">
          <label class="field-label">📱 Teléfono físico en la misma red Wi-Fi (LAN)</label>
          <div class="code-box">
            <span>{{ lanUrl }}</span>
            <button class="btn btn-secondary btn-xs" @click="copyText(lanUrl)">Copiar</button>
          </div>
        </div>

        <div class="form-group">
          <label class="field-label">🖥️ Emulador Android Studio (AVD)</label>
          <div class="code-box">
            <span>{{ sysInfo.api_base_emulator }}</span>
            <button class="btn btn-secondary btn-xs" @click="copyText(sysInfo.api_base_emulator)">Copiar</button>
          </div>
        </div>

        <div class="form-group">
          <label class="field-label">🔑 Credenciales compatibles con auto-login debug de <code>mi-stock-mobile</code></label>
          <div class="code-box">
            <span>operario@mistock.com  /  MiPassword123</span>
            <button class="btn btn-secondary btn-xs" @click="copyText('operario@mistock.com')">Copiar correo</button>
          </div>
        </div>

        <div style="font-size: 12.5px; color: var(--text-2); line-height: 1.65; margin-top: 12px; padding: 12px; background: var(--bg-deep); border-radius: 10px; border: 1px solid var(--border);">
          <strong style="color: var(--text);">Sincronización completa Web ↔ MongoDB ↔ Móvil ↔ Reloj:</strong><br />
          1. La app móvil de GitHub mantiene intactas todas sus pantallas (login, sucursal, escaneo, entradas, salidas, alertas e historial).<br />
          2. <code>WearSync.java</code> reenvía el token, sucursal y esta URL al smartwatch Wear OS vía <code>/mistock/v1/session</code>.<br />
          3. Cada operación se guarda directamente en <strong>MongoDB (<code>mi_stock</code>)</strong> y se refleja al instante en esta web Vue 3.
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <div class="card-title">🧪 Simulador en Vivo (App Móvil / Smartwatch → MongoDB)</div>
            <div class="card-subtitle">Prueba las peticiones reales con <code>Idempotency-Key</code> de <code>api.js</code> y <code>ApiRoutes.kt</code></div>
          </div>
        </div>

        <form @submit.prevent="runSim">
          <div class="form-row">
            <div class="form-group">
              <label class="field-label">Dispositivo emulado</label>
              <select v-model="sim.origen" class="input">
                <option value="app-movil">📱 App Móvil Android (Escáner QR)</option>
                <option value="smartwatch">⌚ Smartwatch Wear OS (Galaxy Watch6)</option>
              </select>
            </div>
            <div class="form-group">
              <label class="field-label">Operación</label>
              <select v-model="sim.tipo" class="input">
                <option value="salida">－ Salida (POST /inventario/salidas)</option>
                <option value="entrada">＋ Entrada (POST /inventario/entradas)</option>
              </select>
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="field-label">Sucursal</label>
              <select v-model="sim.sucursal_id" class="input">
                <option v-for="b in state.branches" :key="b._id" :value="b._id">{{ b.nombre }} ({{ b.codigo }})</option>
              </select>
            </div>
            <div class="form-group">
              <label class="field-label">Cantidad</label>
              <input v-model.number="sim.cantidad" class="input" type="number" min="1" required />
            </div>
          </div>
          <div class="form-group">
            <label class="field-label">Producto (mismos códigos de barras del móvil)</label>
            <select v-model="sim.producto_id" class="input">
              <option v-for="p in productos" :key="p._id" :value="p._id">{{ p.nombre }} · {{ p.codigo_barras }}</option>
            </select>
          </div>
          <button type="submit" class="btn btn-mint" style="width: 100%;" :disabled="simBusy">
            ⚡ Ejecutar movimiento y guardar en MongoDB
          </button>
        </form>

        <div style="margin-top: 16px;">
          <OriginBar :por-origen="sysInfo.movimientos_por_origen" />
        </div>
      </div>
    </div>

    <div class="grid grid-2">
      <div class="card">
        <div class="card-header"><div class="card-title">📋 Movimientos Recientes desde Móvil y Reloj</div></div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Dispositivo</th><th>Producto</th><th>Sucursal</th><th>Tipo</th><th>Stock</th><th>Fecha</th></tr></thead>
            <tbody>
              <tr v-for="m in deviceMovs" :key="m._id">
                <td><span class="badge" :class="originMeta(m.origen).cls">{{ originMeta(m.origen).label }}</span></td>
                <td><strong>{{ m.producto_nombre }}</strong></td>
                <td>{{ m.sucursal_nombre }}</td>
                <td><span class="badge" :class="m.tipo === 'entrada' ? 'badge-success' : 'badge-danger'">{{ m.tipo }} ×{{ m.cantidad }}</span></td>
                <td class="num">{{ m.stock_anterior }} → <strong>{{ m.stock_actual }}</strong></td>
                <td style="font-size: 11.5px;">{{ fmtDate(m.fecha) }}</td>
              </tr>
              <tr v-if="!deviceMovs.length">
                <td colspan="6" class="empty-state">Usa el simulador o conecta la app Android para ver actividad aquí</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div class="card">
        <div class="card-header"><div class="card-title">📘 Contrato API REST Compartido (<code>/api/v1</code>)</div></div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Método</th><th>Endpoint</th><th>Consumido por</th></tr></thead>
            <tbody class="mono" style="font-size: 12px;">
              <tr v-for="e in endpoints" :key="e.method + e.path">
                <td><span class="badge" :class="e.cls">{{ e.method }}</span></td>
                <td>{{ e.path }}</td>
                <td style="font-family: inherit;">{{ e.consumers }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
</template>
