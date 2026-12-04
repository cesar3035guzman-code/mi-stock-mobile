<script setup>
import { onMounted, reactive, ref, watch } from 'vue';
import { api, fmtMoney, fmtNum, getToken } from '../services/api';
import { useStore } from '../composables/useStore';

const { state, toast, refreshBranches, refreshBadges, triggerRefresh } = useStore();

const emp = reactive({ nombre: '', rfc: '', razon_social: '', correo: '', telefono: '', direccion: '' });
const cfg = reactive({
  moneda: 'MXN',
  iva_porcentaje: 16,
  zona_horaria: 'America/Mexico_City',
  alertas_stock_bajo: true,
  permitir_stock_negativo: false,
  solo_lectura_movil: true,
});
const planes = ref([]);
const sub = ref(null);
const uso = ref({ usuarios: 0, sucursales: 0, productos: 0 });
const mongo = ref(null);
const importing = ref(false);
const fileInput = ref(null);

async function load() {
  const [cRes, pRes, sRes, mRes] = await Promise.all([
    api.get('/configuracion'),
    api.get('/planes'),
    api.get('/suscripciones'),
    api.get('/system/mongodb'),
  ]);
  Object.assign(emp, cRes.empresa || {});
  Object.assign(cfg, cRes.configuracion || {});
  planes.value = pRes.planes || [];
  sub.value = sRes.actual;
  uso.value = sRes.uso || uso.value;
  mongo.value = mRes.mongodb;
}

onMounted(load);
watch(() => state.refreshTick, load);

async function saveEmp() {
  try {
    await api.patch('/configuracion/empresa', { ...emp });
    toast('Datos de la empresa guardados en MongoDB', 'success');
  } catch (err) {
    toast(err.message, 'error');
  }
}

async function saveCfg() {
  try {
    const res = await api.patch('/configuracion', { ...cfg, iva_porcentaje: Number(cfg.iva_porcentaje) });
    toast(res.mensaje || 'Configuración guardada', 'success');
    await refreshBadges();
  } catch (err) {
    toast(err.message, 'error');
  }
}

async function downloadMongoBackup() {
  try {
    const res = await fetch('/api/v1/system/backup', {
      headers: { Authorization: `Bearer ${getToken()}` },
    });
    if (!res.ok) throw new Error('No se pudo generar el respaldo');
    const blob = await res.blob();
    const stamp = new Date().toISOString().slice(0, 10);
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mi-stock-mongodb-${stamp}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    toast('Respaldo JSON de MongoDB descargado correctamente', 'mint');
  } catch (err) {
    toast(err.message, 'error');
  }
}

async function onImportFile(e) {
  const file = e.target.files?.[0];
  if (!file) return;
  importing.value = true;
  try {
    const text = await file.text();
    const json = JSON.parse(text);
    const res = await api.post('/system/import-json', json);
    toast(`${res.mensaje} (${JSON.stringify(res.importados)})`, 'mint', 5500);
    await refreshBranches();
    await refreshBadges();
    triggerRefresh();
  } catch (err) {
    toast(`Error al importar JSON: ${err.message}`, 'error');
  } finally {
    importing.value = false;
    if (fileInput.value) fileInput.value.value = '';
  }
}

async function changePlan(planId) {
  try {
    const res = await api.patch('/suscripciones/cambiar-plan', { plan_id: planId });
    toast(res.mensaje, 'success');
    triggerRefresh();
  } catch (err) {
    toast(err.message, 'error');
  }
}

