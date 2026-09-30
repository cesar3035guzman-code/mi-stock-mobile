# Verificación Mi-Stock Wear OS

## Estado de este cambio

Expo prebuild completó `--platform android --no-install --clean` y generó el proyecto Android móvil con el listener y la dependencia Wearable. El intento de compilar con `android\\gradlew.bat -p android :app:assembleDebug` se detuvo antes de Gradle porque `JAVA_HOME` no está definido y Java no está disponible en `PATH`. No se compiló APK. Tampoco hay backend o reloj conectado documentados; no se afirma ejecución. El repositorio móvil no incluye pruebas automatizadas configuradas.

## Cuando esté disponible el entorno

1. Expo/plugin: `npx expo prebuild --platform android`; revisar el manifiesto, dependencia y listener añadidos antes de compilar. Expo informó que no existe un repositorio Git; se autorizó la generación después de conservar cambios existentes.
2. Wear: `android\\gradlew.bat -p wear assembleDebug -PMISTOCK_API_BASE_URL=https://<host-real>/api/v1/` desde la raíz.
3. Confirmar que `wear/app/build/outputs/apk/debug/app-debug.apk` se generó realmente.
4. Ejecutar en emuladores redondo y rectangular; inspeccionar márgenes, escalado y navegación.
5. Validar GET en sucursales autorizadas; 401, 403, 404, 422, 5xx, timeout y respuestas con paginación.
6. Validar movimiento con cantidad inválida, decimales, doble toque, pérdida de conexión tras POST y conflicto 409; reconciliar estado incierto antes de permitir otro POST.
7. Validar usuarios/sucursales distintas, cambio de cuenta y aislamiento de caché; no hay protocolo de sesión implementado aún.
8. Emparejar teléfono/reloj firmados de forma compatible. Confirmar mensaje enviado, respuesta ping/pong, timeout y desconexión; no confundir ACK con éxito de API.
9. Probar vibración, salida de audio, dictado y sensor; comprobar que audio/sensor se detienen al abandonar la pantalla.

La instalación física depende además de confirmar que el modelo de smartwatch usa Wear OS instalable y soporta Play Services Wearable. Para depuración inalámbrica, obtener primero dirección y puerto de emparejamiento en las opciones del reloj; el puerto ADB de conexión puede ser diferente. No se documenta una ruta de APK como generada hasta que exista un build exitoso.
