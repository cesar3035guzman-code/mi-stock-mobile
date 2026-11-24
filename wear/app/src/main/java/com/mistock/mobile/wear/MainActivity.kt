package com.mistock.mobile.wear

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.os.Bundle
import android.view.View
import android.widget.Button
import android.widget.TextView
import androidx.activity.ComponentActivity
import androidx.core.content.ContextCompat
import java.text.DateFormat
import java.util.Date

class MainActivity : ComponentActivity() {
    private val sessionReceiver = object : BroadcastReceiver() {
        override fun onReceive(context: Context?, intent: Intent?) = render()
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_main)

        findViewById<Button>(R.id.productsButton).setOnClickListener { open(ProductsActivity::class.java) }
        findViewById<Button>(R.id.alertsButton).setOnClickListener { open(AlertsActivity::class.java) }
        findViewById<Button>(R.id.historyButton).setOnClickListener { open(HistoryActivity::class.java) }
        // Registrar movimiento: primero se elige el producto de la lista (no se teclea un ID en el reloj).
        findViewById<Button>(R.id.movementButton).setOnClickListener {
            startActivity(Intent(this, ProductsActivity::class.java).putExtra(ProductsActivity.EXTRA_PICK_FOR_MOVEMENT, true))
        }
        findViewById<Button>(R.id.hardwareButton).setOnClickListener { open(HardwareActivity::class.java) }
        findViewById<Button>(R.id.syncButton).setOnClickListener { pull() }

        // Solo debug: sesión de prueba contra mock-server desde el emulador (10.0.2.2:3000).
        val debugButton = findViewById<Button>(R.id.debugSessionButton)
        if (BuildConfig.DEBUG) {
            debugButton.visibility = View.VISIBLE
            debugButton.setOnClickListener { SessionStore.saveDebug(this) }
        }

        ContextCompat.registerReceiver(
            this, sessionReceiver, IntentFilter(SessionStore.ACTION_SESSION_CHANGED), ContextCompat.RECEIVER_NOT_EXPORTED,
        )
    }

    override fun onResume() {
        super.onResume()
        render()
        pull()
    }

    override fun onDestroy() {
        unregisterReceiver(sessionReceiver)
        super.onDestroy()
    }

    /** Pide al Data Layer la sesión que publicó el teléfono. */
    private fun pull() {
        findViewById<TextView>(R.id.updatedAt).text = "Buscando sesión del teléfono…"
        SessionStore.pullFromPhone(this) { _ -> runOnUiThread { if (!isFinishing) render() } }
    }

    private fun render() {
        val linked = SessionStore.hasSession(this)
        findViewById<TextView>(R.id.connectionStatus).apply {
            text = if (linked) "Sesión: ${SessionStore.userName(this@MainActivity) ?: "vinculada"}"
            else "Inicia sesión en la app del teléfono"
            setTextColor(if (linked) 0xFF00C853.toInt() else 0xFFFFB300.toInt())
        }
        findViewById<TextView>(R.id.branchStatus).text =
            "Sucursal: ${SessionStore.branchName(this) ?: if (linked) SessionStore.branchId(this) else "—"}"
        listOf(R.id.productsButton, R.id.alertsButton, R.id.historyButton, R.id.movementButton)
            .forEach { findViewById<Button>(it).isEnabled = linked }
        val syncedAt = SessionStore.syncedAt(this)
        findViewById<TextView>(R.id.updatedAt).text = if (linked && syncedAt > 0) {
            "Sincronizado: ${DateFormat.getTimeInstance(DateFormat.SHORT).format(Date(syncedAt))}"
        } else {
            "Abre Mi-Stock en el teléfono, inicia sesión y elige sucursal."
        }
    }

    private fun open(destination: Class<*>) = startActivity(Intent(this, destination))
}
