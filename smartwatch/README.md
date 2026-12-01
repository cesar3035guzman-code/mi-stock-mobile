# Mi-Stock Wear OS

App nativa (Kotlin) para relojes Wear OS 3+ (API 30+), compañera de la app móvil Android de `mobile/`. Usa el mismo `applicationId` (`com.mistock.mobile`) para poder hablar con el teléfono por el Wearable Data Layer.

## Cómo se conecta

```
 Teléfono (Android)                          Reloj (Kotlin)
 ─────────────────────                       ──────────────
 Login  POST /auth/login ──► token
 Elegir sucursal (GET /sucursales)
 app.js ─► NativeBridge ─► WearSync ──Data Layer──► WearMessageService
            (token, sucursal, URL API)  /mistock/v1/session   └► SessionStore (cifrado)
                                                                     │
                     Backend Mi-Stock  ◄───── HTTPS + Bearer ────────┘
          /productos  /inventario/entradas|salidas  /inventario/movimientos  /notificaciones
```

- Al iniciar sesión, elegir o cambiar sucursal, la app móvil publica la sesión; el reloj la recibe aunque esté apagado en ese momento (la toma al abrirse).
- Al cerrar sesión en el teléfono, o si la API responde 401, el reloj pierde la sesión.
- El reloj llama a la API directamente (por Wi-Fi o por el Bluetooth del teléfono), con las rutas de la documentación del equipo web. Ver [docs/API.md](docs/API.md).

## Funciones

Productos y stock (con búsqueda por texto o voz, y resaltado de stock bajo) · Registrar entrada / salida con revisión, confirmación, vibración y nuevo stock · Historial de la sucursal y kardex por producto · Alertas de stock bajo y marcarlas como leídas · Diagnóstico (vibración, audio, voz, acelerómetro, ping con el teléfono).

## Compilar

Proyecto Gradle independiente (trae su propio wrapper). Desde `smartwatch/`:

```powershell
.\gradlew.bat assembleDebug
```

APK: `smartwatch/app/build/outputs/apk/debug/app-debug.apk`. No hace falta pasar la URL de la API: la envía el teléfono. (Opcional, como respaldo: `-PMISTOCK_API_BASE_URL=https://.../api/v1`). Requiere JDK 17+ y el Android SDK (Android Studio crea `local.properties` al abrir la carpeta `smartwatch/`).

**Firma:** el debug se firma con `app/debug.keystore`, el keystore debug público de React Native, el mismo con el que se firma la app móvil (`mobile/app/debug.keystore`); si no coinciden, el Data Layer no entrega nada. Para release firma ambas apps con el mismo keystore de producción.

## Probar

Pasos detallados en [docs/PRUEBAS.md](docs/PRUEBAS.md). Resumen:

1. Desde la raíz del repo: `node mock-server/server.js` → backend simulado en el puerto 3000 (usuario `operario@mistock.com` / `MiPassword123`).
2. La app de `mobile/` instalada en el teléfono (`gradlew installDebug`), reloj emparejado, iniciar sesión y elegir sucursal en el teléfono; el reloj muestra usuario y sucursal. La sesión llega sola: al abrir la app del reloj y cada vez que el teléfono inicia sesión o cambia de sucursal.

## Pendiente con el backend real

Confirmar los supuestos listados en [docs/API.md](docs/API.md) (nombres de parámetros, forma de las listas, `Idempotency-Key`) y configurar la URL HTTPS de producción.
