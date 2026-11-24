# Pruebas pendientes del smartwatch

Ya verificado: el APK debug compila, su firma coincide con la app móvil y las rutas que usa responden bien contra `mock-server/`.

## 1. Reloj solo (emulador)
1. Desde la raíz del repo: `node mock-server/server.js`.
2. `cd smartwatch` y `gradlew assembleDebug`; instalar `app/build/outputs/apk/debug/app-debug.apk` en el emulador `Wear_OS_Small_Round`.
3. En el reloj: **Simular sesión (debug)** (usa `http://10.0.2.2:3000/api/v1` y un token que solo acepta el mock).
4. Revisar: Productos (lista, búsqueda, stock bajo resaltado) · Registrar salida de 1 unidad (ver nuevo stock) · salida mayor al stock (debe mostrar "Existencia insuficiente") · Historial · Alertas → Marcar leída.
5. Revisar textos cortados o botones fuera de la pantalla redonda.

## 2. Teléfono + reloj
1. App móvil instalada con `npx expo run:android` (desde `mobile/`) y `.env` apuntando a la IP de la PC.
2. Emparejar teléfono y reloj (app Wear OS del teléfono).
3. Iniciar sesión y elegir sucursal en el teléfono → el reloj debe mostrar usuario y sucursal.
4. Registrar un movimiento en el reloj → debe aparecer en el historial del teléfono.
5. Cerrar sesión en el teléfono → el reloj debe pedir iniciar sesión.

Registrar cada prueba con el formato del reporte de pruebas (identificador, módulo, endpoint, datos, resultado esperado y obtenido, estado).
