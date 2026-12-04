<script setup>
import { computed } from 'vue';
import { buildBarcodeBars } from '../services/api';

const props = defineProps({
  code: { type: String, default: '7501234567890' },
});

const data = computed(() => buildBarcodeBars(props.code));
</script>

<template>
  <div class="barcode-box">
    <svg :width="data.width" height="54" :viewBox="`0 0 ${data.width} 54`" xmlns="http://www.w3.org/2000/svg">
      <rect v-for="(b, i) in data.bars" :key="i" :x="b.x" y="6" :width="b.w" height="42" fill="#000" />
    </svg>
    <div class="mono" style="font-size: 11px; letter-spacing: 2px; margin-top: 2px;">{{ data.code }}</div>
  </div>
</template>
