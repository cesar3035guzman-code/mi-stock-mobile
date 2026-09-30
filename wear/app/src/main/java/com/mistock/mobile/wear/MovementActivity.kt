package com.mistock.mobile.wear

import android.os.Bundle
import android.os.VibrationEffect
import android.os.Vibrator
import android.widget.Button
import android.widget.EditText
import android.widget.RadioButton
import android.widget.TextView
import android.widget.Toast
import androidx.activity.ComponentActivity
import java.io.IOException
import java.net.HttpURLConnection
import java.net.URL
import java.util.UUID
import java.util.concurrent.Executors
import org.json.JSONObject

class MovementActivity : ComponentActivity() {
    private val executor = Executors.newSingleThreadExecutor()
    private var confirmedForSubmission = false
    private var submitting = false
    private var reviewedProductId: String? = null
    private var reviewedQuantity: Double? = null
    private var reviewedType: String? = null
    private var reviewedNotes: String? = null
    private lateinit var confirmButton: Button
    private lateinit var status: TextView

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_movement)
        status = findViewById(R.id.sessionStatus)
        confirmButton = findViewById(R.id.confirmMovementButton)
        val prefs = SessionStore.preferences(this)
        val pending = prefs.getString("pending_movement", null)
        val token = prefs.getString("access_token", null)
        val branch = prefs.getString("branch_id", null)
        intent.getStringExtra("product_id")?.let { findViewById<EditText>(R.id.productIdInput).setText(it) }
        if (intent.getStringExtra("movement_type") == "salida") {
            findViewById<RadioButton>(R.id.exitType).isChecked = true
        }
        if (!pending.isNullOrBlank()) {
            status.text = "Hay un movimiento pendiente de conciliar. No se reenviará automáticamente."
        } else if (token.isNullOrBlank() || branch.isNullOrBlank()) {
            status.text = "Vincula una sesión autenticada y sucursal desde el móvil antes de registrar."
        } else {
            status.text = "Sesión vinculada · las reglas de stock las valida el servidor."
        }

        findViewById<Button>(R.id.previewMovementButton).setOnClickListener { preview() }
        confirmButton.setOnClickListener { submit() }
    }

    private fun preview() {
        val prefs = SessionStore.preferences(this)
        if (prefs.contains("pending_movement")) {
            status.text = "Movimiento anterior sin resultado confirmado; resuélvelo en Mi-Stock antes de crear otro."
            return
        }
        val productId = findViewById<EditText>(R.id.productIdInput).text.toString().trim()
        val rawQuantity = findViewById<EditText>(R.id.quantityInput).text.toString().trim()
        val quantity = rawQuantity.toDoubleOrNull()
        if (productId.isBlank() || productId.length > 128) {
            status.text = "Selecciona un producto válido."
            return
        }
        if (quantity == null || !quantity.isFinite() || quantity <= 0.0) {
            status.text = "La cantidad debe ser un número mayor que cero."
            return
        }
        if (prefs.getString("access_token", null).isNullOrBlank() || prefs.getString("branch_id", null).isNullOrBlank()) {
            status.text = "Sin sesión autenticada o sucursal; no se enviará ningún movimiento."
            return
        }
        val type = if (findViewById<RadioButton>(R.id.entryType).isChecked) "entrada" else "salida"
        reviewedProductId = productId
        reviewedQuantity = quantity
        reviewedType = type
        reviewedNotes = findViewById<EditText>(R.id.notesInput).text.toString().trim()
        val productName = intent.getStringExtra("product_name")
        findViewById<TextView>(R.id.confirmationText).text =
            "Vas a registrar $type de $rawQuantity unidades para ${productName ?: "el producto $productId"}.\nRevisa los datos y confirma."
        confirmedForSubmission = true
        confirmButton.isEnabled = true
    }

    private fun submit() {
        if (!confirmedForSubmission || submitting) return
        confirmedForSubmission = false
        submitting = true
        confirmButton.isEnabled = false
        status.text = "Enviando al servidor…"

        val prefs = getSharedPreferences("mistock_wear_session", MODE_PRIVATE)
        val operationId = UUID.randomUUID().toString()
        val productId = reviewedProductId ?: return
        val quantity = reviewedQuantity ?: return
        val type = reviewedType ?: return
        val notes = reviewedNotes.orEmpty()
        val payload = JSONObject().apply {
            put("product_id", productId)
            put("branch_id", prefs.getString("branch_id", ""))
            put("type", type)
            put("quantity", quantity)
            put("notes", notes.ifBlank { JSONObject.NULL })
        }
        prefs.edit().putString("pending_movement", operationId).putString("pending_payload", payload.toString()).apply()

        executor.execute {
            var connection: HttpURLConnection? = null
            try {
                val token = prefs.getString("access_token", null) ?: throw IOException("Sesión vencida o no disponible.")
                if (BuildConfig.API_BASE_URL.isBlank()) throw IOException("No se configuró la URL real de la API.")
                connection = (URL(BuildConfig.API_BASE_URL.trimEnd('/') + "/movements").openConnection() as HttpURLConnection).apply {
                    requestMethod = "POST"
                    connectTimeout = 15_000
                    readTimeout = 15_000
                    doOutput = true
                    setRequestProperty("Accept", "application/json")
                    setRequestProperty("Content-Type", "application/json")
                    setRequestProperty("Authorization", "Bearer $token")
                    setRequestProperty("Idempotency-Key", operationId)
                }
                connection.outputStream.use { it.write(payload.toString().toByteArray(Charsets.UTF_8)) }
                val code = connection.responseCode
                val stream = if (code in 200..299) connection.inputStream else connection.errorStream
                val responseBody = stream?.bufferedReader()?.use { it.readText() }.orEmpty()
                if (code !in 200..299) {
                    if (code in 400..499 && code != 408 && code != 429) {
                        prefs.edit().remove("pending_movement").remove("pending_payload").apply()
                    }
                    throw IOException(when (code) {
                        401 -> "Sesión vencida; vuelve a autenticarte en el móvil."
                        403 -> "El servidor denegó esta operación."
                        422 -> "El servidor rechazó los datos del movimiento."
                        409 -> "Conflicto de stock: actualiza el inventario antes de continuar."
                        else -> "La API respondió HTTP $code. Resultado: ${responseBody.take(120)}"
                    })
                }
                prefs.edit().remove("pending_movement").remove("pending_payload")
                    .putString("last_movement_id", operationId).apply()
                runOnUiThread {
                    if (!isFinishing) {
                        status.text = "Movimiento confirmado por el servidor."
                        findViewById<TextView>(R.id.confirmationText).text = "Registrado: $type · $quantity"
                        val vibrator = getSystemService(Vibrator::class.java)
                        if (vibrator?.hasVibrator() == true) vibrator.vibrate(VibrationEffect.createOneShot(120, VibrationEffect.DEFAULT_AMPLITUDE))
                        Toast.makeText(this, "Movimiento registrado", Toast.LENGTH_SHORT).show()
                    }
                }
            } catch (error: Exception) {
                runOnUiThread {
                    if (!isFinishing) {
                        status.text = if (prefs.contains("pending_movement")) {
                            "Resultado pendiente de comprobar. No se reintentará para evitar duplicados. Revisa el historial en móvil."
                        } else {
                            error.message ?: "No se pudo registrar el movimiento."
                        }
                    }
                }
            } finally {
                connection?.disconnect()
                runOnUiThread { submitting = false }
            }
        }
    }
}
