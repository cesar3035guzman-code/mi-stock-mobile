/*
 * Backend simulado de Mi-Stock para pruebas (sin dependencias, solo Node >= 18).
 * Implementa el subconjunto de la "Documentación técnica de las APIs REST del sistema Mi-Stock"
 * que usan la app móvil y el smartwatch.
 *
 *   node mock-server/server.js            -> http://0.0.0.0:3000/api/v1   (desde la raíz)
 *   npm run mock                          (desde mobile/)
 *   PORT=4000 node mock-server/server.js
 *
 * Usuario de prueba:  operario@mistock.com / MiPassword123
 * Los datos viven en memoria: se reinician al reiniciar el servidor.
 */
const http = require('http');
const crypto = require('crypto');

const PORT = Number(process.env.PORT || 3000);
const BASE = '/api/v1';

// ---------------------------------------------------------------- datos ---
const oid = () => crypto.randomBytes(12).toString('hex');
const now = () => new Date().toISOString();

const EMPRESA_ID = 'e00000000000000000000001';
const sucursales = [
  { _id: 's00000000000000000000001', empresa_id: EMPRESA_ID, nombre: 'Sucursal Centro', codigo: 'SUC-001', direccion: 'Av. Juárez 123, Centro, Guadalajara', estado: true },
  { _id: 's00000000000000000000002', empresa_id: EMPRESA_ID, nombre: 'Sucursal Norte', codigo: 'SUC-002', direccion: 'Blvd. Norte 456, Zapopan', estado: true },
];

const usuarios = [
  {
    _id: 'u00000000000000000000001', nombre: 'Juan', apellidos: 'Pérez López',
    correo: 'operario@mistock.com', password: 'MiPassword123',
    empresa_id: EMPRESA_ID, sucursal_id: sucursales[0]._id, rol: 'operario', estado: true,
  },
];

const categorias = [
  { _id: 'c00000000000000000000001', nombre: 'Electrónica' },
  { _id: 'c00000000000000000000002', nombre: 'Papelería' },
];

const productos = [
  { _id: 'p00000000000000000000001', nombre: 'Teclado inalámbrico', codigo: 'TEC-001', codigo_barras: '7501234567890', precio_venta: 450, costo: 300, unidad_medida: 'Pieza', stock_minimo: 5, categoria_id: categorias[0]._id, descripcion: 'Teclado inalámbrico USB' },
  { _id: 'p00000000000000000000002', nombre: 'Mouse inalámbrico', codigo: 'MOU-001', codigo_barras: '7501234567891', precio_venta: 180, costo: 110, unidad_medida: 'Pieza', stock_minimo: 5, categoria_id: categorias[0]._id, descripcion: 'Mouse óptico 2.4 GHz' },
  { _id: 'p00000000000000000000003', nombre: 'Cable HDMI 2 m', codigo: 'HDM-002', codigo_barras: '7501234567892', precio_venta: 120, costo: 60, unidad_medida: 'Pieza', stock_minimo: 10, categoria_id: categorias[0]._id, descripcion: 'HDMI 2.0' },
  { _id: 'p00000000000000000000004', nombre: 'Cuaderno profesional', codigo: 'CUA-100', codigo_barras: '7501234567893', precio_venta: 45, costo: 25, unidad_medida: 'Pieza', stock_minimo: 20, categoria_id: categorias[1]._id, descripcion: '100 hojas raya' },
  { _id: 'p00000000000000000000005', nombre: 'Bolígrafo azul (caja)', codigo: 'BOL-012', codigo_barras: '7501234567894', precio_venta: 60, costo: 35, unidad_medida: 'Caja', stock_minimo: 8, categoria_id: categorias[1]._id, descripcion: 'Caja con 12 piezas' },
];

// inventario: una fila por producto y sucursal
const inventario = [];
const seedStock = { p00000000000000000000001: [12, 30], p00000000000000000000002: [3, 15], p00000000000000000000003: [25, 4], p00000000000000000000004: [40, 18], p00000000000000000000005: [6, 22] };
for (const p of productos) {
  sucursales.forEach((s, i) => inventario.push({
    _id: oid(), empresa_id: EMPRESA_ID, sucursal_id: s._id, producto_id: p._id,
    existencia: seedStock[p._id][i], cantidad_reservada: 0,
    ubicacion: `Pasillo A${i + 1} · Estante 0${productos.indexOf(p) + 1}`, fecha_actualizacion: now(),
  }));
}

const movimientos = [];
const notificaciones = [];
const tokens = new Map(); // token -> usuario_id
const idempotencia = new Map(); // Idempotency-Key -> respuesta ya enviada