async function resetDemo() {
  if (!confirm('¿Restaurar todos los datos iniciales de demostración en MongoDB?')) return;
  try {
    const res = await api.post('/system/reset', {});
    toast(res.mensaje, 'mint');
    await refreshBranches();
    await refreshBadges();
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
        <h1>Configuración, MongoDB y Suscripción SaaS</h1>
        <p>Estado de la base de datos MongoDB, respaldos JSON, políticas de solo consulta móvil y plan SaaS</p>
      </div>
      <div class="header-actions">
        <button class="btn btn-danger" @click="resetDemo">↺ Restaurar datos demo</button>
      </div>
    </div>

    <!-- PANEL MONGODB Y RESPALDOS -->
    <div v-if="mongo" class="card" style="margin-bottom: 18px; border-color: rgba(20, 211, 162, 0.35);">
      <div class="card-header">
        <div>
          <div class="card-title">🍃 Base de Datos NoSQL · MongoDB</div>
          <div class="card-subtitle">
            Motor: <strong>{{ mongo.engine }}</strong> · URI: <code class="mono">{{ mongo.uri }}</code> · Base: <code class="mono">{{ mongo.db_name }}</code>
          </div>
        </div>
        <div style="display: flex; gap: 8px; flex-wrap: wrap; align-items: center;">
          <span class="badge" :class="mongo.connected ? 'badge-success' : 'badge-warning'">
            {{ mongo.connected ? `● Conectado (${fmtNum(mongo.total_documentos)} docs)` : '● Respaldo local JSON' }}
          </span>
          <button class="btn btn-mint btn-sm" @click="downloadMongoBackup">⬇ Descargar Respaldo JSON</button>
          <label class="btn btn-secondary btn-sm" style="cursor: pointer;">
            {{ importing ? 'Importando...' : '⬆ Importar JSON a MongoDB' }}
            <input ref="fileInput" type="file" accept=".json,application/json" style="display: none;" @change="onImportFile" />
          </label>
        </div>
      </div>

      <div class="grid grid-4" style="margin-bottom: 14px;">
        <div class="card" style="background: var(--bg-deep); padding: 12px;">
          <small style="color: var(--text-2);">Productos / Categorías</small>
          <div class="num" style="font-size: 18px; font-weight: 800;">{{ mongo.colecciones.productos }} / {{ mongo.colecciones.categorias }}</div>
        </div>
        <div class="card" style="background: var(--bg-deep); padding: 12px;">
          <small style="color: var(--text-2);">Sucursales / Inventario</small>
          <div class="num" style="font-size: 18px; font-weight: 800;">{{ mongo.colecciones.sucursales }} / {{ mongo.colecciones.inventario }}</div>
        </div>
        <div class="card" style="background: var(--bg-deep); padding: 12px;">
          <small style="color: var(--text-2);">Movimientos / Transferencias</small>
          <div class="num" style="font-size: 18px; font-weight: 800;">{{ mongo.colecciones.movimientos }} / {{ mongo.colecciones.transferencias }}</div>
        </div>
        <div class="card" style="background: var(--bg-deep); padding: 12px;">
          <small style="color: var(--text-2);">Ventas / Compras / Auditoría</small>
          <div class="num" style="font-size: 18px; font-weight: 800;">{{ mongo.colecciones.ventas }} / {{ mongo.colecciones.compras }} / {{ mongo.colecciones.auditoria }}</div>
        </div>
      </div>

      <div v-if="mongo.indices?.length" class="table-wrap">
        <table>
          <thead><tr><th>Colección MongoDB</th><th>Índice</th><th>Campos</th><th>Propiedades</th></tr></thead>
          <tbody class="mono" style="font-size: 12px;">
            <tr v-for="idx in mongo.indices" :key="idx.coleccion + idx.nombre">
              <td><strong>{{ idx.coleccion }}</strong></td>
              <td>{{ idx.nombre }}</td>
              <td>{{ idx.campos }}</td>
              <td>
                <span v-if="idx.unico" class="badge badge-mint" style="margin-right: 4px;">UNIQUE</span>
                <span v-if="idx.sparse" class="badge badge-info">SPARSE</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <div style="font-size: 12px; color: var(--text-2); margin-top: 10px;">
        💡 Puedes importar directamente el archivo oficial <code>mi-stock-mongodb-2026-08-17-21-27-11.json</code> o cualquier respaldo descargado desde este panel. Para usar MongoDB Atlas (<code>mi-stock-cluster.1ohzydi.mongodb.net</code>), configura <code>MONGODB_URI</code> en el archivo <code>.env</code>.
      </div>
    </div>

    <div class="grid grid-2" style="margin-bottom: 18px;">
      <div class="card">
        <div class="card-header"><div class="card-title">🏢 Datos de la Empresa (Tenant SaaS)</div></div>
        <form @submit.prevent="saveEmp">
          <div class="form-row">
            <div class="form-group"><label class="field-label">Nombre comercial</label><input v-model="emp.nombre" class="input" /></div>
            <div class="form-group"><label class="field-label">RFC</label><input v-model="emp.rfc" class="input mono" /></div>
          </div>
          <div class="form-group"><label class="field-label">Razón social</label><input v-model="emp.razon_social" class="input" /></div>
          <div class="form-row">
            <div class="form-group"><label class="field-label">Correo</label><input v-model="emp.correo" class="input" /></div>
            <div class="form-group"><label class="field-label">Teléfono</label><input v-model="emp.telefono" class="input" /></div>
          </div>
          <div class="form-group"><label class="field-label">Dirección fiscal</label><input v-model="emp.direccion" class="input" /></div>
          <button type="submit" class="btn btn-primary">Guardar datos de empresa</button>
        </form>
      </div>

      <div class="card">
        <div class="card-header"><div class="card-title">⚙️ Preferencias de Operación y Control de Dispositivos</div></div>
        <form @submit.prevent="saveCfg">
          <div class="form-row">
            <div class="form-group">
              <label class="field-label">Moneda</label>
              <select v-model="cfg.moneda" class="input"><option>MXN</option><option>USD</option><option>EUR</option></select>
            </div>
            <div class="form-group">
              <label class="field-label">IVA (%)</label>
              <input v-model.number="cfg.iva_porcentaje" class="input" type="number" />
            </div>
          </div>
          <div class="form-group"><label class="field-label">Zona horaria</label><input v-model="cfg.zona_horaria" class="input" /></div>
          <label style="display: flex; align-items: center; gap: 8px; margin-bottom: 10px; cursor: pointer;">
            <input v-model="cfg.solo_lectura_movil" type="checkbox" />
            Restringir App Móvil y Smartwatch a solo consulta (desactivado por defecto para conservar todas las funciones de GitHub)
          </label>
          <label style="display: flex; align-items: center; gap: 8px; margin-bottom: 10px; cursor: pointer;">
            <input v-model="cfg.alertas_stock_bajo" type="checkbox" />
            Generar alertas automáticas de stock bajo (Web, Móvil y Smartwatch)
          </label>
          <label style="display: flex; align-items: center; gap: 8px; margin-bottom: 16px; cursor: pointer;">
            <input v-model="cfg.permitir_stock_negativo" type="checkbox" />
            Permitir salidas aunque la existencia sea insuficiente
          </label>
          <button type="submit" class="btn btn-mint">Guardar configuración</button>
        </form>
      </div>
    </div>

    <div v-if="sub" class="card">
      <div class="card-header">
        <div>
          <div class="card-title">☁️ Plan SaaS Activo: <span style="color: var(--mint);">{{ sub.plan?.nombre }}</span></div>
          <div class="card-subtitle">
            Uso actual: {{ uso.sucursales }}/{{ sub.plan?.limite_sucursales }} sucursales ·
            {{ uso.usuarios }}/{{ sub.plan?.limite_usuarios }} usuarios ·
            {{ uso.productos }}/{{ sub.plan?.limite_productos }} productos
          </div>
        </div>
        <span class="badge badge-success">Suscripción Activa · {{ fmtMoney(sub.precio_contratado) }}/mes</span>
      </div>

      <div class="grid grid-3">
        <div
          v-for="p in planes"
          :key="p._id"
          class="card"
          :style="{ background: 'var(--bg-deep)', borderColor: p._id === sub.plan_id ? 'var(--mint)' : 'var(--border)' }"
        >
          <div style="display: flex; justify-content: space-between; align-items: center;">
            <strong>{{ p.nombre }}</strong>
            <span v-if="p._id === sub.plan_id" class="badge badge-success">Actual</span>
          </div>
          <div class="num" style="font-size: 26px; font-weight: 800; margin: 10px 0 4px;">
            {{ fmtMoney(p.precio) }} <small style="font-size: 12px; color: var(--text-2);">/{{ p.periodo }}</small>
          </div>
          <p style="font-size: 12px; color: var(--text-2); margin-bottom: 12px;">{{ p.descripcion }}</p>
          <ul style="list-style: none; font-size: 12px; display: flex; flex-direction: column; gap: 5px; margin-bottom: 14px;">
            <li v-for="(fn, idx) in p.funcionalidades" :key="idx">✓ {{ fn }}</li>
          </ul>
          <button v-if="p._id !== sub.plan_id" class="btn btn-secondary btn-sm" style="width: 100%;" @click="changePlan(p._id)">
            Cambiar a este plan
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
