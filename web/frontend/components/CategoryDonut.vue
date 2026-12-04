<script setup>
import { computed } from 'vue';
import { fmtNum } from '../services/api';

const props = defineProps({
  categories: { type: Array, default: () => [] },
});

const PALETTE = ['#1E88E5', '#42A5F5', '#29B6F6', '#00C853', '#FFB300', '#F44336'];
const radius = 56;
const circumference = 2 * Math.PI * radius;

const total = computed(() => props.categories.reduce((a, c) => a + (c.unidades || 0), 0) || 1);

const slices = computed(() => {
  let offset = 0;
  return props.categories
    .filter((c) => c.unidades > 0)
    .map((c, i) => {
      const dash = (c.unidades / total.value) * circumference;
      const item = {
        id: c.categoria_id || c.nombre,
        color: PALETTE[i % PALETTE.length],
        dasharray: `${dash.toFixed(2)} ${(circumference - dash).toFixed(2)}`,
        dashoffset: (-offset).toFixed(2),
      };
      offset += dash;
      return item;
    });
});
</script>

<template>
  <div style="display: flex; flex-wrap: wrap; align-items: center; gap: 20px;">
    <svg width="150" height="150" viewBox="0 0 150 150" style="flex-shrink: 0;">
      <circle cx="75" cy="75" :r="radius" fill="transparent" stroke="#0A1628" stroke-width="20" />
      <circle
        v-for="s in slices"
        :key="s.id"
        cx="75"
        cy="75"
        :r="radius"
        fill="transparent"
        :stroke="s.color"
        stroke-width="20"
        :stroke-dasharray="s.dasharray"
        :stroke-dashoffset="s.dashoffset"
        transform="rotate(-90 75 75)"
      />
      <text x="75" y="71" text-anchor="middle" fill="#FFFFFF" font-size="18" font-weight="800">{{ fmtNum(total) }}</text>
      <text x="75" y="88" text-anchor="middle" fill="#90A4AE" font-size="10">UNIDADES</text>
    </svg>
    <div style="flex: 1; min-width: 160px; display: flex; flex-direction: column; gap: 8px;">
      <div
        v-for="(c, i) in categories"
        :key="c.categoria_id || c.nombre"
        style="display: flex; align-items: center; justify-content: space-between; gap: 10px; font-size: 12.5px;"
      >
        <span style="display: flex; align-items: center; gap: 8px;">
          <span
            :style="{
              width: '10px',
              height: '10px',
              borderRadius: '3px',
              background: PALETTE[i % PALETTE.length],
              display: 'inline-block',
            }"
          />
          <span>{{ c.nombre }}</span>
        </span>
        <strong class="num">{{ fmtNum(c.unidades) }} u.</strong>
      </div>
    </div>
  </div>
</template>