// ------------------------------------------------------------- helpers ---
const send = (res, status, body) => {
  const payload = body === undefined ? '' : JSON.stringify(body);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, Idempotency-Key',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
  });
  res.end(payload);
};

const readBody = (req) => new Promise((resolve) => {
  let raw = '';
  req.on('data', (c) => { raw += c; });
  req.on('end', () => {
    if (!raw) return resolve({});
    try { resolve(JSON.parse(raw)); } catch { resolve(null); }
  });
});

const stockDe = (productoId, sucursalId) =>
  inventario.find((i) => i.producto_id === productoId && i.sucursal_id === sucursalId);

const conStock = (p, sucursalId) => {
  const inv = sucursalId ? stockDe(p._id, sucursalId) : null;
  const categoria = categorias.find((c) => c._id === p.categoria_id);
  return {
    ...p,
    categoria: categoria ? categoria.nombre : null,
    stock: inv ? inv.existencia : inventario.filter((i) => i.producto_id === p._id).reduce((a, i) => a + i.existencia, 0),
    ubicacion: inv ? inv.ubicacion : null,
  };
};

const coincide = (p, q) => {
  if (!q) return true;
  const t = q.toLowerCase();
  return [p.nombre, p.codigo, p.codigo_barras].some((v) => String(v || '').toLowerCase().includes(t));
};

const mensajeStock = (p, existencia) =>
  `${p.nombre} tiene ${existencia} ${p.unidad_medida.toLowerCase()}(s); mínimo ${p.stock_minimo}.`;

const alertaPendiente = (usuarioId, productoId, sucursalId) => notificaciones.find((n) => !n.leida
  && n.usuario_id === usuarioId && n.referencia_id === productoId && n.sucursal_id === sucursalId);

// Una sola alerta pendiente por producto y sucursal: si ya hay una sin leer, se actualiza.
const generarAlertaSiBajo = (usuario, inv) => {
  const p = productos.find((x) => x._id === inv.producto_id);
  if (!p || inv.existencia > p.stock_minimo) return;
  const pendiente = alertaPendiente(usuario._id, p._id, inv.sucursal_id);
  if (pendiente) {
    pendiente.existencia = inv.existencia;
    pendiente.mensaje = mensajeStock(p, inv.existencia);
    return;
  }
  notificaciones.unshift({
    _id: oid(), empresa_id: EMPRESA_ID, usuario_id: usuario._id, tipo: 'inventario',
    titulo: 'Stock bajo',
    mensaje: mensajeStock(p, inv.existencia),
    referencia_id: p._id, producto_nombre: p.nombre, existencia: inv.existencia, stock_minimo: p.stock_minimo,
    sucursal_id: inv.sucursal_id, ruta: '/inventario/productos', leida: false, fecha_creacion: now(),
  });
};

// Si una entrada deja el producto arriba del mínimo, su alerta pendiente se da por resuelta.
const resolverAlertaSiRepuesto = (usuario, inv) => {
  const p = productos.find((x) => x._id === inv.producto_id);
  if (!p || inv.existencia <= p.stock_minimo) return;
  const pendiente = alertaPendiente(usuario._id, p._id, inv.sucursal_id);
  if (pendiente) pendiente.leida = true;
};

/** La alerta se entrega con la existencia de este momento, no la de cuando se creó. */
const conExistenciaActual = (n) => {
  const p = productos.find((x) => x._id === n.referencia_id);
  const inv = p && n.sucursal_id ? stockDe(p._id, n.sucursal_id) : null;
  return inv ? { ...n, existencia: inv.existencia, mensaje: mensajeStock(p, inv.existencia) } : n;
};

// Notificaciones iniciales para los productos que ya están bajos.
inventario.forEach((inv) => generarAlertaSiBajo(usuarios[0], inv));

const errorValidacion = (res, errores) => send(res, 422, { mensaje: 'Error de validación', errores });

