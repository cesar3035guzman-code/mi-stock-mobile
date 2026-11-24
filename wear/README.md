# Mi-Stock Wear OS

App nativa (Kotlin) para relojes Wear OS 3+ (API 30+), compañera de la app móvil Expo. Usa el mismo `applicationId` (`com.mistock.mobile`) para poder hablar con el teléfono por el Wearable Data Layer.

## Cómo se conecta

```
 Teléfono (Expo/React)                       Reloj (Kotlin)
 ─────────────────────                       ──────────────
 Login  POST /auth/login ──► token
 Elegir sucursal (GET /sucursales)
 AuthContext ─► modules/mistock-wear ──Data Layer──► WearMessageService
            (token, sucursal, URL API)  /mistock/v1/session   └► SessionStore (cifrado)
                                                                     │
                     Backend Mi-Stock  ◄───── HTTPS + Bearer ────────┘
          /productos  /inventario/entradas|salidas  /inventario/movimientos  /notificaciones
```

- Al iniciar sesión, elegir o cambiar sucursal, la app móvil publica la sesión; el reloj la recibe aunque esté apagado en ese momento (la toma al abrirse).
- Al cerrar sesión en el teléfono, o si la API responde 401, el reloj pierde la sesión.
- El reloj llama a la API directamente (por Wi-Fi o por el Bluetooth del teléfono), con las rutas de la documentación del equipo web. Ver `docs/smartwatch/API.md`.

## Funciones

Productos y stock (con búsqueda por texto o voz, y resaltado de stock bajo) · Registrar entrada / salida con revisión, confirmación, vibración y nuevo stock · Historial de la sucursal y kardex por producto · Alertas de stock bajo y marcarlas como leídas · Diagnóstico (vibración, audio, voz, acelerómetro, ping con el teléfono).

## Compilar

Desde la raíz del proyecto (usa el Gradle Wrapper del Android de Expo):

```powershell
npm run wear:build
# o: .\android\gradlew.bat -p wear assembleDebug
```

APK: `wear/app/build/outputs/apk/debug/app-debug.apk`. No hace falta pasar la URL de la API: la envía el teléfono. (Opcional, como respaldo: `-PMISTOCK_API_BASE_URL=https://.../api/v1`).

**Firma:** el debug del reloj se firma con `android/app/debug.keystore`, el mismo que la app Expo; si no coinciden, el Data Layer no entrega nada. Para release firma ambas apps con el mismo keystore.

## Probar

1. `npm run mock` en la raíz → backend simulado en el puerto 3000 (usuario `operario@mistock.com` / `MiPassword123`).
2. Crea `.env` desde `.env.example` con la IP de tu PC y ejecuta `npx expo run:android` (no Expo Go: el puente es código nativo).
3. Empareja el reloj (o un emulador Wear OS con la app *Wear OS* del teléfono) e instala el APK: `adb -s <reloj> install -r wear/app/build/outputs/apk/debug/app-debug.apk`.
4. En el teléfono: inicia sesión → elige sucursal. En Inicio aparece la tarjeta **Reloj** con el estado y un botón *Sincronizar*.
5. En el reloj: debe mostrar tu nombre y sucursal; entra a *Productos y stock*, toca un producto → *Registrar salida*. El cambio aparece en el historial del teléfono.

Probar el reloj solo (sin teléfono): en un emulador Wear OS con build debug, el botón **Simular sesión (debug)** apunta a `http://10.0.2.2:3000/api/v1` (el mock) con un token de prueba que solo acepta el mock.

## Pendiente con el backend real

Confirmar los supuestos listados en `docs/smartwatch/API.md` (nombres de parámetros, forma de las listas, `Idempotency-Key`) y configurar la URL HTTPS de producción.
