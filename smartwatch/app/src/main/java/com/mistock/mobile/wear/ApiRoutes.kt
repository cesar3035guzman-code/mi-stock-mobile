package com.mistock.mobile.wear

/**
 * Rutas de la "Documentación técnica de las APIs REST del sistema Mi-Stock" (sección 8)
 * que usa el reloj. Deben coincidir con mobile/src/constants/api.js de la app móvil.
 */
object ApiRoutes {
    // 8.8 Productos
    const val PRODUCTS = "/productos"
    const val PRODUCT_SEARCH = "/productos/buscar"

    // 8.9 Inventario
    const val ENTRIES = "/inventario/entradas"
    const val EXITS = "/inventario/salidas"
    const val MOVEMENTS = "/inventario/movimientos"
    fun kardex(productId: String) = "/inventario/kardex/${android.net.Uri.encode(productId)}"

    // 8.14 Notificaciones
    const val NOTIFICATIONS_UNREAD = "/notificaciones/no-leidas"
    fun notificationRead(id: String) = "/notificaciones/${android.net.Uri.encode(id)}/leer"

    // Parámetros de consulta (mismos que QUERY en mobile/src/constants/api.js)
    const val Q_BRANCH = "sucursal_id"
    const val Q_SEARCH = "q"
    const val Q_LIMIT = "limite"
}
