# Contrato de API del wearable

## Rutas referenciadas en el cliente móvil

Base: `MISTOCK_API_BASE_URL`, sin host asumido por defecto. Todos los requests requieren HTTPS, `Accept: application/json`, sucursal activa y `Authorization: Bearer <token>`.

| Método | Ruta | Uso/requisito | Estado |
|---|---|---|---|
| GET | `/products?branch_id={id}&per_page=30&search={texto}` | Lista compacta y búsqueda | Ruta ya declarada en `src/constants/api.js`; forma de respuesta/paginación no verificada contra backend. |
| GET | `/alerts?branch_id={id}` | Alertas de inventario | Ruta ya declarada; contrato de payload no verificado. |
| GET | `/movements/history?branch_id={id}` | Historial de la sucursal | Ruta ya declarada; filtros adicionales no asumidos. |
| POST | `/movements` | `product_id`, `branch_id`, `type` (`entrada`/`salida`), `quantity`, `notes` | Ruta y payload usados por el servicio móvil; backend no incluido. |

El login, `/auth/me`, refresco de token y `/branches` aparecen declarados en el cliente, pero el contexto móvil no invoca ni persiste credenciales/sucursal reales en el estado inspeccionado. El selector contiene sucursales de demo. El wearable no inventa una implementación de autenticación ni lista sucursales sin autorización.

## Operaciones y errores

- No hay escritura offline ni reintento automático de POST. Se conserva cifrado un ID local y payload pendiente si la respuesta es incierta; hasta conciliarlo en el móvil, no se inicia otra operación equivalente.
- Se envía `Idempotency-Key` con UUID, pero el backend no está disponible y no se afirma que lo respete. No es prueba de idempotencia por sí solo.
- 401 sesión vencida; 403 permiso denegado; 409 conflicto; 422 validación; resto de respuestas no exitosas conservan estado no confirmado. Solo respuesta HTTP exitosa se presenta como registrada.
- Debe comprobarse en servidor usuario, empresa, rol, sucursal, concurrencia y política de stock. No verificable desde este repositorio cliente.

## Wearable Data Layer (no es la API de inventario)

- Watch → phone: MessageClient path `/mistock/v1/ping`, JSON `{ "version": 1, "type": "ping", "messageId": "<uuid>" }`.
- Phone → watch: `/mistock/v1/pong`, mismo identificador y `type: "pong"`.
- Mensaje enviado y respuesta recibida se muestran por separado. El intercambio solo prueba conectividad y no actualiza inventario ni autoriza sesión.
