// src/services/normalizers.js
// El backend (MongoDB) responde con los nombres de campo de la documentación
// (nombre, codigo, stock_minimo, tipo, cantidad...). Las pantallas usan nombres
// cortos en inglés; aquí se traducen en un solo lugar.

const first = (...values) => values.find((v) => v !== undefined && v !== null && v !== '');

const idOf = (value) => {
  if (value && typeof value === 'object') return first(value._id, value.id);
  return value;
};

/** Devuelve el arreglo de una respuesta: [..], {data:[..]}, {productos:[..]}, etc. */
export const extractList = (body, ...keys) => {
  if (Array.isArray(body)) return body;
  if (!body || typeof body !== 'object') return [];
  for (const key of [...keys, 'data', 'items', 'results']) {
    const value = body[key];
    if (Array.isArray(value)) return value;
    if (value && typeof value === 'object' && Array.isArray(value.data)) return value.data;
  }
  const anyArray = Object.values(body).find(Array.isArray);
  return anyArray || [];
};

/** Devuelve el objeto de una respuesta: {producto:{..}}, {data:{..}} o el propio objeto. */
export const extractItem = (body, ...keys) => {
  if (!body || typeof body !== 'object') return null;
  for (const key of [...keys, 'data']) {
    if (body[key] && typeof body[key] === 'object' && !Array.isArray(body[key])) return body[key];
  }
  return body;
};

const formatDate = (value) => {
  if (!value) return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleString('es-MX', { dateStyle: 'short', timeStyle: 'short' });
};

export const normalizeUser = (u = {}) => ({
  id: first(u._id, u.id),
  name: [first(u.nombre, u.name), u.apellidos].filter(Boolean).join(' ') || u.correo || u.email,
  email: first(u.correo, u.email),
  role: first(u.rol?.nombre, u.rol, u.role, 'operario'),
  companyId: idOf(u.empresa_id),
  branchId: idOf(u.sucursal_id),
});

export const normalizeBranch = (s = {}) => ({
  id: first(s._id, s.id),
  name: first(s.nombre, s.name, 'Sucursal'),
  code: first(s.codigo, s.code),
  address: first(s.direccion, s.address),
  products_count: s.products_count,
  active: s.estado !== false,
});

export const normalizeProduct = (p = {}) => {
  const ubicacion = first(p.ubicacion, p.location);
  return {
    id: first(p._id, p.id, idOf(p.producto_id)),
    name: first(p.nombre, p.name, p.producto_nombre, p.producto_id?.nombre),
    sku: first(p.codigo, p.sku),
    barcode: first(p.codigo_barras, p.barcode),
    stock: first(p.stock, p.existencia, p.current_stock),
    min_stock: first(p.stock_minimo, p.min_stock),
    price: first(p.precio_venta, p.precio, p.price),
    category: first(p.categoria?.nombre, typeof p.categoria === 'string' ? p.categoria : null, p.category),
    unit: first(p.unidad_medida, p.unit),
    description: first(p.descripcion, p.description),
    location: ubicacion && typeof ubicacion === 'object' ? ubicacion : null,
    location_text: typeof ubicacion === 'string' ? ubicacion : null,
  };
};

export const normalizeMovement = (m = {}) => ({
  id: first(m._id, m.id),
  product_id: idOf(m.producto_id),
  product_name: first(m.producto_nombre, m.producto_id?.nombre, m.product_name, 'Producto'),
  type: first(m.tipo, m.type),
  quantity: first(m.cantidad, m.quantity),
  notes: first(m.observaciones, m.motivo, m.notes),
  user_name: first(m.usuario_nombre, m.usuario_id?.nombre, m.user_name),
  created_at: formatDate(first(m.fecha, m.created_at)),
  stock_after: m.stock_actual,
});

export const normalizeAlert = (n = {}) => ({
  id: first(n._id, n.id),
  product_id: first(idOf(n.referencia_id), n.product_id),
  product_name: first(n.producto_nombre, n.product_name, n.titulo),
  title: first(n.titulo, n.title),
  message: first(n.mensaje, n.message),
  current_stock: first(n.existencia, n.current_stock),
  min_stock: first(n.stock_minimo, n.min_stock),
  read: !!first(n.leida, n.read),
  created_at: formatDate(first(n.fecha_creacion, n.created_at)),
});
