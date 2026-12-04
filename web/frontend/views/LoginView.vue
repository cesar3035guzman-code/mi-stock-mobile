<script setup>
import { onMounted, ref } from 'vue';
import BaseModal from '../components/BaseModal.vue';
import { api, saveSession } from '../services/api';
import { useStore } from '../composables/useStore';

const { enterApp, toast } = useStore();

const email = ref('');
const password = ref('');
const error = ref('');
const busy = ref(false);
const lanUrl = ref('');
const mongoInfo = ref(null);
const apiOk = ref(true);

const recoverOpen = ref(false);
const recoverEmail = ref('');
const recoverMsg = ref('');
const recoverErr = ref('');

const demos = [
  { label: 'Admin Web', email: 'admin@mistock.com', pass: 'Admin123' },
  { label: 'Operario Móvil', email: 'operario@mistock.com', pass: 'MiPassword123' },
  { label: 'Encargado Norte', email: 'encargado@mistock.com', pass: 'MiPassword123' },
];

onMounted(async () => {
  try {
    const info = await api.get('/system/info', null, { auth: false });
    lanUrl.value = info.api_bases_lan?.[0] || info.api_base_local;
    mongoInfo.value = info.mongodb || null;
    apiOk.value = true;
  } catch {
    apiOk.value = false;
  }
});

async function submitLogin() {
  error.value = '';
  busy.value = true;
  try {
    const res = await api.post('/auth/login', { correo: email.value.trim(), password: password.value }, { auth: false });
    saveSession(res.token, res.usuario);
    toast(`Bienvenido, ${res.usuario.nombre}`, 'success');
    await enterApp(res.usuario);
  } catch (err) {
    error.value = err.message;
  } finally {
    busy.value = false;
  }
}

function quickLogin(d) {
  email.value = d.email;
  password.value = d.pass;
  submitLogin();
}

async function submitRecover() {
  recoverMsg.value = '';
  recoverErr.value = '';
  try {
    const res = await api.post('/auth/recuperar-password', { correo: recoverEmail.value }, { auth: false });
    recoverMsg.value = `${res.mensaje} (Código demo: ${res.codigo_demo})`;
  } catch (err) {
    recoverErr.value = err.message;
  }
}
</script>

