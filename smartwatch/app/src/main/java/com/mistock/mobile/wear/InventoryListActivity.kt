package com.mistock.mobile.wear

import android.app.AlertDialog
import android.content.Intent
import android.graphics.Color
import android.os.Bundle
import android.speech.RecognizerIntent
import android.view.View
import android.view.ViewGroup
import android.view.inputmethod.EditorInfo
import android.widget.Button
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.TextView
import android.widget.Toast
import androidx.activity.ComponentActivity
import androidx.activity.result.contract.ActivityResultContracts
import com.mistock.mobile.wear.ApiClient.id
import com.mistock.mobile.wear.ApiClient.text
import com.mistock.mobile.wear.ApiClient.value
import java.text.DateFormat
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.TimeZone
import org.json.JSONObject

/** Pantalla de lista genérica del reloj (productos, alertas, historial). */
abstract class InventoryListActivity : ComponentActivity() {
    protected abstract val titleText: String
    protected abstract fun endpoint(): String
    protected open val searchable = false
    /** Máximo de filas que se piden a la API (parámetro limite). */
    protected open val limit = 30
    protected open fun params(search: String): Map<String, String> = mapOf(ApiRoutes.Q_LIMIT to limit.toString())
    protected abstract fun describe(item: JSONObject): CharSequence
    protected open fun highlight(item: JSONObject): Boolean = false
    /** Fondo de cada fila: azul normal, rojo si highlight(); cada pantalla puede usar el suyo. */
    protected open fun rowColor(item: JSONObject): Int =
        if (highlight(item)) Color.rgb(74, 28, 32) else Color.rgb(21, 39, 68)
    protected open fun onItemClick(item: JSONObject) = Unit

    private lateinit var status: TextView
    private lateinit var container: LinearLayout
    protected lateinit var searchInput: EditText

    private val speechLauncher = registerForActivityResult(ActivityResultContracts.StartActivityForResult()) { result ->
        val spoken = result.data?.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS)?.firstOrNull()
        if (!spoken.isNullOrBlank()) {
            searchInput.setText(spoken)
            load()
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_list)
        findViewById<TextView>(R.id.screenTitle).text = titleText
        status = findViewById(R.id.listStatus)
        container = findViewById(R.id.listContainer)
        searchInput = findViewById(R.id.searchInput)
        val searchRow = findViewById<View>(R.id.searchRow)
        findViewById<Button>(R.id.searchButton).setOnClickListener { load() }
        findViewById<Button>(R.id.voiceButton).setOnClickListener { startVoice() }
        findViewById<Button>(R.id.refreshButton).setOnClickListener { load() }
        searchInput.setOnEditorActionListener { _, actionId, _ ->
            if (actionId == EditorInfo.IME_ACTION_SEARCH || actionId == EditorInfo.IME_ACTION_DONE) { load(); true } else false
        }
        if (!searchable) {
            searchInput.visibility = View.GONE
            searchRow.visibility = View.GONE
        }
    }

    override fun onResume() {
        super.onResume()
        load() // Se recarga al volver de registrar un movimiento.
    }

    protected fun load() {
        status.text = "Consultando Mi-Stock…"
        container.removeAllViews()
        val search = if (searchable) searchInput.text.toString().trim() else ""
        ApiClient.list(this, endpoint(), params(search)) { result, error ->
            runOnUiThread {
                if (isFinishing) return@runOnUiThread
                if (error != null) {
                    status.text = error
                    return@runOnUiThread
                }
                val items = try { ApiClient.parseList(result!!.body) } catch (_: Exception) { emptyList() }
                status.text = when {
                    items.isEmpty() -> "Sin resultados."
                    // La API cortó la lista: puede haber más, se encuentran buscando.
                    items.size >= limit && searchable -> "Primeros $limit · busca para ver más"
                    else -> "${items.size} resultados · ${DateFormat.getTimeInstance(DateFormat.SHORT).format(Date())}"
                }
                items.forEach { addItem(it) }
            }
        }
    }

    private fun addItem(item: JSONObject) {
        val row = TextView(this).apply {
            text = describe(item)
            setTextColor(Color.WHITE)
            textSize = 13f
            setPadding(16, 14, 16, 14)
            setBackgroundColor(rowColor(item))
            setOnClickListener { onItemClick(item) }
        }
        val margin = (6 * resources.displayMetrics.density).toInt()
        container.addView(row, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT).apply {
            bottomMargin = margin
        })
    }

    private fun startVoice() {
        val intent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
            putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
            putExtra(RecognizerIntent.EXTRA_LANGUAGE, "es-MX")
            putExtra(RecognizerIntent.EXTRA_PROMPT, "Nombre o código del producto")
        }
        try {
            speechLauncher.launch(intent)
        } catch (_: Exception) {
            Toast.makeText(this, "Dictado no disponible; escribe la búsqueda.", Toast.LENGTH_SHORT).show()
        }
    }

    companion object {
        private val isoParsers = listOf("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'", "yyyy-MM-dd'T'HH:mm:ss'Z'").map {
            SimpleDateFormat(it, Locale.US).apply { timeZone = TimeZone.getTimeZone("UTC") }
        }

        fun shortDate(raw: String): String {
            if (raw.isBlank()) return ""
            val date = isoParsers.firstNotNullOfOrNull { runCatching { it.parse(raw) }.getOrNull() } ?: return raw
            return DateFormat.getDateTimeInstance(DateFormat.SHORT, DateFormat.SHORT).format(date)
        }

        fun number(value: Any?): String = when (value) {
            null -> "—"
            is Number -> if (value.toDouble() % 1.0 == 0.0) value.toLong().toString() else value.toString()
            else -> value.toString()
        }
    }
}

