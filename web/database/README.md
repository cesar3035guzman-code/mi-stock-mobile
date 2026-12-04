# Base de Datos MongoDB — Mi-Stock (`mi_stock`)

Esta carpeta contiene el respaldo estructurado de la base de datos NoSQL **MongoDB** del sistema Mi-Stock (sin tokens de sesión ni contraseñas de conexión), listo para importarse tanto en **MongoDB local** como en **MongoDB Atlas** (`mi-stock-cluster.1ohzydi.mongodb.net`).

## Contenido

- `mi-stock-seed.json` — Respaldo completo de todas las colecciones de `mi_stock`.
- `collections/*.json` — Cada colección por separado (`productos.json`, `sucursales.json`, `inventario.json`, `transferencias.json`, `ventas.json`, `compras.json`, `usuarios.json`, `auditoria.json`, etc.) lista para **MongoDB Compass**.
- `import-mongo.js` — Script que carga todo en MongoDB y crea los índices únicos (`sku_1`, `barcode_1`, `reference_1`, `email_1`, `api_token_1`, `branch_product_1`).
- `export-mongo.js` — Script para actualizar este respaldo desde tu MongoDB local o Atlas.

## Cómo importar en cualquier PC del equipo

### Opción A — Automática por comando (Recomendada)
Desde la carpeta `web/`:
```powershell
copy .env.example .env    # edita MONGODB_URI si usas Atlas
npm install
npm run db:import
```

### Opción B — Desde MongoDB Compass
1. Conéctate a tu instancia local (`mongodb://127.0.0.1:27017`) o a MongoDB Atlas.
2. Crea la base de datos **`mi_stock`**.
3. En cada colección, haz clic en **Add Data → Import JSON or CSV file** y selecciona el archivo correspondiente de `database/collections/`.

### Opción C — Desde el Panel Administrador Web
Inicia `npm start`, abre `http://localhost:3000`, entra a **⚙️ Configuración SaaS** y usa **⬆ Importar JSON a MongoDB** seleccionando `database/mi-stock-seed.json`.
