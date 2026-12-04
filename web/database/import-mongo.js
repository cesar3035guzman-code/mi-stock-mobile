'use strict';

/**
 * Importa database/mi-stock-seed.json hacia MongoDB (local o MongoDB Atlas)
 * y crea los índices verificados del proyecto Mi-Stock.
 *
 * Uso:
 *   npm run db:import
 */
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { MongoClient } = require('mongodb');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017';
const MONGODB_DB = process.env.MONGODB_DB || 'mi_stock';
const SEED_FILE = path.join(__dirname, 'mi-stock-seed.json');

async function run() {
  if (!fs.existsSync(SEED_FILE)) {
    throw new Error(`No se encontró ${SEED_FILE}`);
  }
  const seed = JSON.parse(fs.readFileSync(SEED_FILE, 'utf8'));
  const client = new MongoClient(MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
  await client.connect();
  const mdb = client.db(MONGODB_DB);

  let total = 0;
  for (const [key, value] of Object.entries(seed)) {
    if (key === 'meta' || key === 'sesiones') continue;
    const col = mdb.collection(key);
    const docs = Array.isArray(value) ? value : value && typeof value === 'object' ? [value] : [];
    await col.deleteMany({});
    if (docs.length) {
      await col.insertMany(docs, { ordered: false });
      total += docs.length;
    }
  }

  const safeIdx = async (col, spec, opts) => {
    try { await mdb.collection(col).createIndex(spec, opts); } catch { /* ignore */ }
  };
  await safeIdx('productos', { codigo: 1 }, { unique: true, sparse: true, name: 'sku_1' });
  await safeIdx('productos', { codigo_barras: 1 }, { unique: true, sparse: true, name: 'barcode_1' });
  await safeIdx('ventas', { folio: 1 }, { unique: true, sparse: true, name: 'reference_1' });
  await safeIdx('usuarios', { correo: 1 }, { unique: true, name: 'email_1' });
  await safeIdx('sesiones', { token: 1 }, { unique: true, sparse: true, name: 'api_token_1' });
  await safeIdx('inventario', { sucursal_id: 1, producto_id: 1 }, { unique: true, name: 'branch_product_1' });

  await client.close();
  console.log(`[db:import] Base de datos "${MONGODB_DB}" restaurada correctamente (${total} documentos e índices creados).`);
}

run().catch((err) => {
  console.error('[db:import] Error:', err.message);
  process.exit(1);
});
