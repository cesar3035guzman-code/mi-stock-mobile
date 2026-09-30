package com.mistock.mobile.wear

import android.os.Bundle
import android.content.Intent
import android.app.AlertDialog
import android.view.ViewGroup
import android.widget.Button
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.TextView
import android.widget.Toast
import androidx.activity.ComponentActivity
import org.json.JSONObject

abstract class InventoryListActivity : ComponentActivity() {
    protected abstract val titleText: String
    protected abstract val endpoint: String
    protected open val isProductList = false

    private lateinit var status: TextView
    private lateinit var container: LinearLayout
    private lateinit var searchInput: EditText

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_list)
        findViewById<TextView>(R.id.screenTitle).text = titleText
        status = findViewById(R.id.listStatus)
        container = findViewById(R.id.listContainer)
        searchInput = findViewById(R.id.searchInput)
        findViewById<Button>(R.id.searchButton).setOnClickListener { load() }
        if (!isProductList) {
            searchInput.visibility = android.view.View.GONE
            findViewById<Button>(R.id.searchButton).visibility = android.view.View.GONE
        }
        load()
    }

    private fun load() {
        status.text = "Consultando Mi-Stock…"
        container.removeAllViews()
        val params = if (isProductList && searchInput.text.isNotBlank()) {
            mapOf("search" to searchInput.text.toString().trim(), "per_page" to "30")
        } else if (isProductList) mapOf("per_page" to "30") else emptyMap()

        ApiClient.list(this, endpoint, params) { result, error ->
            runOnUiThread {
                if (isFinishing) return@runOnUiThread
                if (error != null) {
                    status.text = error
                    return@runOnUiThread
                }
                val items = try { ApiClient.parseList(result!!.body) } catch (_: Exception) { emptyList() }
                if (items.isEmpty()) {
                    status.text = "Sin resultados (o formato de respuesta no reconocido)."
                    return@runOnUiThread
                }
                status.text = "${items.size} resultados · actualización: ${java.text.DateFormat.getTimeInstance().format(java.util.Date())}"
                items.forEach { item -> addItem(item) }
            }
        }
    }

    private fun addItem(item: JSONObject) {
        val name = item.optString("name", item.optString("product_name", "Producto"))
        val sku = item.optString("sku", item.optString("barcode", ""))
        val stock = item.opt("stock") ?: item.opt("current_stock")
        val minimum = item.opt("min_stock")
        val row = TextView(this).apply {
            text = buildString {
                append(name)
                if (sku.isNotBlank()) append("\n$sku")
                if (stock != null) append("\nDisponible: $stock")
                if (minimum != null) append(" · Mínimo: $minimum")
                val date = item.optString("created_at", "")
                if (date.isNotBlank()) append("\n$date")
                val type = item.optString("type", "")
                if (type.isNotBlank()) append(" · $type")
                val quantity = item.opt("quantity")
                if (quantity != null) append(" · $quantity")
            }
            setTextColor(android.graphics.Color.WHITE)
            textSize = 13f
            setPadding(12, 16, 12, 16)
            setBackgroundColor(android.graphics.Color.rgb(21, 39, 68))
        }
        val margin = (8 * resources.displayMetrics.density).toInt()
        container.addView(row, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT).apply {
            bottomMargin = margin
        })
        if (isProductList) {
            row.setOnClickListener { showProductActions(item, name, sku, stock, minimum) }
        }
    }

    private fun showProductActions(item: JSONObject, name: String, sku: String, stock: Any?, minimum: Any?) {
        val productId = item.optString("id", "")
        if (productId.isBlank()) {
            Toast.makeText(this, "Este producto no incluye un identificador.", Toast.LENGTH_SHORT).show()
            return
        }
        val details = buildString {
            if (sku.isNotBlank()) append("Código: $sku\n")
            if (stock != null) append("Disponible: $stock\n")
            if (minimum != null) append("Mínimo: $minimum")
        }
        AlertDialog.Builder(this)
            .setTitle(name)
            .setMessage(details.ifBlank { "Selecciona el tipo de movimiento." })
            .setPositiveButton("Entrada") { _, _ -> openMovement(productId, name, "entrada") }
            .setNegativeButton("Salida") { _, _ -> openMovement(productId, name, "salida") }
            .setNeutralButton("Cerrar", null)
            .show()
    }

    private fun openMovement(productId: String, name: String, type: String) {
        startActivity(Intent(this, MovementActivity::class.java).apply {
            putExtra("product_id", productId)
            putExtra("product_name", name)
            putExtra("movement_type", type)
        })
    }
}

class ProductsActivity : InventoryListActivity() {
    override val titleText = "Productos y stock"
    override val endpoint = "/products"
    override val isProductList = true
}

class AlertsActivity : InventoryListActivity() {
    override val titleText = "Alertas de stock"
    override val endpoint = "/alerts"
}

class HistoryActivity : InventoryListActivity() {
    override val titleText = "Historial de movimientos"
    override val endpoint = "/movements/history"
}
