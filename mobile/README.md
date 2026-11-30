# Mi-Stock Mobile 📦

App móvil del sistema de gestión de inventario Mi-Stock, construida con **Expo SDK 54 + React Native 0.81**. Comparte rutas y nombres de campos con la plataforma web (documentación de APIs del equipo) y envía la sesión al smartwatch de `../smartwatch/`.

---

## ⚙️ Requisitos previos

| Herramienta | Versión recomendada |
|-------------|---------------------|
| Node.js     | **20.x LTS**        |
| npm         | 10.x (viene con Node 20) |
| Expo CLI    | global o via npx    |

### Instalar Node 20 con nvm-windows (Windows)
```powershell
# 1. Instala nvm-windows desde:
# https://github.com/coreybutler/nvm-windows/releases
# (descarga nvm-setup.exe)

# 2. Abre PowerShell como Administrador:
nvm install 20
nvm use 20
node --version   # → v20.x.x
```

---

## 🚀 Instalación

```powershell
# Clonar / entrar al proyecto
cd mi-stock-mobile

# LIMPIAR si ya tenías node_modules con errores:
Remove-Item -Recurse -Force node_modules -ErrorAction SilentlyContinue
Remove-Item -Force package-lock.json -ErrorAction SilentlyContinue
npm cache clean --force

# Instalar
npm install

# Correr
npx expo start --clear
```

---

## 📱 Probar en un teléfono Android (con el backend de prueba)

El teléfono y la PC deben estar **en la misma red Wi‑Fi**. Si Windows pregunta por Node.js en el firewall, permite el acceso en **redes privadas**.

```powershell
cd mobile

# 1. Pon la IP actual de tu PC en .env (repítelo si cambias de red)
npm run env:lan

# 2. Terminal 1: backend de prueba (usuario operario@mistock.com / MiPassword123)
npm run mock

# 3. Terminal 2: elige UNA opción
```

| Opción | Comando | Cuándo usarla |
|---|---|---|
| **Expo Go** (rápida) | `npx expo start --lan --clear` y escanea el QR con la app Expo Go (Play Store) | Probar pantallas, login, inventario. La sincronización con el reloj **no** funciona aquí. |
| **Build de desarrollo** (completa) | Activa *Depuración USB* en el teléfono, conéctalo y corre `npm run android` | Probar también la conexión con el smartwatch (incluye el módulo nativo `mistock-wear`). La primera vez tarda varios minutos. |

Comprueba la conexión abriendo en el navegador del teléfono `http://<IP-de-tu-PC>:3000/api/v1/sucursales`: debe responder (un 401 es normal sin sesión).

Otras opciones: `npx expo start --web` (prueba rápida en navegador). iOS solo con Expo Go en iPhone (el simulador requiere Mac).

---

## 📂 Estructura de carpetas

```
mi-stock-mobile/
├── App.js                          # Entry point + Providers
├── app.json                        # Configuración Expo
├── babel.config.js
├── package.json
├── assets/                         # Imágenes, íconos
└── src/
    ├── constants/
    │   ├── theme.js                # Colores, tamaños, sombras
    │   └── api.js                  # URLs y endpoints
    ├── context/
    │   ├── AuthContext.js          # JWT, usuario, sucursal, rol
    │   └── AppContext.js           # Loader global, Toast
    ├── services/
    │   ├── apiClient.js            # Axios con interceptors
    │   ├── authService.js
    │   ├── inventoryService.js
    │   └── branchService.js
    ├── navigation/
    │   └── RootNavigator.js        # Auth / License / App stacks
    ├── screens/
    │   ├── LoginScreen.js
    │   ├── LicenseCheckScreen.js
    │   ├── BranchSelectionScreen.js
    │   ├── HomeScreen.js
    │   ├── ScanProductScreen.js    # expo-camera (CameraView)
    │   ├── ProductDetailScreen.js
    │   ├── RegisterMovementScreen.js
    │   ├── AlertsScreen.js
    │   └── HistoryScreen.js
    └── components/
        ├── AppButton.js
        ├── AppInput.js
        ├── GlobalLoader.js
        └── Toast.js
```

---

## 🔧 Variables de entorno / Configuración

Copia `.env.example` como `.env` y pon `EXPO_PUBLIC_API_BASE_URL` (ver abajo), o edita el valor por defecto en `src/constants/api.js`:

```js
// Producción
export const API_BASE_URL = 'https://api.mi-stock.com/api/v1';

// Desarrollo local (usa tu IP local, no localhost)
export const API_BASE_URL = 'http://192.168.1.X:8000/api/v1';
```

---

## 📦 Dependencias clave

| Librería | Uso |
|----------|-----|
| `expo ~52` | Framework base |
| `expo-camera ~16` | Escaneo de barcode/QR (CameraView) |
| `expo-secure-store` | Guardar JWT de forma segura |
| `expo-notifications` | Notificaciones push |
| `@react-navigation/native-stack` | Navegación |
| `axios` | Cliente HTTP |
| `@expo/vector-icons` | Íconos (Ionicons) |

---

## ❌ Librerías que NO usar (incompatibles con Expo)

- ~~`react-native-barcode-scanner-google`~~ → usar `expo-camera` (CameraView con `onBarcodeScanned`)
- ~~`react-native-camera`~~ → deprecada

---

## 🔐 Flujo de autenticación

```
Login → JWT guardado en SecureStore
     → LicenseCheck (verifica con API)
     → BranchSelection (elige sucursal)
     → Home (operaciones de inventario)
```

El `RootNavigator` maneja la navegación automáticamente según el estado:
- `!isAuthenticated` → LoginStack
- `isAuthenticated && !hasBranch` → LicenseStack
- `isAuthenticated && hasBranch` → AppStack
