# Pruebas pendientes del smartwatch

Ya verificado: el APK debug compila, su firma coincide con la app móvil y las rutas que usa responden bien contra `mock-server/`.

El reloj siempre recibe la sesión del teléfono (ya no existe la sesión simulada), así que las pruebas necesitan los dos.

## Teléfono + reloj
1. Desde la raíz del repo: `node mock-server/server.js`.
2. App móvil instalada desde `mobile/` con `gradlew installDebug` (ver `mobile/README.md` para la URL del servidor).
3. Reloj emparejado con el teléfono (Galaxy Wearable en Galaxy Watch, app Wear OS en otros) y app del reloj instalada (`gradlew assembleDebug` e instalar `app/build/outputs/apk/debug/app-debug.apk`).
4. Iniciar sesión y elegir sucursal en el teléfono → el reloj debe mostrar usuario y sucursal.
5. Revisar en el reloj: Productos (lista, búsqueda, stock bajo resaltado) · Registrar salida de 1 unidad (ver nuevo stock) · salida mayor al stock (debe mostrar "Existencia insuficiente") · Historial · Alertas → Marcar leída.
6. Registrar un movimiento en el reloj → debe aparecer en el historial del teléfono.
7. Cerrar sesión en el teléfono → el reloj debe pedir iniciar sesión.
8. Revisar textos cortados o botones fuera de la pantalla redonda.

Registrar cada prueba con el formato del reporte de pruebas (identificador, módulo, endpoint, datos, resultado esperado y obtenido, estado).
