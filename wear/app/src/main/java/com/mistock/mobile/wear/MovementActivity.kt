package com.mistock.mobile.wear

import android.app.AlertDialog
import android.content.Intent
import android.os.Bundle
import android.os.VibrationEffect
import android.os.Vibrator
import android.view.View
import android.widget.Button
import android.widget.EditText
import android.widget.RadioButton
import android.widget.RadioGroup
import androidx.core.widget.doAfterTextChanged
import android.widget.TextView
import android.widget.Toast
import androidx.activity.ComponentActivity
import java.util.UUID
import org.json.JSONObject

/**
 * Registra una entrada o salida (doc. 8.9 / 9.4):
 *   POST /inventario/entradas | /inventario/salidas
 *   { producto_id, sucursal_id, cantidad, motivo, observaciones }
 * Siempre hay revisión + confirmación, y nunca se reintenta solo (evita duplicados).
 */
class MovementActivity : ComponentActivity() {
    private var reviewed: JSONObject? = null
    private var reviewedType: String? = null
    private var submitting = false
    private lateinit var confirmButton: Button
    private lateinit var status: TextView
    private lateinit var confirmation: TextView

    private val productId get() = intent.getStringExtra(EXTRA_PRODUCT_ID)

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val pid = productId
        if (pid.isNullOrBlank()) {
            // Sin producto: primero hay que elegirlo de la lista.
            startActivity(Intent(this, ProductsActivity::class.java).putExtra(ProductsActivity.EXTRA_PICK_FOR_MOVEMENT, true))
            finish()
            return
        }
        setContentView(R.layout.activity_movement)
        status = findViewById(R.id.sessionStatus)
        confirmation = findViewById(R.id.confirmationText)
        confirmButton = findViewById(R.id.confirmMovementButton)

        findViewById<TextView>(R.id.productName).text = buildString {
            append(intent.getStringExtra(EXTRA_PRODUCT_NAME) ?: "Producto")
            intent.getStringExtra(EXTRA_STOCK)?.let { append("\nStock actual: $it") }
        }
        if (intent.getStringExtra(EXTRA_TYPE) == "salida") findViewById<RadioButton>(R.id.exitType).isChecked = true

