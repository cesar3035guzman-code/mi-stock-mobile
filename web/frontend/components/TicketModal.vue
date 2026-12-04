<script setup>
import BaseModal from './BaseModal.vue';
import IonIcon from './IonIcon.vue';
import { fmtMoney, fmtDate } from '../services/api';

defineProps({
  open: Boolean,
  data: { type: Object, default: null },
});

const emit = defineEmits(['close']);

function printTicket() {
  window.print();
}
</script>

<template>
  <BaseModal :open="open && !!data" :title="`Comprobante · ${data?.ticket?.folio || data?.venta?.folio || ''}`" @close="emit('close')">
    <div v-if="data" class="ticket-paper">
      <div style="text-align: center;">
        <strong style="font-size: 16px;">{{ data.empresa?.nombre || 'Mi-Stock' }}</strong><br />
        <span>{{ data.empresa?.razon_social }}</span><br />
        <span>RFC: {{ data.empresa?.rfc }}</span><br />
        <span>{{ data.sucursal?.nombre }} ({{ data.sucursal?.codigo }})</span>
      </div>
      <hr />
      <div class="ticket-row"><span>Venta:</span><strong>{{ data.venta?.folio }}</strong></div>
      <div class="ticket-row"><span>Ticket:</span><strong>{{ data.ticket?.folio || '—' }}</strong></div>
      <div class="ticket-row"><span>Fecha:</span><span>{{ fmtDate(data.venta?.fecha_venta) }}</span></div>
      <div class="ticket-row">
        <span>Cliente:</span>
        <span>{{ data.cliente ? `${data.cliente.nombre} ${data.cliente.apellidos || ''}` : 'Público General' }}</span>
      </div>
      <div class="ticket-row"><span>Pago:</span><span>{{ data.venta?.metodo_pago }}</span></div>
      <hr />
      <div v-for="(p, idx) in data.venta?.productos || []" :key="idx" class="ticket-row">
        <span>{{ p.cantidad }}x {{ p.nombre }}</span>
        <strong>{{ fmtMoney(p.subtotal) }}</strong>
      </div>
      <hr />
      <div class="ticket-row"><span>Subtotal:</span><span>{{ fmtMoney(data.venta?.subtotal) }}</span></div>
      <div class="ticket-row"><span>IVA (16%):</span><span>{{ fmtMoney(data.venta?.impuestos) }}</span></div>
      <div class="ticket-row" style="font-size: 15px;"><strong>TOTAL:</strong><strong>{{ fmtMoney(data.venta?.total) }}</strong></div>
      <hr />
      <div style="text-align: center; font-size: 11px;">Gracias por su compra<br />Mi-Stock</div>
    </div>

    <div style="display: flex; justify-content: center; gap: 10px; margin-top: 16px;">
      <button class="btn btn-primary" @click="printTicket">
        <IonIcon name="printer" :size="15" />
        <span>Imprimir ticket</span>
      </button>
      <button class="btn btn-secondary" @click="emit('close')">Cerrar</button>
    </div>
  </BaseModal>
</template>
