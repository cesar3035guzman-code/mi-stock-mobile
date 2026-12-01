/* =========================================
   MI-STOCK — API REST
   Rutas alineadas con la "Documentación técnica de las APIs REST del sistema Mi-Stock"
   (sección 6.1: /api/v1/<recurso>). Son las mismas que usaba la app Expo
   (src/constants/api.js) y las que usa el smartwatch (ApiRoutes.kt): si cambian,
   cámbialas en ambos lados.
   ========================================= */
(function () {
  'use strict';

  const ENDPOINTS = {
    // 8.1 Autenticación
    LOGIN: '/auth/login',
    LOGOUT: '/auth/logout',
    PROFILE: '/auth/perfil',
    RECOVER_PASSWORD: '/auth/recuperar-password',

    // 8.3 Sucursales
    BRANCHES: '/sucursales',
    BRANCH_BY_ID: (id) => `/sucursales/${encodeURIComponent(id)}`,

    // 8.8 Productos
    PRODUCTS: '/productos',
    PRODUCT_SEARCH: '/productos/buscar',
    PRODUCT_BY_ID: (id) => `/productos/${encodeURIComponent(id)}`,

    // 8.9 Inventario
    INVENTORY: '/inventario',
    PRODUCT_STOCK: (productId) => `/inventario/${encodeURIComponent(productId)}`,
    INVENTORY_ENTRY: '/inventario/entradas',
    INVENTORY_EXIT: '/inventario/salidas',
    MOVEMENTS: '/inventario/movimientos',
    KARDEX: (productId) => `/inventario/kardex/${encodeURIComponent(productId)}`,

    // 8.14 Notificaciones (alertas de stock bajo)
    NOTIFICATIONS: '/notificaciones',
    NOTIFICATIONS_UNREAD: '/notificaciones/no-leidas',
    NOTIFICATION_READ: (id) => `/notificaciones/${encodeURIComponent(id)}/leer`,
    NOTIFICATIONS_READ_ALL: '/notificaciones/leer-todas',
  };

  // Nombres de parámetros de consulta. Si el backend real usa otros, cámbialos aquí
  // (y en smartwatch/app/.../ApiRoutes.kt para el reloj).
  const QUERY = {
    BRANCH: 'sucursal_id',
    SEARCH: 'q',
    BARCODE: 'codigo_barras',
    PRODUCT: 'producto_id',
    LIMIT: 'limite',
  };

  // ------------------------------------------------------------------ cliente HTTP
  let unauthorizedHandler = null;

  const cleanQuery = (query) => {
    const out = {};
    Object.entries(query || {}).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') out[k] = String(v);
    });
    return out;
  };

  const uuid = () => (window.crypto && crypto.randomUUID
    ? crypto.randomUUID()
    : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
      const r = Math.random() * 16 | 0;
      return (c === 'x' ? r : (r & 0x3 | 0x8)).toString(16);
    }));

  /** Manejo de errores igual que el interceptor de axios de la app Expo (códigos de la sección 6.4). */
  async function http(method, path, { query, body, headers, auth = true } = {}) {
    let res;
    try {
      res = await window.Bridge.request({
        method,
        path,
        query: cleanQuery(query),
        body: body === undefined ? null : JSON.stringify(body),
        headers: headers || {},
        auth,
      });
    } catch (e) {
      const url = window.Bridge.getConfig().apiBaseUrl;
      throw { type: 'NETWORK_ERROR', message: `No se pudo conectar con ${url}. Revisa la URL y tu red.` };
    }

    let data = null;
    try { data = res.body ? JSON.parse(res.body) : null; } catch (e) { data = res.body; }
    const status = res.status;
    if (status >= 200 && status < 300) return data;

    const message = (data && (data.mensaje || data.message)) || `Error HTTP ${status}`;
    if (status === 401) {
      // No cerrar sesión por un login fallido; solo por token vencido.
      if (!path.includes(ENDPOINTS.LOGIN) && unauthorizedHandler) unauthorizedHandler();
      throw { type: 'UNAUTHORIZED', message };
    }
    if (status === 403) throw { type: 'FORBIDDEN', message: (data && data.mensaje) || 'Sin permisos para esta acción' };
    if (status === 404) throw { type: 'NOT_FOUND', message: (data && data.mensaje) || 'Recurso no encontrado' };
    if (status === 409) throw { type: 'CONFLICT', message };
    if (status === 400 || status === 422) {
      const errors = data && (data.errores || data.errors);
      const firstError = errors && Object.values(errors).flat()[0];
      throw { type: 'VALIDATION', errors, message: firstError || message };
    }
    if (status >= 500) throw { type: 'SERVER_ERROR', message: 'Error del servidor, intenta más tarde' };
    throw { type: 'HTTP_ERROR', message };
  }

  // ------------------------------------------------------------------ normalizadores
  // El backend (MongoDB) responde con los nombres de campo de la documentación
  // (nombre, codigo, stock_minimo, tipo, cantidad...). Las pantallas usan nombres
  // cortos en inglés; aquí se traducen en un solo lugar (igual que normalizers.js de Expo).

  const first = (...values) => values.find((v) => v !== undefined && v !== null && v !== '');

  const idOf = (value) => {
    if (value && typeof value === 'object') return first(value._id, value.id);
    return value;
  };

  /** Devuelve el arreglo de una respuesta: [..], {data:[..]}, {productos:[..]}, etc. */
  const extractList = (body, ...keys) => {
    if (Array.isArray(body)) return body;
    if (!body || typeof body !== 'object') return [];
    for (const key of [...keys, 'data', 'items', 'results']) {
      const value = body[key];
      if (Array.isArray(value)) return value;
      if (value && typeof value === 'object' && Array.isArray(value.data)) return value.data;
    }
    return Object.values(body).find(Array.isArray) || [];
  };

  /** Devuelve el objeto de una respuesta: {producto:{..}}, {data:{..}} o el propio objeto. */
  const extractItem = (body, ...keys) => {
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

  const num = (value) => {
    if (value === undefined || value === null || value === '') return null;
    const n = Number(value);
    return Number.isFinite(n) ? n : null;
  };

  const normalizeUser = (u = {}) => ({
    id: first(u._id, u.id),
    name: [first(u.nombre, u.name), u.apellidos].filter(Boolean).join(' ') || u.correo || u.email,
    email: first(u.correo, u.email),
    role: first(u.rol && u.rol.nombre, u.rol, u.role, 'operario'),
    companyId: idOf(u.empresa_id),
    branchId: idOf(u.sucursal_id),
  });

  const normalizeBranch = (s = {}) => ({
    id: first(s._id, s.id),
    name: first(s.nombre, s.name, 'Sucursal'),
    code: first(s.codigo, s.code),
    address: first(s.direccion, s.address),
    products_count: s.products_count,
    active: s.estado !== false,
  });

  const normalizeProduct = (p = {}) => {
    const ubicacion = first(p.ubicacion, p.location);
    return {
      id: first(p._id, p.id, idOf(p.producto_id)),
      name: first(p.nombre, p.name, p.producto_nombre, p.producto_id && p.producto_id.nombre),
      sku: first(p.codigo, p.sku),
      barcode: first(p.codigo_barras, p.barcode),
      stock: num(first(p.stock, p.existencia, p.current_stock)),
      min_stock: num(first(p.stock_minimo, p.min_stock)),
      price: num(first(p.precio_venta, p.precio, p.price)),
      category: first(p.categoria && p.categoria.nombre, typeof p.categoria === 'string' ? p.categoria : null, p.category),
      unit: first(p.unidad_medida, p.unit),
      description: first(p.descripcion, p.description),
      location: ubicacion && typeof ubicacion === 'object' ? ubicacion : null,
      location_text: typeof ubicacion === 'string' ? ubicacion : null,
    };
  };

  const normalizeMovement = (m = {}) => ({
    id: first(m._id, m.id),
    product_id: idOf(m.producto_id),
    product_name: first(m.producto_nombre, m.producto_id && m.producto_id.nombre, m.product_name, 'Producto'),
    type: first(m.tipo, m.type),
    quantity: first(m.cantidad, m.quantity),
    notes: first(m.observaciones, m.motivo, m.notes),
    user_name: first(m.usuario_nombre, m.usuario_id && m.usuario_id.nombre, m.user_name),
    created_at: formatDate(first(m.fecha, m.created_at)),
    stock_after: m.stock_actual,
  });

  const normalizeAlert = (n = {}) => ({
    id: first(n._id, n.id),
    product_id: first(idOf(n.referencia_id), n.product_id),
    product_name: first(n.producto_nombre, n.product_name, n.titulo),
    title: first(n.titulo, n.title),
    message: first(n.mensaje, n.message),
    current_stock: num(first(n.existencia, n.current_stock)),
    min_stock: num(first(n.stock_minimo, n.min_stock)),
    read: !!first(n.leida, n.read),
    created_at: formatDate(first(n.fecha_creacion, n.created_at)),
  });

  // ------------------------------------------------------------------ servicios
  const branchParams = (branchId, extra = {}) =>
    (branchId ? { [QUERY.BRANCH]: branchId, ...extra } : extra);

  const authService = {
    // POST /auth/login { correo, password } -> { mensaje, usuario, token }
    login: (email, password) => http('POST', ENDPOINTS.LOGIN, { body: { correo: email, password }, auth: false }),
    logout: () => http('POST', ENDPOINTS.LOGOUT),
    profile: () => http('GET', ENDPOINTS.PROFILE),
    recoverPassword: (email) => http('POST', ENDPOINTS.RECOVER_PASSWORD, { body: { correo: email }, auth: false }),
  };

  const branchService = {
    getBranches: async () => {
      const body = await http('GET', ENDPOINTS.BRANCHES);
      return extractList(body, 'sucursales').map(normalizeBranch).filter((b) => b.active);
    },
  };

  const inventoryService = {
    getProducts: async (branchId, { search, limit = 50 } = {}) => {
      const path = search ? ENDPOINTS.PRODUCT_SEARCH : ENDPOINTS.PRODUCTS;
      const query = branchParams(branchId, { [QUERY.LIMIT]: limit, ...(search ? { [QUERY.SEARCH]: search } : {}) });
      const body = await http('GET', path, { query });
      return extractList(body, 'productos').map(normalizeProduct);
    },

    getProductById: async (id, branchId) => {
      const body = await http('GET', ENDPOINTS.PRODUCT_BY_ID(id), { query: branchParams(branchId) });
      return normalizeProduct(extractItem(body, 'producto'));
    },

    // 8.8 "Buscar productos" admite código de barras como criterio.
    getProductByBarcode: async (code, branchId) => {
      const body = await http('GET', ENDPOINTS.PRODUCT_SEARCH, { query: branchParams(branchId, { [QUERY.BARCODE]: code }) });
      const product = extractList(body, 'productos')[0];
      if (!product) throw { type: 'NOT_FOUND', message: 'Producto no encontrado' };
      return normalizeProduct(product);
    },

    /**
     * data: { product_id, branch_id, type: 'entrada'|'salida', quantity, notes, location }
     * Se envía a POST /inventario/entradas o /inventario/salidas (sección 9.4).
     * Idempotency-Key evita registrar dos veces el mismo movimiento si se reintenta.
     */
    registerMovement: async ({ product_id, branch_id, type, quantity, notes, location }) => {
      const path = type === 'salida' ? ENDPOINTS.INVENTORY_EXIT : ENDPOINTS.INVENTORY_ENTRY;
      const ubicacion = location && (location.aisle || location.shelf)
        ? `Pasillo ${location.aisle || '-'} · Anaquel ${location.shelf || '-'}`
        : undefined;
      const body = await http('POST', path, {
        headers: { 'Idempotency-Key': uuid() },
        body: {
          producto_id: product_id,
          sucursal_id: branch_id,
          cantidad: quantity,
          motivo: notes || (type === 'salida' ? 'Salida de mercancía' : 'Entrada de mercancía'),
          observaciones: notes || null,
          ...(ubicacion ? { ubicacion } : {}),
          origen: 'app-movil',
        },
      });
      const movement = extractItem(body, 'movimiento');
      return movement ? normalizeMovement(movement) : null;
    },

    getMovementHistory: async (branchId, { productId, limit = 50 } = {}) => {
      const body = productId
        ? await http('GET', ENDPOINTS.KARDEX(productId), { query: branchParams(branchId) })
        : await http('GET', ENDPOINTS.MOVEMENTS, { query: branchParams(branchId, { [QUERY.LIMIT]: limit }) });
      return extractList(body, 'movimientos', 'kardex').map(normalizeMovement);
    },

    // Alertas = notificaciones no leídas (stock bajo, etc.).
    getAlerts: async (branchId) => {
      const body = await http('GET', ENDPOINTS.NOTIFICATIONS_UNREAD, { query: branchParams(branchId) });
      return extractList(body, 'notificaciones').map(normalizeAlert);
    },

    markAlertRead: (id) => http('PATCH', ENDPOINTS.NOTIFICATION_READ(id)),
    markAllAlertsRead: () => http('PATCH', ENDPOINTS.NOTIFICATIONS_READ_ALL),
  };

  window.Api = {
    ENDPOINTS,
    QUERY,
    http,
    normalizeUser,
    authService,
    branchService,
    inventoryService,
    /** La app registra aquí qué hacer cuando el token venció (401). */
    onUnauthorized: (handler) => { unauthorizedHandler = handler; },
  };
})();
