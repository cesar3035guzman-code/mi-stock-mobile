package com.mistock.mobile.wear

import android.content.Intent
import android.os.Bundle
import android.widget.Button
import android.widget.TextView
import androidx.activity.ComponentActivity

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_main)

        findViewById<Button>(R.id.productsButton).setOnClickListener { open(ProductsActivity::class.java) }
        findViewById<Button>(R.id.alertsButton).setOnClickListener { open(AlertsActivity::class.java) }
        findViewById<Button>(R.id.historyButton).setOnClickListener { open(HistoryActivity::class.java) }
        findViewById<Button>(R.id.movementButton).setOnClickListener { open(MovementActivity::class.java) }
        findViewById<Button>(R.id.hardwareButton).setOnClickListener { open(HardwareActivity::class.java) }

        val prefs = SessionStore.preferences(this)
        val branch = prefs.getString("branch_name", null)
        findViewById<TextView>(R.id.branchStatus).text = "Sucursal: ${branch ?: "no configurada"}"
        findViewById<TextView>(R.id.connectionStatus).text =
            if (prefs.contains("access_token")) "Sesión vinculada" else "Requiere vinculación con el móvil"
        findViewById<TextView>(R.id.updatedAt).text = "Los datos se consultan al abrir cada sección."
    }

    private fun open(destination: Class<*>) = startActivity(Intent(this, destination))
}
