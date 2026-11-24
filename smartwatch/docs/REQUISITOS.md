# Matriz de requisitos Mi-Stock Wear OS

Estado al 24 de noviembre de 2026. "Compila" = el APK debug se genera; "Probado con mock" = la ruta respondió bien contra `mock-server/`; ninguna pantalla se ha probado aún en emulador ni en reloj.

| Requisito | Implementación | Estado | Pendiente |
|---|---|---|---|
| Sesión desde el teléfono | `WearMessageService.onDataChanged` + `SessionStore` (cifrado Keystore), DataItem `/mistock/v1/session` | Compila | Probar con teléfono y reloj emparejados |
| Cerrar sesión con el teléfono / token vencido | DataItem borrado o HTTP 401 → `SessionStore.clear` | Compila | Probar en dispositivo |
| Productos y stock | GET `/productos`, búsqueda GET `/productos/buscar?q=` (texto o voz) | Compila · probado con mock | Revisar en pantalla redonda |
| Entradas y salidas | POST `/inventario/entradas` y `/inventario/salidas` con revisión, confirmación e `Idempotency-Key` | Compila · probado con mock | Probar en emulador; confirmar idempotencia con backend real |
| Historial y kardex | GET `/inventario/movimientos`, GET `/inventario/kardex/{id}` | Compila · probado con mock | Revisar formato de fechas del backend real |
| Alertas de stock bajo | GET `/notificaciones/no-leidas`, PATCH `/notificaciones/{id}/leer` | Compila · probado con mock | Probar en emulador |
| Firma compatible con el teléfono | `app/debug.keystore` (keystore debug público de React Native) | Verificado: mismo SHA-256 que la app móvil | Keystore de producción compartido para release |
| Diagnóstico de hardware | Vibración, tono, dictado, acelerómetro, ping/pong con el teléfono | Compila | Probar en reloj físico |
| Ventas, compras, reportes, usuarios, configuración | Fuera del alcance del reloj (se hacen en web) | No aplica | — |