<template>
  <section class="login-page">
    <div class="login-hero">
      <div>
        <div class="brand-wordmark" style="font-size: 24px;">
          <span class="brand-icon">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
              <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
              <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
              <line x1="12" y1="22.08" x2="12" y2="12" />
            </svg>
          </span>
          <span><span class="brand-text-mi">MI-</span><span class="brand-text-stock">STOCK</span></span>
          <span class="badge badge-mint" style="font-size: 11px;">Vue 3</span>
        </div>

        <div style="margin-top: 40px;">
          <span class="hero-badge">● Plataforma Web Principal · Vue 3 + MongoDB</span>
          <h1 class="hero-title">Centro de control multi-sucursal conectado a MongoDB.</h1>
          <p class="hero-sub">
            La <strong>plataforma Web (Vue 3)</strong> centraliza toda la administración del almacén en <strong>MongoDB</strong> (sucursales, inventario, transferencias, compras, ventas, reportes y respaldos), conectada en tiempo real con la <strong>app móvil Android y smartwatch Wear OS</strong> de <strong>mi-stock-mobile</strong>.
          </p>
        </div>

        <div class="hero-pillars">
          <div class="pillar-card">
            <span style="color: var(--mint); font-weight: 800; font-size: 18px;">01</span>
            <h4>Red Multi-Sucursal</h4>
            <p>Matriz global de existencias y transferencias trazables (pendiente → enviada → recibida).</p>
          </div>
          <div class="pillar-card">
            <span style="color: var(--cyan); font-weight: 800; font-size: 18px;">02</span>
            <h4>API REST /api/v1</h4>
            <p>Backend compartido con la app móvil Android y Wear OS del repositorio oficial.</p>
          </div>
          <div class="pillar-card">
            <span style="color: var(--primary-light); font-weight: 800; font-size: 18px;">03</span>
            <h4>Alertas en Vivo</h4>
            <p>Detección automática de stock mínimo, notificaciones SSE y auditoría completa.</p>
          </div>
        </div>
      </div>

      <div class="hero-footer">
        <span>Proyecto Integrador · Grupo Lazarus · IDGS 9no · UTZMG</span>
        <a href="https://github.com/gio123789/mi-stock-mobile" target="_blank" rel="noopener">
          github.com/gio123789/mi-stock-mobile ↗
        </a>
      </div>
    </div>

    <div class="login-panel-wrap">
      <div class="login-card">
        <div class="brand-wordmark" style="font-size: 20px; margin-bottom: 18px;">
          <span class="brand-icon">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
              <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
            </svg>
          </span>
          <span><span class="brand-text-mi">MI-</span><span class="brand-text-stock">STOCK</span></span>
        </div>

        <h2>Iniciar sesión</h2>
        <p class="subtitle">Accede al panel administrativo Vue 3 conectado a la API REST de Mi-Stock.</p>

        <form @submit.prevent="submitLogin">
          <div class="form-group">
            <label class="field-label" for="loginEmail">Correo electrónico</label>
            <input id="loginEmail" v-model="email" class="input" type="email" placeholder="admin@mistock.com" required autocomplete="email" />
          </div>
          <div class="form-group">
            <label class="field-label" for="loginPassword">Contraseña</label>
            <input id="loginPassword" v-model="password" class="input" type="password" placeholder="••••••••" required autocomplete="current-password" />
          </div>
          <div v-if="error" class="badge badge-danger" style="width: 100%; justify-content: center; padding: 8px; margin-bottom: 12px;">
            {{ error }}
          </div>
          <button type="submit" class="btn btn-primary" style="width: 100%; padding: 11px;" :disabled="busy">
            {{ busy ? 'Conectando...' : 'Entrar a Mi-Stock' }}
          </button>
        </form>

        <div style="text-align: right; margin-top: 10px;">
          <button type="button" style="font-size: 12px; color: var(--cyan);" @click="recoverOpen = true">
            ¿Olvidaste tu contraseña?
          </button>
        </div>

        <div class="demo-accounts">
          <div class="demo-accounts-label">Acceso rápido (mismas credenciales que la app móvil)</div>
          <div class="demo-chips">
            <button v-for="d in demos" :key="d.email" type="button" class="demo-chip" @click="quickLogin(d)">
              <strong>{{ d.label }}</strong>
              <span>{{ d.email }}</span>
            </button>
          </div>
        </div>

        <div style="margin-top: 18px; font-size: 11.5px; color: var(--text-2); text-align: center;">
          <template v-if="apiOk && lanUrl">
            <span style="color: var(--mint);">● {{ mongoInfo?.connected ? `MongoDB (${mongoInfo.db_name})` : 'API REST activa' }}</span>
            · LAN móvil: <code class="mono">{{ lanUrl }}</code>
          </template>
          <template v-else-if="!apiOk">
            <span style="color: var(--danger);">● No se pudo contactar /api/v1</span>
          </template>
          <template v-else>Verificando API REST y MongoDB...</template>
        </div>
      </div>
    </div>

    <BaseModal :open="recoverOpen" title="Recuperar Contraseña" @close="recoverOpen = false">
      <form @submit.prevent="submitRecover">
        <p style="font-size: 13px; color: var(--text-2); margin-bottom: 14px;">
          Ingresa tu correo registrado para generar un código temporal (Endpoint <code>POST /api/v1/auth/recuperar-password</code>).
        </p>
        <div class="form-group">
          <label class="field-label">Correo electrónico</label>
          <input v-model="recoverEmail" class="input" type="email" required placeholder="operario@mistock.com" />
        </div>
        <div v-if="recoverMsg" class="badge badge-success" style="white-space: normal; padding: 8px; margin-bottom: 12px;">{{ recoverMsg }}</div>
        <div v-if="recoverErr" class="badge badge-danger" style="margin-bottom: 12px;">{{ recoverErr }}</div>
        <div style="display: flex; justify-content: flex-end; gap: 10px;">
          <button type="button" class="btn btn-secondary" @click="recoverOpen = false">Cerrar</button>
          <button type="submit" class="btn btn-primary">Enviar solicitud</button>
        </div>
      </form>
    </BaseModal>
  </section>
</template>
