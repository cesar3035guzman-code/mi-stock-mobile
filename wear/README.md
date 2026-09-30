# Mi-Stock Wear OS

Módulo Android nativo independiente para Wear OS, junto a la app Expo existente. Usa Kotlin, layouts XML, los colores de marca disponibles y el `applicationId` Android existente `com.mistock.mobile`; no cambia el identificador de la app móvil. El modelo exacto del reloj no está documentado: se asume Wear OS 3+ (Android API 30+). No está confirmado para relojes Android con sistema propietario.

## Estado de integración

- Productos, alertas e historial llaman por HTTPS a rutas ya declaradas en `src/constants/api.js`, con sucursal y búsqueda/paginación cuando corresponda. La URL no tiene valor de respaldo: configurar `MISTOCK_API_BASE_URL` con el host real al compilar.
- Las lecturas requieren sesión/sucursal cifradas en Android Keystore. La app móvil del repositorio no completa actualmente el login real, no recibe un token de autenticación y contiene sucursales de demostración. Por ello, el reloj muestra bloqueo de vinculación en vez de inventar credenciales o datos.
- El POST de movimientos usa la ruta `/movements` y el payload móvil conocido; exige sesión/sucursal, revisión y confirmación. Guarda el identificador de la operación incierta y no reintenta a ciegas. El backend del repositorio no está incluido; su soporte para `Idempotency-Key`, reglas de stock, y conciliación no puede verificarse. Los errores y resultados desconocidos se muestran como tales.
- La mensajería Wearable envía `/mistock/v1/ping` y recibe `/mistock/v1/pong`, payload JSON versión 1 y un identificador de correlación. El plugin Expo incorpora el servicio nativo de respuesta al Android generado, sin enviar secretos. Requiere mismo certificado/firma compatible e instalar la app móvil generada en teléfono y el APK en el reloj.
- El almacenamiento de sesión está cifrado con Android Keystore, pero no hay código de transferencia de sesión instalado; no introducir el token manualmente ni habilitar operaciones hasta que se implemente un intercambio de sesión autenticado en el teléfono.

## Compilar

Requisitos: Android Studio/SDK (API 35), JDK 17 y Gradle compatible con Android Gradle Plugin 8.7.3. Usa el Gradle Wrapper que Expo generó para la app acompañante desde la raíz del proyecto.

Desde PowerShell, en la raíz:

```powershell
.\android\gradlew.bat -p wear assembleDebug -PMISTOCK_API_BASE_URL=https://<host-real>/api/v1/
```

El APK, si compila, queda en `wear/app/build/outputs/apk/debug/app-debug.apk`. No se generó ni verificó un APK durante esta integración. No uses un host ficticio en producción; configura HTTPS real. Cambios de `applicationId`, namespace y certificado deben conservar compatibilidad con `com.mistock.mobile` y sus variantes.

## Añadir el respondedor de teléfono

Se añadió `plugins/with-mistock-wearable.js` en la configuración de Expo. El prebuild se ejecutó correctamente y generó Android en esta carpeta, copiando el listener ping/pong, declarando el servicio y añadiendo Google Play Services Wearable. En futuras regeneraciones, Expo vuelve a aplicar el plugin; revisa el diff generado antes de compilar.

## Hardware

Diagnóstico ejecutable en dispositivo: vibración de 500 ms, tono del sistema, reconocimiento de voz disponible en el reloj y acelerómetro real con listener detenido al salir. No usa sensores de salud. El tono usa `ToneGenerator` del sistema, no un archivo de audio empaquetado.

## Límites pendientes

1. Confirmar marca/modelo y si realmente usa Wear OS.
2. Configurar URL de backend real y proporcionar backend/credenciales de desarrollo para probar contratos.
3. Implementar transferencia de sesión autenticada desde la app móvil; no se transmite el JWT mediante Data Layer.
4. Confirmar schema de respuestas/paginación, cantidad decimal/unidad y contrato de idempotencia/consulta de operaciones.
5. Completar y probar instalación, firma compartida, emulador circular/cuadrado y emparejamiento real.