        renderSessionStatus()
        findViewById<Button>(R.id.minusButton).setOnClickListener { stepQuantity(-1) }
        findViewById<Button>(R.id.plusButton).setOnClickListener { stepQuantity(+1) }
        findViewById<Button>(R.id.previewMovementButton).setOnClickListener { preview() }
        confirmButton.setOnClickListener { submit() }
        findViewById<RadioGroup>(R.id.movementType).setOnCheckedChangeListener { _, _ -> invalidateReview() }
        quantityInput().doAfterTextChanged { if (!submitting) invalidateReview() }
    }

    private fun renderSessionStatus() {
        val prefs = SessionStore.preferences(this)
        status.text = when {
            prefs.contains(KEY_PENDING) -> "Hay un movimiento sin confirmar. Revisa el historial antes de registrar otro."
            !SessionStore.hasSession(this) -> "Inicia sesión y elige sucursal en el teléfono."
            else -> "Sucursal: ${SessionStore.branchName(this) ?: SessionStore.branchId(this)}"
        }
    }

    private fun quantityInput() = findViewById<EditText>(R.id.quantityInput)

    private fun stepQuantity(delta: Int) {
        val current = quantityInput().text.toString().toDoubleOrNull() ?: 0.0
        val next = (current + delta).coerceAtLeast(1.0)
        quantityInput().setText(if (next % 1.0 == 0.0) next.toLong().toString() else next.toString())
        invalidateReview()
    }

    private fun invalidateReview() {
        reviewed = null
        confirmButton.isEnabled = false
        confirmation.text = ""
    }

    private fun preview() {
        val prefs = SessionStore.preferences(this)
        if (prefs.contains(KEY_PENDING)) {
            askDiscardPending()
            return
        }
        val raw = quantityInput().text.toString().trim()
        val quantity = raw.toDoubleOrNull()
        if (quantity == null || !quantity.isFinite() || quantity <= 0.0) {
            status.text = "La cantidad debe ser un número mayor que cero."
            return
        }
        if (!SessionStore.hasSession(this)) {
            status.text = "Sin sesión del teléfono; no se enviará nada."
            return
        }
        val type = if (findViewById<RadioButton>(R.id.entryType).isChecked) "entrada" else "salida"
        val notes = findViewById<EditText>(R.id.notesInput).text.toString().trim()
        reviewedType = type
        reviewed = JSONObject().apply {
            put("producto_id", productId)
            put("sucursal_id", SessionStore.branchId(this@MovementActivity))
            put("cantidad", if (quantity % 1.0 == 0.0) quantity.toLong() else quantity)
            put("motivo", notes.ifBlank { if (type == "entrada") "Entrada desde smartwatch" else "Salida desde smartwatch" })
            put("observaciones", notes.ifBlank { JSONObject.NULL })
            put("origen", "smartwatch")
        }
        confirmation.text = "¿Registrar ${type.uppercase()} de $raw?\nToca Confirmar."
        confirmButton.isEnabled = true
    }

    private fun submit() {
        val payload = reviewed ?: return
        val type = reviewedType ?: return
        if (submitting) return
        submitting = true
        confirmButton.isEnabled = false
        status.text = "Enviando al servidor…"

        val operationId = UUID.randomUUID().toString()
        val prefs = SessionStore.preferences(this)
        prefs.edit().putString(KEY_PENDING, operationId).putString(KEY_PENDING_PAYLOAD, payload.toString()).apply()
        val path = if (type == "entrada") ApiRoutes.ENTRIES else ApiRoutes.EXITS

        ApiClient.request(this, "POST", path, emptyMap(), payload, mapOf("Idempotency-Key" to operationId)) { result, error ->
            // Respuesta definitiva del servidor (éxito o error 4xx) -> ya no hay incertidumbre.
            val apiStatus = (error as? ApiClient.ApiException)?.status
            val definitive = error == null || (apiStatus != null && apiStatus in 400..499 && apiStatus != 408 && apiStatus != 429)
            if (definitive) prefs.edit().remove(KEY_PENDING).remove(KEY_PENDING_PAYLOAD).apply()

            val stockAfter = result?.let {
                runCatching { JSONObject(it.body).optJSONObject("movimiento")?.opt("stock_actual") }.getOrNull()
            }
            runOnUiThread {
                submitting = false
                if (isFinishing) return@runOnUiThread
                reviewed = null
                if (error == null) {
                    status.text = "Movimiento registrado ✔"
                    confirmation.text = buildString {
                        append("${type.replaceFirstChar { it.uppercase() }} de ${payload.opt("cantidad")}")
                        if (stockAfter != null) append("\nNuevo stock: ${InventoryListActivity.number(stockAfter)}")
                    }
                    getSystemService(Vibrator::class.java)?.takeIf { it.hasVibrator() }
                        ?.vibrate(VibrationEffect.createOneShot(120, VibrationEffect.DEFAULT_AMPLITUDE))
                    Toast.makeText(this, "Movimiento registrado", Toast.LENGTH_SHORT).show()
                    findViewById<View>(R.id.previewMovementButton).isEnabled = false
                    status.postDelayed({ if (!isFinishing) finish() }, 1500)
                } else {
                    status.text = when {
                        !definitive -> "Sin respuesta del servidor. No se reintentará para evitar duplicados; revisa el historial."
                        apiStatus == 409 -> error.message ?: "Existencia insuficiente."
                        apiStatus == 422 -> "El servidor rechazó los datos: ${error.message}"
                        else -> error.message ?: "No se pudo registrar."
                    }
                }
            }
        }
    }

    private fun askDiscardPending() {
        AlertDialog.Builder(this)
            .setTitle("Movimiento sin confirmar")
            .setMessage("El último envío no tuvo respuesta. Revisa el historial: si ya aparece, descártalo; si no, descártalo y vuelve a registrar.")
            .setPositiveButton("Ver historial") { _, _ -> startActivity(Intent(this, HistoryActivity::class.java)) }
            .setNegativeButton("Descartar") { _, _ ->
                SessionStore.preferences(this).edit().remove(KEY_PENDING).remove(KEY_PENDING_PAYLOAD).apply()
                renderSessionStatus()
            }
            .setNeutralButton("Cancelar", null)
            .show()
    }

    companion object {
        const val EXTRA_PRODUCT_ID = "product_id"
        const val EXTRA_PRODUCT_NAME = "product_name"
        const val EXTRA_TYPE = "movement_type"
        const val EXTRA_STOCK = "stock"
        private const val KEY_PENDING = "pending_movement"
        private const val KEY_PENDING_PAYLOAD = "pending_payload"
    }
}
