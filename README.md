# Mi-Stock — app móvil y smartwatch

Proyecto final del equipo Grupo Lazarus (UTZMG, 9no cuatrimestre). Mi-Stock es un sistema SaaS de inventarios: la plataforma web (otro repositorio) administra el negocio, y este repositorio contiene las dos apps que usan los operarios. Las tres consumen la misma API REST (`/api/v1`) descrita en la documentación técnica de APIs del equipo.

| Carpeta | Qué es | Tecnología | Responsable |
| --- | --- | --- | --- |
| [`mobile/`](mobile/) | App móvil para operarios: login, sucursal, escaneo, entradas y salidas, alertas, historial, reportes | Android nativa (Java + WebView, interfaz Mi-Stock) | [Integrante 4] |
| [`smartwatch/`](smartwatch/) | App Wear OS: stock, entradas y salidas, alertas, historial; recibe la sesión del móvil | Kotlin, Wear OS 3+ | [Integrante 5] |
| [`mock-server/`](mock-server/) | Backend simulado con las rutas de la documentación, para probar sin el servidor real | Node.js (sin dependencias) | Compartido |

## Cómo se conectan

1. El operario inicia sesión en la app móvil (`POST /auth/login`) y elige sucursal.
2. La app móvil envía token, sucursal y URL de la API al reloj por el Wearable Data Layer (`mobile/app/src/main/java/com/mistock/mobile/WearSync.java`).
3. El reloj llama directamente a la API con ese token. Lo que se registra en el reloj, el móvil o la web se ve en los tres, porque comparten el backend.

Las rutas están centralizadas en `mobile/app/src/main/assets/js/api.js` y `smartwatch/app/src/main/java/com/mistock/mobile/wear/ApiRoutes.kt`; si cambian, se cambian en ambos. Contrato completo: [smartwatch/docs/API.md](smartwatch/docs/API.md).

## Inicio rápido

```powershell
# Backend simulado (usuario operario@mistock.com / MiPassword123)
node mock-server/server.js

# App móvil (la URL del servidor se cambia en la app: "Servidor" en el inicio de sesión)
cd mobile
.\gradlew.bat installDebug

# Smartwatch
cd smartwatch
.\gradlew.bat assembleDebug
```

Detalles en [mobile/README.md](mobile/README.md) y [smartwatch/README.md](smartwatch/README.md).

## Contribuir

Antes de hacer cambios lee [CONTRIBUTING.md](CONTRIBUTING.md): se trabaja en ramas y se une a `master` con Pull Request.