/** 8.8 Productos + existencias de la sucursal. Tocar un producto -> entrada / salida / kardex. */
class ProductsActivity : InventoryListActivity() {
    override val titleText get() = if (pickMode) "Elige un producto" else "Productos y stock"
    override val searchable = true
    override val limit = 100
    private val pickMode get() = intent.getBooleanExtra(EXTRA_PICK_FOR_MOVEMENT, false)

    override fun endpoint() = if (searchInput.text.isNotBlank()) ApiRoutes.PRODUCT_SEARCH else ApiRoutes.PRODUCTS
    override fun params(search: String) =
        if (search.isBlank()) mapOf(ApiRoutes.Q_LIMIT to limit.toString())
        else mapOf(ApiRoutes.Q_SEARCH to search, ApiRoutes.Q_LIMIT to limit.toString())

    private fun stock(item: JSONObject) = item.value("stock", "existencia")
    private fun minimum(item: JSONObject) = item.value("stock_minimo", "min_stock")

    override fun highlight(item: JSONObject): Boolean {
        val s = (stock(item) as? Number)?.toDouble() ?: return false
        val m = (minimum(item) as? Number)?.toDouble() ?: return false
        return s <= m
    }

    override fun describe(item: JSONObject) = buildString {
        append(item.text("nombre", "name"))
        item.text("codigo", "sku", "codigo_barras").takeIf { it.isNotBlank() }?.let { append("\n$it") }
        append("\nStock: ${number(stock(item))}")
        minimum(item)?.let { append(" · Mín: ${number(it)}") }
        if (highlight(item)) append("  ⚠")
    }

    override fun onItemClick(item: JSONObject) {
        val productId = item.id()
        val name = item.text("nombre", "name")
        if (productId.isBlank()) {
            Toast.makeText(this, "El producto no incluye identificador.", Toast.LENGTH_SHORT).show()
            return
        }
        // Desde "Registrar movimiento" solo tiene sentido elegir entrada o salida.
        val options = if (pickMode) arrayOf("Registrar entrada", "Registrar salida")
        else arrayOf("Registrar entrada", "Registrar salida", "Ver movimientos")
        AlertDialog.Builder(this)
            .setTitle("$name\nStock: ${number(stock(item))}")
            .setItems(options) { _, which ->
                when (which) {
                    0 -> openMovement(productId, name, "entrada", stock(item))
                    1 -> openMovement(productId, name, "salida", stock(item))
                    else -> startActivity(Intent(this, HistoryActivity::class.java)
                        .putExtra(HistoryActivity.EXTRA_PRODUCT_ID, productId)
                        .putExtra(HistoryActivity.EXTRA_PRODUCT_NAME, name))
                }
            }
            .setNegativeButton("Cerrar", null)
            .show()
    }

