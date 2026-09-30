package com.mistock.mobile.wear

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.hardware.Sensor
import android.hardware.SensorEvent
import android.hardware.SensorEventListener
import android.hardware.SensorManager
import android.media.AudioManager
import android.media.ToneGenerator
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.os.VibrationEffect
import android.os.Vibrator
import android.speech.RecognizerIntent
import android.widget.Button
import android.widget.TextView
import androidx.activity.ComponentActivity
import androidx.activity.result.contract.ActivityResultContracts
import androidx.core.content.ContextCompat
import com.google.android.gms.wearable.Wearable
import java.util.Locale
import java.util.UUID
import java.util.concurrent.TimeUnit
import org.json.JSONObject

class HardwareActivity : ComponentActivity(), SensorEventListener {
    private lateinit var status: TextView
    private lateinit var sensorManager: SensorManager
    private var accelerometer: Sensor? = null
    private var sensorRunning = false
    private var toneGenerator: ToneGenerator? = null
    private var expectedMessageId: String? = null
    private val handler = Handler(Looper.getMainLooper())

    private val speechLauncher = registerForActivityResult(ActivityResultContracts.StartActivityForResult()) { result ->
        val text = result.data?.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS)?.firstOrNull()
        status.text = text?.let { "Texto reconocido: $it" } ?: "No se obtuvo dictado. Puedes usar búsqueda manual."
    }

    private val pongReceiver = object : BroadcastReceiver() {
        override fun onReceive(context: Context?, intent: Intent?) {
            val receivedId = intent?.getStringExtra(WearMessageService.EXTRA_MESSAGE_ID)
            if (receivedId != null && receivedId == expectedMessageId) {
                expectedMessageId = null
                status.text = "Respuesta real recibida del teléfono. Prueba bidireccional completada."
            }
        }
    }

    private val timeoutRunnable = Runnable {
        if (expectedMessageId != null) {
            status.text = "Mensaje enviado; no se recibió respuesta. Comprueba emparejamiento y app móvil."
            expectedMessageId = null
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_hardware)
        status = findViewById(R.id.hardwareStatus)
        sensorManager = getSystemService(SENSOR_SERVICE) as SensorManager
        accelerometer = sensorManager.getDefaultSensor(Sensor.TYPE_ACCELEROMETER)
        ContextCompat.registerReceiver(this, pongReceiver, IntentFilter(WearMessageService.ACTION_PONG), ContextCompat.RECEIVER_NOT_EXPORTED)
        status.text = buildString {
            append("Vibración: ${getSystemService(Vibrator::class.java)?.hasVibrator() == true}\n")
            append("Acelerómetro: ${accelerometer != null}\n")
            append("Reconocimiento de voz: ")
            append(if (packageManager.queryIntentActivities(Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH), 0).isNotEmpty()) "disponible" else "no disponible")
        }

        findViewById<Button>(R.id.vibrateButton).setOnClickListener { testVibration() }
        findViewById<Button>(R.id.audioButton).setOnClickListener { testAudio() }
        findViewById<Button>(R.id.voiceButton).setOnClickListener { startVoiceSearch() }
        findViewById<Button>(R.id.sensorButton).setOnClickListener { toggleSensor() }
        findViewById<Button>(R.id.connectionButton).setOnClickListener { sendConnectionTest() }
    }

    private fun testVibration() {
        val vibrator = getSystemService(Vibrator::class.java)
        if (vibrator?.hasVibrator() != true) {
            status.text = "Este reloj no informa un motor de vibración disponible."
            return
        }
        vibrator.vibrate(VibrationEffect.createOneShot(500, VibrationEffect.DEFAULT_AMPLITUDE))
        status.text = "Prueba de vibración de 500 ms ejecutada."
    }

    private fun testAudio() {
        try {
            toneGenerator?.release()
            toneGenerator = ToneGenerator(AudioManager.STREAM_ALARM, 70).also {
                it.startTone(ToneGenerator.TONE_PROP_BEEP, 350)
            }
            status.text = "Tono de prueba solicitado al sistema de audio."
        } catch (_: RuntimeException) {
            status.text = "No se pudo reproducir audio en este dispositivo."
        }
    }

    private fun startVoiceSearch() {
        val intent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
            putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
            putExtra(RecognizerIntent.EXTRA_LANGUAGE, Locale("es", "MX"))
            putExtra(RecognizerIntent.EXTRA_PROMPT, "Di el nombre o código del producto")
        }
        if (intent.resolveActivity(packageManager) == null) {
            status.text = "No hay servicio de voz. Usa la búsqueda manual."
        } else {
            try {
                speechLauncher.launch(intent)
            } catch (_: Exception) {
                status.text = "El reconocimiento de voz no está disponible. Usa búsqueda manual."
            }
        }
    }

    private fun toggleSensor() {
        if (sensorRunning) {
            sensorManager.unregisterListener(this)
            sensorRunning = false
            status.text = "Sensor detenido."
            return
        }
        val sensor = accelerometer
        if (sensor == null || !sensorManager.registerListener(this, sensor, SensorManager.SENSOR_DELAY_UI)) {
            status.text = "Acelerómetro no disponible en este reloj."
            return
        }
        sensorRunning = true
        status.text = "Acelerómetro activo…"
    }

    override fun onSensorChanged(event: SensorEvent) {
        if (event.sensor.type == Sensor.TYPE_ACCELEROMETER) {
            status.text = "Acelerómetro (m/s²)\nX %.2f · Y %.2f · Z %.2f".format(event.values[0], event.values[1], event.values[2])
        }
    }

    override fun onAccuracyChanged(sensor: Sensor?, accuracy: Int) = Unit

    private fun sendConnectionTest() {
        status.text = "Buscando teléfono…"
        val id = UUID.randomUUID().toString()
        expectedMessageId = id
        val payload = JSONObject().put("version", 1).put("type", "ping").put("messageId", id)
            .toString().toByteArray(Charsets.UTF_8)
        Wearable.getNodeClient(this).connectedNodes
            .addOnSuccessListener { nodes ->
                val node = nodes.firstOrNull()
                if (node == null) {
                    expectedMessageId = null
                    status.text = "No se encontró un teléfono Wear OS conectado."
                    return@addOnSuccessListener
                }
                Wearable.getMessageClient(this).sendMessage(node.id, WearMessageService.PING_PATH, payload)
                    .addOnSuccessListener {
                        status.text = "Mensaje enviado; esperando respuesta real…"
                        handler.postDelayed(timeoutRunnable, TimeUnit.SECONDS.toMillis(8))
                    }
                    .addOnFailureListener { error ->
                        expectedMessageId = null
                        status.text = "No se pudo enviar: ${error.localizedMessage ?: "error de conexión"}"
                    }
            }
            .addOnFailureListener { error ->
                expectedMessageId = null
                status.text = "Error al buscar nodos: ${error.localizedMessage ?: "conexión no disponible"}"
            }
    }

    override fun onResume() {
        super.onResume()
        if (sensorRunning) accelerometer?.let { sensorManager.registerListener(this, it, SensorManager.SENSOR_DELAY_UI) }
    }

    override fun onPause() {
        sensorManager.unregisterListener(this)
        sensorRunning = false
        toneGenerator?.release()
        toneGenerator = null
        super.onPause()
    }

    override fun onDestroy() {
        handler.removeCallbacks(timeoutRunnable)
        unregisterReceiver(pongReceiver)
        toneGenerator?.release()
        super.onDestroy()
    }
}
