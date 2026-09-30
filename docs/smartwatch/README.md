# Smartwatch Mi-Stock

Implementación complementaria para Wear OS nativo. La app móvil original permanece en Expo/React Native; el módulo reloj se encuentra en `wear/` y el plugin para añadir el respondedor al Android prebuild de Expo está en `plugins/with-mistock-wearable.js`.

- [Arquitectura, compilación y pendientes](../../wear/README.md)
- [Rutas y contratos](API.md)
- [Matriz de requisitos](REQUISITOS.md)
- [Pruebas y limitaciones](PRUEBAS.md)

El sistema y modelo físico del reloj no están identificados. Se asume Wear OS API 30+. La API/URL real, login/sesión transferible y backend no están verificados; por ello las vistas no usan datos demo y no se debe usar la función de inventario como producción hasta completar esos bloqueos.
