<script setup>
import { onMounted, onUnmounted } from 'vue';
import IonIcon from './IonIcon.vue';

const props = defineProps({
  open: Boolean,
  title: { type: String, default: '' },
  wide: Boolean,
});

const emit = defineEmits(['close']);

function onKey(e) {
  if (e.key === 'Escape' && props.open) emit('close');
}

onMounted(() => document.addEventListener('keydown', onKey));
onUnmounted(() => document.removeEventListener('keydown', onKey));
</script>

<template>
  <Teleport to="body">
    <div v-if="open" class="modal-backdrop" @click.self="emit('close')">
      <div class="modal-box" :class="{ wide }">
        <div class="modal-header">
          <h3>{{ title }}</h3>
          <button class="icon-btn" style="width: 32px; height: 32px;" @click="emit('close')" title="Cerrar">
            <IonIcon name="close" :size="16" />
          </button>
        </div>
        <div class="modal-body">
          <slot />
        </div>
      </div>
    </div>
  </Teleport>
</template>
