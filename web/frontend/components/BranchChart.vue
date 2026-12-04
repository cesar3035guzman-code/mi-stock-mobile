<script setup>
import { computed } from 'vue';
import { fmtMoney, fmtNum } from '../services/api';

const props = defineProps({
  branches: { type: Array, default: () => [] },
});

const PALETTE = ['#1E88E5', '#14D3A2', '#29B6F6', '#9C6BFF', '#FFB300', '#F44336'];
const maxUnits = computed(() => Math.max(...props.branches.map((b) => b.unidades || 0), 1));
</script>

<template>
  <div v-if="!branches.length" class="empty-state">Sin datos de sucursales</div>
  <div v-else style="display: flex; flex-direction: column; gap: 14px;">
    <div v-for="(b, i) in branches" :key="b.sucursal_id || b.codigo">
      <div style="display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 5px; gap: 8px;">
        <div>
          <strong>{{ b.nombre }}</strong>
          <span class="mono" style="font-size: 11px; color: var(--text-2); margin-left: 6px;">{{ b.codigo }}</span>
        </div>
        <div class="num" style="font-size: 12.5px;">
          <strong>{{ fmtNum(b.unidades) }} u.</strong>
          <span style="color: var(--text-2); margin-left: 8px;">{{ fmtMoney(b.valor) }}</span>
          <span v-if="b.alertas > 0" class="badge badge-danger" style="margin-left: 6px;">{{ b.alertas }} alerta(s)</span>
        </div>
      </div>
      <div class="progress-track">
        <div
          :style="{
            width: Math.max(4, Math.round(((b.unidades || 0) / maxUnits) * 100)) + '%',
            height: '100%',
            background: PALETTE[i % PALETTE.length],
            borderRadius: '999px',
            transition: 'width 0.35s ease',
          }"
        />
      </div>
    </div>
  </div>
</template>
