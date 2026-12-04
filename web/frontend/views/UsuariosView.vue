<script setup>
import { onMounted, reactive, ref, watch } from 'vue';
import BaseModal from '../components/BaseModal.vue';
import IonIcon from '../components/IonIcon.vue';
import { api, fmtDate } from '../services/api';
import { useStore } from '../composables/useStore';

const { state, toast, triggerRefresh } = useStore();

const tab = ref('usuarios');
const usuarios = ref([]);
const roles = ref([]);
const sesiones = ref([]);
const modalOpen = ref(false);

const form = reactive({
  nombre: '',
  apellidos: '',
  correo: '',
  password: '',
  rol_id: '',
  sucursal_id: '',
});

async function load() {
  const [uRes, rRes, sRes] = await Promise.all([api.get('/usuarios'), api.get('/roles'), api.get('/sesiones')]);
  usuarios.value = uRes.usuarios || [];
  roles.value = rRes.roles || [];
  sesiones.value = sRes.sesiones || [];
}

onMounted(load);
watch(() => state.refreshTick, load);

function openNew() {
  Object.assign(form, {
    nombre: '',
    apellidos: '',
    correo: '',
    password: '',
    rol_id: roles.value[2]?._id || roles.value[0]?._id || '',
    sucursal_id: state.branches[0]?._id || '',
  });
  modalOpen.value = true;
}

async function saveUser() {
  try {
    await api.post('/usuarios', { ...form });
    toast('Usuario creado correctamente', 'success');
    modalOpen.value = false;
    triggerRefresh();
  } catch (err) {
    toast(err.message, 'error');
  }
}

async function toggleUser(u) {
  try {
    await api.patch(`/usuarios/${u._id}/estado`, { estado: !u.estado });
    toast('Estado de usuario actualizado', 'success');
    triggerRefresh();
  } catch (err) {
    toast(err.message, 'error');
  }
}

async function killSession(id) {
  try {
    await api.patch(`/sesiones/${id}/cerrar`);
    toast('Sesión revocada correctamente', 'success');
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
        <h1>Usuarios</h1>
        <p>Cuentas, roles y sesiones activas</p>
      </div>
      <div class="header-actions">
        <button class="btn btn-primary" @click="openNew">
          <IonIcon name="add" :size="15" />
          <span>Nuevo usuario</span>
        </button>
      </div>
    </div>

    <div class="tabs" style="margin-bottom: 16px;">
      <button class="tab-btn" :class="{ active: tab === 'usuarios' }" @click="tab = 'usuarios'">Usuarios ({{ usuarios.length }})</button>
      <button class="tab-btn" :class="{ active: tab === 'roles' }" @click="tab = 'roles'">Roles y Permisos ({{ roles.length }})</button>
      <button class="tab-btn" :class="{ active: tab === 'sesiones' }" @click="tab = 'sesiones'">
        Sesiones Activas ({{ sesiones.filter((s) => s.activa).length }})
      </button>
    </div>

    <div v-if="tab === 'usuarios'" class="card">
      <div class="table-wrap">
        <table>
          <thead><tr><th>Usuario</th><th>Correo</th><th>Rol</th><th>Sucursal asignada</th><th>Estado</th><th>Acciones</th></tr></thead>
          <tbody>
            <tr v-for="u in usuarios" :key="u._id">
              <td><strong>{{ u.nombre }} {{ u.apellidos }}</strong></td>
              <td class="mono" style="font-size: 12px; color: var(--cyan);">{{ u.correo }}</td>
              <td><span class="badge badge-info">{{ u.rol_nombre }}</span></td>
              <td>{{ u.sucursal_nombre || 'Todas' }}</td>
              <td><span class="badge" :class="u.estado ? 'badge-success' : 'badge-danger'">{{ u.estado ? 'Activo' : 'Inactivo' }}</span></td>
              <td><button class="btn btn-secondary btn-xs" @click="toggleUser(u)">{{ u.estado ? 'Desactivar' : 'Activar' }}</button></td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <div v-else-if="tab === 'roles'" class="card">
      <div class="grid grid-3">
        <div v-for="r in roles" :key="r._id" class="card" style="background: var(--bg-deep);">
          <div style="display: flex; justify-content: space-between; align-items: center;">
            <strong>{{ r.nombre }}</strong>
            <span class="badge badge-mint">{{ r.permisos.length }} permisos</span>
          </div>
          <p style="font-size: 12.5px; color: var(--text-2); margin-top: 8px;">{{ r.descripcion }}</p>
        </div>
      </div>
    </div>

    <div v-else class="card">
      <div class="table-wrap">
        <table>
          <thead><tr><th>Usuario</th><th>Dispositivo</th><th>IP</th><th>Inicio</th><th>Estado</th><th>Acción</th></tr></thead>
          <tbody>
            <tr v-for="s in sesiones" :key="s._id">
              <td>
                <strong>{{ s.usuario_nombre }}</strong>
                <span v-if="s.es_actual" class="badge badge-mint" style="margin-left: 6px;">Esta sesión</span>
              </td>
              <td>{{ s.dispositivo }}</td>
              <td class="mono" style="font-size: 12px;">{{ s.direccion_ip }}</td>
              <td style="font-size: 12px;">{{ fmtDate(s.fecha_inicio) }}</td>
              <td><span class="badge" :class="s.activa ? 'badge-success' : 'badge-muted'">{{ s.activa ? 'Activa' : 'Cerrada' }}</span></td>
              <td>
                <button v-if="s.activa && !s.es_actual" class="btn btn-danger btn-xs" @click="killSession(s._id)">Cerrar</button>
                <span v-else>—</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <BaseModal :open="modalOpen" title="Registrar Nuevo Usuario" @close="modalOpen = false">
      <form @submit.prevent="saveUser">
        <div class="form-row">
          <div class="form-group"><label class="field-label">Nombre *</label><input v-model="form.nombre" class="input" required /></div>
          <div class="form-group"><label class="field-label">Apellidos</label><input v-model="form.apellidos" class="input" /></div>
        </div>
        <div class="form-row">
          <div class="form-group"><label class="field-label">Correo electrónico *</label><input v-model="form.correo" class="input" type="email" required /></div>
          <div class="form-group"><label class="field-label">Contraseña (mín. 6) *</label><input v-model="form.password" class="input" type="password" minlength="6" required /></div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="field-label">Rol</label>
            <select v-model="form.rol_id" class="input">
              <option v-for="r in roles" :key="r._id" :value="r._id">{{ r.nombre }}</option>
            </select>
          </div>
          <div class="form-group">
            <label class="field-label">Sucursal asignada</label>
            <select v-model="form.sucursal_id" class="input">
              <option v-for="b in state.branches" :key="b._id" :value="b._id">{{ b.nombre }}</option>
            </select>
          </div>
        </div>
        <div style="display: flex; justify-content: flex-end; gap: 10px; margin-top: 12px;">
          <button type="button" class="btn btn-secondary" @click="modalOpen = false">Cancelar</button>
          <button type="submit" class="btn btn-primary">Crear cuenta</button>
        </div>
      </form>
    </BaseModal>
  </div>
</template>
