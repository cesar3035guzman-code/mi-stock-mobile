<script setup>
import { computed } from 'vue';
import { fmtNum } from '../services/api';

const props = defineProps({
  porOrigen: { type: Object, default: () => ({}) },
});

const items = computed(() => [
  { key: 'web', label: '💻 Plataforma Web', color: '#1E88E5', count: props.porOrigen.web || 0 },
  { key: 'app-movil', label: '📱 App Móvil Android', color: '#14D3A2', count: props.porOrigen['app-movil'] || 0 },
  { key: 'smartwatch', label: '⌚ Smartwatch Wear OS', color: '#9C6BFF', count: props.porOrigen.smartwatch || 0 },
]);

const total = computed(() => items.value.reduce((a, x) => a + x.count, 0) || 1);
</script>

<template>
  <div style="display: flex; flex-direction: column; gap: 10px;">
    <div style="display: flex; height: 12px; border-radius: 999px; overflow: hidden; background: var(--bg-deep); border: 1px solid var(--border);">
      <div
        v-for="x in items"
        :key="x.key"
        :style="{ width: (x.count / total) * 100 + '%', background: x.color }"
        :title="`${x.label}: ${x.count}`"
      />
    </div>
    <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px;">
      <div
        v-for="x in items"
        :key="x.key"
        style="background: var(--bg-deep); border: 1px solid var(--border); border-radius: 8px; padding: 10px;"
      >
        <div style="font-size: 11.5px; color: var(--text-2);">{{ x.label }}</div>
        <div class="num" :style="{ fontSize: '20px', fontWeight: 800, color: x.color, marginTop: '2px' }">
          {{ fmtNum(x.count) }}
        </div>
      </div>
    </div>
  </div>
</template>
