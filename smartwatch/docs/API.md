# Contrato de API del smartwatch

Basado en la *Documentación técnica de las APIs REST del sistema Mi-Stock* (equipo web). El reloj y la app móvil usan **las mismas rutas**; están centralizadas en `mobile/app/src/main/assets/js/api.js` (móvil) y `smartwatch/app/.../ApiRoutes.kt` (reloj).

Base: la URL que la app móvil tiene configurada (`EXPO_PUBLIC_API_BASE_URL`) y que envía al reloj. Todas las peticiones llevan `Accept: application/json` y `Authorization: Bearer <token>`.

## Funciones del reloj

| Función en el reloj | Método | Ruta (doc.) | Datos |
|---|---|---|---|
| Productos y stock | GET | `/productos?sucursal_id=&limite=30` (8.8) | Respuesta `{ productos: [{ _id, nombre, codigo, stock, stock_minimo }] }` |
| Buscar (texto o voz) | GET | `/productos/buscar?q=&sucursal_id=` (8.8) | Igual que arriba |
| Registrar entrada | POST | `/inventario/entradas` (8.9, 9.4) | `{ producto_id, sucursal_id, cantidad, motivo, observaciones, origen: "smartwatch" }` + cabecera `Idempotency-Key` |
| Registrar salida | POST | `/inventario/salidas` (8.9) | Igual que entrada |
| Historial de la sucursal | GET | `/inventario/movimientos?sucursal_id=` (8.9) | `{ movimientos: [{ tipo, cantidad, motivo, fecha, producto_nombre?, stock_actual? }] }` |
| Movimientos de un producto (kardex) | GET | `/inventario/kardex/{productoId}` (8.9) | Igual que historial |
| Alertas de stock bajo | GET | `/notificaciones/no-leidas` (8.14) | `{ notificaciones: [{ _id, titulo, mensaje, fecha_creacion }] }` |
| Marcar alerta leída | PATCH | `/notificaciones/{id}/leer` (8.14) | — |

La app móvil además usa `POST /auth/login` (`{ correo, password }` → `{ usuario, token }`), `POST /auth/logout`, `GET /sucursales` y `GET /productos/{id}`.

### Supuestos que el backend real debe confirmar

La documentación no fija estos detalles; están en un solo lugar para cambiarlos fácilmente (`QUERY` en `api.js` / constantes `Q_*` en `ApiRoutes.kt`):

1. Nombre de los parámetros de filtro: `sucursal_id`, `q` (búsqueda), `codigo_barras`, `limite`.
2. Las listas vienen en una clave con el nombre del recurso (`productos`, `movimientos`, `notificaciones`, `sucursales`) como en el ejemplo 9.3. Si vienen en `data` o como arreglo directo también funciona.
3. `GET /productos` incluye `stock` (existencia en la sucursal pedida), como en el ejemplo 9.3.
4. Respuesta de error con `mensaje` (y `errores` en 422) como en el ejemplo 9.6.
5. `Idempotency-Key`: el reloj la envía; si el backend la ignora no pasa nada, pero respetarla evita movimientos duplicados cuando se pierde la respuesta.

## Errores

401 → el reloj borra su sesión y pide volver a iniciar en el teléfono. 403 permiso denegado. 409 existencia insuficiente. 422 validación (se muestra el `mensaje`). Si no llega respuesta al registrar un movimiento, **no se reintenta**: queda "pendiente" hasta que el operario revise el historial y lo descarte.

## Wearable Data Layer (teléfono ↔ reloj)

| Dirección | Tipo | Ruta | Contenido |
|---|---|---|---|
| Teléfono → reloj | DataItem | `/mistock/v1/session` | `access_token`, `api_base_url`, `branch_id`, `branch_name`, `user_name`, `user_email`, `updated_at` |
| Teléfono → reloj | DataItem borrado | `/mistock/v1/session` | Logout o token vencido → el reloj borra su sesión |
| Reloj → teléfono | Mensaje | `/mistock/v1/ping` | `{ version: 1, type: "ping", messageId }` (diagnóstico) |
| Teléfono → reloj | Mensaje | `/mistock/v1/pong` | `{ version: 1, type: "pong", messageId }` |

El Data Layer solo entrega datos entre apps con el mismo `applicationId` (`com.mistock.mobile`) **y el mismo certificado de firma**, y viaja cifrado entre los dispositivos emparejados (método *Data Layer token sharing* de la guía de autenticación de Wear OS). En el reloj el token se guarda cifrado con Android Keystore.
