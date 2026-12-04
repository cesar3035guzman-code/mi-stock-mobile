'use strict';

require('dotenv').config();
const http = require('http');
const fs = require('fs');
const path = require('path');
const { initDb, getMongoStatus } = require('./src/db');
const { handleApi, getLocalIps } = require('./src/router');

const PORT = Number(process.env.PORT || 3000);
const DIST_DIR = path.join(__dirname, 'dist');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

function serveStatic(req, res, pathname) {
  let reqPath = pathname === '/' ? '/index.html' : pathname;
  reqPath = decodeURIComponent(reqPath).replace(/\0/g, '');
  const fullPath = path.normalize(path.join(DIST_DIR, reqPath));
  if (!fullPath.startsWith(DIST_DIR)) {
    res.writeHead(403);
    return res.end('Forbidden');
  }

  fs.stat(fullPath, (err, stat) => {
    const target = !err && stat.isFile() ? fullPath : path.join(DIST_DIR, 'index.html');
    const ext = path.extname(target).toLowerCase();
    fs.readFile(target, (readErr, data) => {
      if (readErr) {
        res.writeHead(503, { 'Content-Type': 'text/plain; charset=utf-8' });
        return res.end('Frontend Vue 3 no compilado. Ejecuta: npm run build');
      }
      res.writeHead(200, {
        'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
        'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=31536000, immutable',
      });
      res.end(data);
    });
  });
}

async function start() {
  await initDb();
  const mongo = await getMongoStatus();

  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);

    if (url.pathname.startsWith('/api/v1')) {
      const ts = new Date().toLocaleTimeString('es-MX');
      console.log(`[API ${ts}] ${req.method} ${url.pathname}${url.search}`);
      try {
        await handleApi(req, res, url, PORT);
      } catch (err) {
        console.error('[API ERROR]', err);
        if (!res.headersSent) {
          res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*' });
          res.end(JSON.stringify({ mensaje: 'Error interno del servidor' }));
        }
      }
      return;
    }

    serveStatic(req, res, url.pathname);
  });

  server.listen(PORT, '0.0.0.0', () => {
    const ips = getLocalIps();
    console.log('');
    console.log('===================================================================');
    console.log('  MI-STOCK — Plataforma Web Principal (Vue 3) + MongoDB + API v1');
    console.log('  Almacén Interconectado entre Sucursales · Grupo Lazarus UTZMG');
    console.log('===================================================================');
    console.log(`  Base de Datos    : ${mongo.engine} (${mongo.uri}/${mongo.db_name})`);
    console.log(`  App Móvil/Reloj  : 100% compatible con gio123789/mi-stock-mobile`);
    console.log(`  Web App (Vue 3)  : http://localhost:${PORT}`);
    console.log(`  API Base (Local) : http://localhost:${PORT}/api/v1`);
    console.log(`  Emulador Android : http://10.0.2.2:${PORT}/api/v1`);
    ips.forEach((ip) => {
      console.log(`  Red Local (LAN)  : http://${ip}:${PORT}/api/v1  (App Móvil & Smartwatch)`);
    });
    console.log('-------------------------------------------------------------------');
    console.log('  Repo Móvil       : https://github.com/gio123789/mi-stock-mobile');
    console.log('  Admin Web        : admin@mistock.com     / Admin123');
    console.log('  Operario Móvil   : operario@mistock.com  / MiPassword123');
    console.log('  Encargado Norte  : encargado@mistock.com / MiPassword123');
    console.log('===================================================================');
    console.log('');
  });
}

start().catch((err) => {
  console.error('Error crítico al iniciar Mi-Stock:', err);
  process.exit(1);
});