    private fun openMovement(productId: String, name: String, type: String, stock: Any?) {
        startActivity(Intent(this, MovementActivity::class.java).apply {
            putExtra(MovementActivity.EXTRA_PRODUCT_ID, productId)
            putExtra(MovementActivity.EXTRA_PRODUCT_NAME, name)
            putExtra(MovementActivity.EXTRA_TYPE, type)
            putExtra(MovementActivity.EXTRA_STOCK, number(stock))
        })
    }

    companion object {
        const val EXTRA_PICK_FOR_MOVEMENT = "pick_for_movement"
    }
}

/** 8.14 Notificaciones no leídas (stock bajo). Tocar -> marcar como leída. */
class AlertsActivity : InventoryListActivity() {
    override val titleText = "Alertas de stock"
    override fun endpoint() = ApiRoutes.NOTIFICATIONS_UNREAD
    // Ámbar, como el aviso "Stock bajo" de la app del teléfono (rojo queda para salidas).
    override fun rowColor(item: JSONObject) = Color.rgb(77, 58, 10)

    override fun describe(item: JSONObject) = buildString {
        append("⚠ ")
        append(item.text("titulo", "title", "producto_nombre").ifBlank { "Alerta" })
        item.text("mensaje", "message").takeIf { it.isNotBlank() }?.let { append("\n$it") }
        shortDate(item.text("fecha_creacion", "created_at")).takeIf { it.isNotBlank() }?.let { append("\n$it") }
    }

    override fun onItemClick(item: JSONObject) {
        val id = item.id()
        if (id.isBlank()) return
        AlertDialog.Builder(this)
            .setTitle(item.text("titulo", "title").ifBlank { "Alerta" })
            .setMessage(item.text("mensaje", "message"))
            .setPositiveButton("Marcar leída") { _, _ ->
                ApiClient.patch(this, ApiRoutes.notificationRead(id)) { _, error ->
                    runOnUiThread {
                        if (isFinishing) return@runOnUiThread
                        Toast.makeText(this, error?.message ?: "Alerta marcada como leída", Toast.LENGTH_SHORT).show()
                        if (error == null) load()
                    }
                }
            }
            .setNegativeButton("Cerrar", null)
            .show()
    }
}

/** 8.9 Movimientos de la sucursal, o kardex de un producto si se abre desde Productos. */
class HistoryActivity : InventoryListActivity() {
    private val productId get() = intent.getStringExtra(EXTRA_PRODUCT_ID)
    override val titleText get() = intent.getStringExtra(EXTRA_PRODUCT_NAME)?.let { "Movimientos\n$it" } ?: "Historial de movimientos"
    override fun endpoint() = productId?.let { ApiRoutes.kardex(it) } ?: ApiRoutes.MOVEMENTS

    override fun describe(item: JSONObject) = buildString {
        val type = item.text("tipo", "type")
        val quantity = number(item.value("cantidad", "quantity"))
        append(when (type) {
            "salida" -> "↑ Salida −$quantity"
            "entrada" -> "↓ Entrada +$quantity"
            else -> "${type.ifBlank { "Movimiento" }} $quantity"
        })
        if (productId == null) {
            val product = item.optJSONObject("producto_id")?.text("nombre") ?: item.text("producto_nombre", "product_name")
            if (product.isNotBlank()) append("\n$product")
        }
        item.text("motivo", "observaciones", "notes").takeIf { it.isNotBlank() }?.let { append("\n$it") }
        item.value("stock_actual")?.let { append("\nQuedan: ${number(it)}") }
        shortDate(item.text("fecha", "created_at")).takeIf { it.isNotBlank() }?.let { append("\n$it") }
    }

    // Verde para entradas y rojo para salidas, como el historial del teléfono.
    override fun rowColor(item: JSONObject) = when (item.text("tipo", "type")) {
        "salida" -> Color.rgb(74, 28, 32)
        "entrada" -> Color.rgb(12, 58, 34)
        else -> Color.rgb(21, 39, 68)
    }

    companion object {
        const val EXTRA_PRODUCT_ID = "product_id"
        const val EXTRA_PRODUCT_NAME = "product_name"
    }
}
