# Cómo contribuir a Mi-Stock

Reglas para todo el equipo y para cualquier asistente de IA (Gemini, Claude, Copilot, etc.) que haga cambios en este repositorio.

## Quién se encarga de qué

| Carpeta | Contenido | Responsable |
|---|---|---|
| `mobile/` | App móvil (Expo / React Native) | Responsable de la app móvil |
| `smartwatch/` | App Wear OS (Kotlin, proyecto Gradle independiente) | Responsable del smartwatch |
| `mock-server/` | Backend de prueba (Node, sin dependencias) | Compartido |

Haz cambios solo en tu carpeta. Si necesitas cambiar la de otra persona o `mock-server/`, avísale antes.

## Flujo de trabajo con ramas

La rama principal es **`master`**. No subas cambios directo a `master`: trabaja en una rama y abre un Pull Request.

```bash
git checkout master
git pull                                  # traer lo último
git checkout -b fix/reloj-alertas         # una rama por cambio
# ... haz tus cambios y pruébalos ...
git add smartwatch/                       # agrega solo tu carpeta
git commit -m "Corrige la pantalla de alertas del reloj"
git push -u origin fix/reloj-alertas
```

Después, en GitHub, abre un **Pull Request** hacia `master`. Otra persona del equipo lo revisa antes de unirlo.

### Nombres de rama

- `fix/...` para arreglos (`fix/reloj-alertas`)
- `feat/...` para funciones nuevas (`feat/reloj-login`)
- `docs/...` para documentación

### Mensajes de commit

En español, en presente y explicando qué cambia. Ejemplo: "Agrega búsqueda por voz en productos".

## Antes de abrir el Pull Request

- **Smartwatch:** compila sin errores. Dentro de `smartwatch/` corre `gradlew assembleDebug` (en Windows, `gradlew.bat assembleDebug`).
- **Móvil:** la app abre con `npx expo start` dentro de `mobile/`, sin errores en pantalla.
- Probaste el cambio en el emulador. Si usaste el backend de prueba, corre `node mock-server/server.js` desde la raíz.
- No subiste archivos generados ni personales (ver la lista de abajo).

## Lo que NO se debe cambiar

Estos valores conectan la app móvil con el reloj. Si cambian, el reloj deja de recibir la sesión del teléfono.

- El `applicationId` / `package`: **`com.mistock.mobile`**, en `smartwatch/app/build.gradle.kts` y en `mobile/app.json`.
- El keystore de firma: **`smartwatch/app/debug.keystore`**. Las dos apps deben firmarse con el mismo.
- Las rutas del Data Layer: `/mistock/v1/session`, `/mistock/v1/ping` y `/mistock/v1/pong`.
- Las rutas y nombres de campos de la API (`/api/v1/...`, `nombre`, `stock_minimo`, `sucursal_id`, etc.). Deben coincidir con la documentación de la API de la web. Si algo no coincide, pregúntale al responsable de la web en lugar de inventar nombres.

## Lo que NO se sube

Ya está en `.gitignore`, pero revisa con `git status` antes de hacer commit.

- `.env` (cada quien tiene el suyo; usa `mobile/.env.example` como base)
- `node_modules/`, `build/`, `.gradle/`, `.idea/`, `local.properties`
- `mobile/android/` y `mobile/ios/` (Expo las genera)
- Logs (`*.log`, `wear_build_log*.txt`)
- Contraseñas, tokens o llaves de producción

## Si usas un asistente de IA

- Dale este archivo y el `README.md` de tu carpeta como contexto.
- Pídele cambios **solo dentro de tu carpeta** y revisa el diff antes de hacer commit (`git diff`).
- No aceptes cambios que toquen la lista de "Lo que NO se debe cambiar" sin hablarlo con el equipo.
- Si el asistente propone actualizar muchas dependencias o versiones de Gradle/Expo de golpe, hazlo en una rama aparte y pruébalo bien.

## Documentación útil

- `README.md` (raíz): estructura y cómo se conectan las apps.
- `mobile/README.md`: instalar y correr la app móvil, incluyendo la prueba en un teléfono Android.
- `smartwatch/README.md` y `smartwatch/docs/`: correr el reloj, rutas de API, requisitos y pruebas.
