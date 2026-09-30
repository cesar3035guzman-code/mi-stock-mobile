# Matriz de requisitos Mi-Stock Wear OS

| Requisito | Implementación | Evidencia/estado | Pendiente |
|---|---|---|---|
| Aplicación nativa Kotlin/XML, navegación y manifiesto | `wear/app/src/main` | Código creado; compilación no verificada | JDK/SDK y dispositivo |
| Mantener Expo móvil existente | `wear/`, `android/` y plugin Expo | App JS preservada; prebuild Android exitoso y listener generado | Revisar cambios de prebuild en futuras regeneraciones |
| Identidad Mi-Stock | XML, tema oscuro y azul de `src/constants/theme.js` | Colores trasladados; no hay icono de marca existente en assets | Facilitar/reutilizar icono real cuando esté disponible |
| Login/consentimiento/licencia/sucursales autorizadas | Ninguna pantalla de credenciales en el reloj | Bloqueado honestamente | Login real y transferencia de sesión/sucursal |
| Productos, búsqueda y stock | GET `/products`, filtro `search`, `per_page=30` | Ruta verificada en cliente, respuesta no probada | Backend, esquema/paginación y sesión real |
| Alertas bajo mínimo | GET `/alerts` | Ruta verificada en cliente | Payload/filtrado real |
| Entradas/salidas y cantidades decimales | Revisión y confirmación; POST `/movements` | Payload según servicio móvil; escritura bloqueada sin sesión | Contrato backend, idempotencia y conciliación |
| Historial | GET `/movements/history` | Ruta verificada en cliente | Payload/zona horaria del backend |
| Comunicación bidireccional | `MessageClient`, JSON v1 ping/pong; plugin Expo responde desde teléfono | Implementado en ambos lados; prebuild exitoso; no probado en dispositivos | Mismo certificado, reloj/teléfono emparejados |
| Vibración | `Vibrator`, pulso 500 ms y háptico de confirmación | Implementado; hardware no verificado |
| Bocina | `ToneGenerator` del sistema | Tono implementado | No se incluye archivo de audio local; verificar requisito de audio empaquetado |
| Micrófono/dictado | Intent de reconocimiento del sistema con alternativa manual | Implementado condicionalmente; hardware/servicio no verificados |
| Sensor | `SensorManager` acelerómetro, ciclo de vida | Implementado; lectura no probada en reloj |
| Reportes, ventas, transferencias, clientes, proveedores, usuarios, configuración | No presentes como rutas/features móviles inspeccionadas | No implementados ni simulados | Requiere inventario de API/backend y selección UX para wearable |
