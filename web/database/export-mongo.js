'use strict';

/**
 * Exporta todas las colecciones actuales de MongoDB (base mi_stock) a:
 *   - database/mi-stock-seed.json       (respaldo completo para npm run db:import y panel Web)
 *   - database/collections/<col>.json   (archivos individuales importables directo en MongoDB Compass)
 *
 * Omite la colección `sesiones` para no subir tokens activos a GitHub.
 */
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { MongoClient } = require('mongodb');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017';
const MONGODB_DB = process.env.MONGODB_DB || 'mi_stock';

const OUT_DIR = __dirname;
const COL_DIR = path.join(OUT_DIR, 'collections');

const SKIP = new Set(['sesiones']);

async function run() {
  const client = new MongoClient(MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
  await client.connect();
  const mdb = client.db(MONGODB_DB);

  if (!fs.existsSync(COL_DIR)) fs.mkdirSync(COL_DIR, { recursive: true });

  const collections = await mdb.listCollections().toArray();
  const full = {
    meta: {
      database: MONGODB_DB,
      exported_at: new Date().toISOString(),
      note: 'Respaldo oficial de Mi-Stock (sin tokens de sesión). Importable con `npm run db:import` o MongoDB Compass.',
    },
  };

  let totalDocs = 0;
  for (const info of collections.sort((a, b) => a.name.localeCompare(b.name))) {
    const name = info.name;
    if (SKIP.has(name)) continue;
    const docs = await mdb.collection(name).find({}).toArray();
    totalDocs += docs.length;

    if (name === 'configuracion') {
      full[name] = docs[0] || {};
    } else {
      full[name] = docs;
    }

    fs.writeFileSync(path.join(COL_DIR, `${name}.json`), JSON.stringify(docs, null, 2), 'utf8');
  }

  fs.writeFileSync(path.join(OUT_DIR, 'mi-stock-seed.json'), JSON.stringify(full, null, 2), 'utf8');
  await client.close();

  console.log(`[db:export] Exportados ${totalDocs} documentos de ${MONGODB_DB} a database/mi-stock-seed.json y database/collections/`);
}

run().catch((err) => {
  console.error('[db:export] Error:', err.message);
  process.exit(1);
});
