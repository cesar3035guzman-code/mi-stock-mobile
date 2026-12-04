<script setup>
import { onMounted, reactive, ref, watch } from 'vue';
import { api, fmtMoney, getToken } from '../services/api';
import { useStore } from '../composables/useStore';
import IonIcon from '../components/IonIcon.vue';

const { state, toast, refreshBranches, refreshBadges, triggerRefresh } = useStore();

const emp = reactive({ nombre: '', rfc: '', razon_social: '', correo: '', telefono: '', direccion: '' });
const cfg = reactive({
  moneda: 'MXN',
  iva_porcentaje: 16,
  zona_horaria: 'America/Mexico_City',
  alertas_stock_bajo: true,
  permitir_stock_negativo: false,
});
const planes = ref([]);
const sub = ref(null);
const uso = ref({ usuarios: 0, sucursales: 0, productos: 0 });
const importing = ref(false);
const fileInput = ref(null);

async function load() {
  const [cRes, pRes, sRes] = await Promise.all([
    api.get('/configuracion'),
    api.get('/planes'),
    api.get('/suscripciones'),
  ]);
  Object.assign(emp, cRes.empresa || {});
  Object.assign(cfg, cRes.configuracion || {});
  planes.value = pRes.planes || [];
  sub.value = sRes.actual;
  uso.value = sRes.uso || uso.value;
}

onMounted(load);
watch(() => state.refreshTick, load);

async function saveEmp() {
  try {
    await api.patch('/configuracion/empresa', { ...emp });
    toast('Datos de la empresa guardados', 'success');
  } catch (err) {
    toast(err.message, 'error');
  }
}

async function saveCfg() {
  try {
    await api.patch('/configuracion', {
      moneda: cfg.moneda,
      iva_porcentaje: Number(cfg.iva_porcentaje),
      zona_horaria: cfg.zona_horaria,
      alertas_stock_bajo: cfg.alertas_stock_bajo,
      permitir_stock_negativo: cfg.permitir_stock_negativo,
    });
    toast('Preferencias guardadas', 'success');
    await refreshBadges();
  } catch (err) {
    toast(err.message, 'error');
  }
}

async function downloadBackup() {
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
    a.download = `mi-stock-respaldo-${stamp}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    toast('Respaldo descargado', 'success');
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
    toast(res.mensaje || 'Datos importados correctamente', 'success');
    await refreshBranches();
    await refreshBadges();
    triggerRefresh();
  } catch (err) {
    toast(`Error al importar respaldo: ${err.message}`, 'error');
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
</script>

<template>
  <div>
    <div class="page-header">
      <div>
        <h1>Configuración</h1>
        <p>Datos de la empresa, preferencias y suscripción</p>
      </div>
      <div class="header-actions">
        <button class="btn btn-secondary btn-sm" @click="downloadBackup">
          <IonIcon name="download" :size="14" />
          <span>Exportar respaldo</span>
        </button>
        <label class="btn btn-secondary btn-sm" style="cursor: pointer;">
          <IonIcon name="upload" :size="14" />
          <span>{{ importing ? 'Importando...' : 'Importar respaldo' }}</span>
          <input ref="fileInput" type="file" accept=".json,application/json" style="display: none;" @change="onImportFile" />
        </label>
      </div>
    </div>

    <div class="grid grid-2" style="margin-bottom: 18px;">
      <div class="card">
        <div class="card-header"><div class="card-title">Datos de la empresa</div></div>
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
          <button type="submit" class="btn btn-primary">Guardar cambios</button>
        </form>
      </div>

      <div class="card">
        <div class="card-header"><div class="card-title">Preferencias de operación</div></div>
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
            <input v-model="cfg.alertas_stock_bajo" type="checkbox" />
            Generar alertas automáticas de stock bajo
          </label>
          <label style="display: flex; align-items: center; gap: 8px; margin-bottom: 16px; cursor: pointer;">
            <input v-model="cfg.permitir_stock_negativo" type="checkbox" />
            Permitir salidas aunque la existencia sea insuficiente
          </label>
          <button type="submit" class="btn btn-primary">Guardar preferencias</button>
        </form>
      </div>
    </div>

    <div v-if="sub" class="card">
      <div class="card-header">
        <div>
          <div class="card-title">Plan actual: <span style="color: var(--primary-light);">{{ sub.plan?.nombre }}</span></div>
          <div class="card-subtitle">
            Uso: {{ uso.sucursales }}/{{ sub.plan?.limite_sucursales }} sucursales ·
            {{ uso.usuarios }}/{{ sub.plan?.limite_usuarios }} usuarios ·
            {{ uso.productos }}/{{ sub.plan?.limite_productos }} productos
          </div>
        </div>
        <span class="badge badge-success">Activo · {{ fmtMoney(sub.precio_contratado) }}/mes</span>
      </div>

      <div class="grid grid-3">
        <div
          v-for="p in planes"
          :key="p._id"
          class="card"
          :style="{ background: 'var(--surface)', borderColor: p._id === sub.plan_id ? 'var(--primary)' : 'var(--border)' }"
        >
          <div style="display: flex; justify-content: space-between; align-items: center;">
            <strong>{{ p.nombre }}</strong>
            <span v-if="p._id === sub.plan_id" class="badge badge-success">Actual</span>
          </div>
          <div class="num" style="font-size: 26px; font-weight: 800; margin: 10px 0 4px;">
            {{ fmtMoney(p.precio) }} <small style="font-size: 12px; color: var(--text2);">/{{ p.periodo }}</small>
          </div>
          <p style="font-size: 12px; color: var(--text2); margin-bottom: 12px;">{{ p.descripcion }}</p>
          <ul style="list-style: none; font-size: 12px; display: flex; flex-direction: column; gap: 5px; margin-bottom: 14px;">
            <li v-for="(fn, idx) in p.funcionalidades" :key="idx">• {{ fn }}</li>
          </ul>
          <button v-if="p._id !== sub.plan_id" class="btn btn-secondary btn-sm" style="width: 100%;" @click="changePlan(p._id)">
            Cambiar a este plan
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