// --------------------------------------------------------------- rutas ---
async function registrarMovimiento(req, res, usuario, tipo) {
  const key = req.headers['idempotency-key'];
  if (key && idempotencia.has(key)) return send(res, 201, idempotencia.get(key));

  const body = await readBody(req);
  if (body === null) return send(res, 400, { mensaje: 'JSON inválido' });
  const errores = {};
  const producto = productos.find((p) => p._id === body.producto_id);
  const sucursal = sucursales.find((s) => s._id === body.sucursal_id);
  const cantidad = Number(body.cantidad);
  if (!producto) errores.producto_id = ['El producto no existe'];
  if (!sucursal) errores.sucursal_id = ['La sucursal no existe'];
  if (!Number.isFinite(cantidad) || cantidad <= 0) errores.cantidad = ['La cantidad debe ser mayor a 0'];
  if (Object.keys(errores).length) return errorValidacion(res, errores);

  const inv = stockDe(producto._id, sucursal._id);
  const anterior = inv.existencia;
  if (tipo === 'salida' && cantidad > anterior) {
    return send(res, 409, { mensaje: `Existencia insuficiente: hay ${anterior} y se intentó retirar ${cantidad}.` });
  }
  inv.existencia = tipo === 'entrada' ? anterior + cantidad : anterior - cantidad;
  inv.fecha_actualizacion = now();

  const mov = {
    _id: oid(), empresa_id: EMPRESA_ID, sucursal_id: sucursal._id, producto_id: producto._id,
    producto_nombre: producto.nombre, usuario_id: usuario._id, usuario_nombre: `${usuario.nombre} ${usuario.apellidos}`,
    tipo, cantidad, motivo: body.motivo || (tipo === 'entrada' ? 'Entrada de mercancía' : 'Salida de mercancía'),
    observaciones: body.observaciones || null, origen: body.origen || null, fecha: now(),
    stock_anterior: anterior, stock_actual: inv.existencia,
  };
  movimientos.unshift(mov);
  if (tipo === 'salida') generarAlertaSiBajo(usuario, inv);
  else resolverAlertaSiRepuesto(usuario, inv);

  const respuesta = { mensaje: `${tipo === 'entrada' ? 'Entrada' : 'Salida'} de inventario registrada correctamente`, movimiento: mov };
  if (key) idempotencia.set(key, respuesta);
  console.log(`  -> ${tipo} ${cantidad} x ${producto.nombre} @ ${sucursal.nombre}: ${anterior} -> ${inv.existencia}${body.origen ? ` (${body.origen})` : ''}`);
  return send(res, 201, respuesta);
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const path = url.pathname.replace(/\/+$/, '');
  const q = url.searchParams;
  console.log(`${new Date().toLocaleTimeString()} ${req.method} ${url.pathname}${url.search}`);

  if (req.method === 'OPTIONS') return send(res, 204);
  if (!path.startsWith(BASE)) return send(res, 404, { mensaje: 'Recurso no encontrado' });
  const route = path.slice(BASE.length) || '/';
  const m = (re) => route.match(re);

  // ---- públicas
  if (req.method === 'POST' && route === '/auth/login') {
    const body = await readBody(req);
    if (!body || !body.correo || !body.password) {
      return errorValidacion(res, { correo: ['El correo es obligatorio'], password: ['La contraseña es obligatoria'] });
    }
    const u = usuarios.find((x) => x.correo.toLowerCase() === String(body.correo).toLowerCase() && x.password === body.password);
    if (!u) return send(res, 401, { mensaje: 'Correo o contraseña incorrectos' });
    const token = crypto.randomBytes(24).toString('hex');
    tokens.set(token, u._id);
    const { password, ...usuario } = u;
    return send(res, 200, { mensaje: 'Inicio de sesión exitoso', usuario: { ...usuario, id: u._id }, token });
  }
  if (req.method === 'POST' && route === '/auth/recuperar-password') {
    return send(res, 200, { mensaje: 'Si el correo está registrado, recibirás instrucciones.' });
  }

  // ---- autenticadas
  const auth = req.headers.authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : null;
  const usuario = token && usuarios.find((u) => u._id === tokens.get(token));
  if (!usuario) return send(res, 401, { mensaje: 'Usuario no autenticado' });

  if (req.method === 'POST' && route === '/auth/logout') {
    tokens.delete(token);
    return send(res, 200, { mensaje: 'Sesión cerrada correctamente' });
  }
  if (req.method === 'GET' && route === '/auth/perfil') {
    const { password, ...perfil } = usuario;
    return send(res, 200, { mensaje: 'Perfil consultado', usuario: { ...perfil, id: usuario._id } });
  }

  if (req.method === 'GET' && route === '/sucursales') {
    return send(res, 200, { mensaje: 'Sucursales consultadas correctamente', sucursales: sucursales.filter((s) => s.empresa_id === usuario.empresa_id) });
  }

  // productos
  if (req.method === 'GET' && (route === '/productos' || route === '/productos/buscar')) {
    const sucursalId = q.get('sucursal_id');
    const barcode = q.get('codigo_barras');
    const texto = q.get('q') || q.get('nombre') || q.get('codigo');
    let lista = productos.filter((p) => coincide(p, texto));
    if (barcode) lista = lista.filter((p) => p.codigo_barras === barcode);
    const limite = Number(q.get('limite') || 50);
    return send(res, 200, { mensaje: 'Productos consultados correctamente', productos: lista.slice(0, limite).map((p) => conStock(p, sucursalId)) });
  }
  let match = m(/^\/productos\/([^/]+)$/);
  if (req.method === 'GET' && match) {
    const p = productos.find((x) => x._id === match[1]);
    if (!p) return send(res, 404, { mensaje: 'Producto no encontrado' });
    return send(res, 200, { mensaje: 'Producto consultado', producto: conStock(p, q.get('sucursal_id')) });
  }

  // inventario
  if (req.method === 'GET' && route === '/inventario') {
    const sucursalId = q.get('sucursal_id');
    const lista = inventario
      .filter((i) => !sucursalId || i.sucursal_id === sucursalId)
      .map((i) => {
        const p = productos.find((x) => x._id === i.producto_id);
        return { ...i, producto_nombre: p.nombre, codigo: p.codigo, stock_minimo: p.stock_minimo };
      });
    return send(res, 200, { mensaje: 'Inventario consultado', inventario: lista });
  }
  if (req.method === 'POST' && route === '/inventario/entradas') return registrarMovimiento(req, res, usuario, 'entrada');
  if (req.method === 'POST' && route === '/inventario/salidas') return registrarMovimiento(req, res, usuario, 'salida');
  if (req.method === 'GET' && route === '/inventario/movimientos') {
    const sucursalId = q.get('sucursal_id');
    const productoId = q.get('producto_id');
    const tipo = q.get('tipo');
    const lista = movimientos.filter((x) => (!sucursalId || x.sucursal_id === sucursalId)
      && (!productoId || x.producto_id === productoId) && (!tipo || x.tipo === tipo));
    return send(res, 200, { mensaje: 'Movimientos consultados', movimientos: lista.slice(0, Number(q.get('limite') || 50)) });
  }
  match = m(/^\/inventario\/kardex\/([^/]+)$/);
  if (req.method === 'GET' && match) {
    return send(res, 200, { mensaje: 'Kardex consultado', movimientos: movimientos.filter((x) => x.producto_id === match[1]) });
  }
  match = m(/^\/inventario\/([^/]+)$/);
  if (req.method === 'GET' && match) {
    const inv = stockDe(match[1], q.get('sucursal_id') || usuario.sucursal_id);
    if (!inv) return send(res, 404, { mensaje: 'Recurso no encontrado' });
    return send(res, 200, { mensaje: 'Existencias consultadas', inventario: inv });
  }

  // notificaciones
  if (req.method === 'GET' && (route === '/notificaciones' || route === '/notificaciones/no-leidas')) {
    const sucursalId = q.get('sucursal_id');
    const lista = notificaciones.filter((n) => n.usuario_id === usuario._id
      && (route.endsWith('no-leidas') ? !n.leida : true)
      && (!sucursalId || !n.sucursal_id || n.sucursal_id === sucursalId));
    return send(res, 200, { mensaje: 'Notificaciones consultadas', notificaciones: lista.map(conExistenciaActual) });
  }
  if (req.method === 'PATCH' && route === '/notificaciones/leer-todas') {
    notificaciones.filter((n) => n.usuario_id === usuario._id).forEach((n) => { n.leida = true; });
    return send(res, 200, { mensaje: 'Notificaciones marcadas como leídas' });
  }
  match = m(/^\/notificaciones\/([^/]+)\/leer$/);
  if (req.method === 'PATCH' && match) {
    const n = notificaciones.find((x) => x._id === match[1] && x.usuario_id === usuario._id);
    if (!n) return send(res, 404, { mensaje: 'Notificación no encontrada' });
    n.leida = true;
    return send(res, 200, { mensaje: 'Notificación marcada como leída', notificacion: n });
  }

  return send(res, 404, { mensaje: 'Recurso no encontrado' });
});

server.listen(PORT, '0.0.0.0', () => {
  const ips = Object.values(require('os').networkInterfaces()).flat()
    .filter((i) => i && i.family === 'IPv4' && !i.internal).map((i) => i.address);
  console.log(`Mi-Stock mock API escuchando en el puerto ${PORT}`);
  console.log(`  Emulador Android : http://10.0.2.2:${PORT}${BASE}`);
  ips.forEach((ip) => console.log(`  Red local (LAN)  : http://${ip}:${PORT}${BASE}`));
  console.log('  Usuario: operario@mistock.com  /  MiPassword123');
});
