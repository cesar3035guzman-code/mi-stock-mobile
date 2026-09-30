package com.mistock.mobile.wear

import android.content.Context
import android.net.Uri
import java.io.IOException
import java.net.HttpURLConnection
import java.net.URL
import java.util.concurrent.Executors
import org.json.JSONArray
import org.json.JSONObject

/** Calls only API routes already present in the Mi-Stock mobile client. */
object ApiClient {
    private val executor = Executors.newFixedThreadPool(2)
    private const val TIMEOUT_MS = 15_000

    data class Result(val body: String, val status: Int)

    fun list(
        context: Context,
        path: String,
        params: Map<String, String> = emptyMap(),
        callback: (Result?, String?) -> Unit,
    ) {
        executor.execute {
            try {
                val prefs = SessionStore.preferences(context)
                val token = prefs.getString("access_token", null)
                val branchId = prefs.getString("branch_id", null)
                if (token.isNullOrBlank() || branchId.isNullOrBlank()) {
                    throw IOException("Vincula el reloj desde una sesión autenticada y una sucursal activa en el móvil.")
                }
                if (BuildConfig.API_BASE_URL.isBlank()) {
                    throw IOException("Configura MISTOCK_API_BASE_URL con la URL real de la API.")
                }
                val query = LinkedHashMap(params)
                query.putIfAbsent("branch_id", branchId)
                val uri = Uri.parse(BuildConfig.API_BASE_URL.trimEnd('/') + path)
                    .buildUpon()
                    .also { builder -> query.forEach { (key, value) -> builder.appendQueryParameter(key, value) } }
                    .build()
                val connection = (URL(uri.toString()).openConnection() as HttpURLConnection).apply {
                    requestMethod = "GET"
                    connectTimeout = TIMEOUT_MS
                    readTimeout = TIMEOUT_MS
                    setRequestProperty("Accept", "application/json")
                    setRequestProperty("Authorization", "Bearer $token")
                }
                try {
                    val status = connection.responseCode
                    val stream = if (status in 200..299) connection.inputStream else connection.errorStream
                    val body = stream?.bufferedReader()?.use { it.readText() }.orEmpty()
                    if (status == 401) throw IOException("La sesión venció. Vuelve a vincular el reloj desde el móvil.")
                    if (status == 403) throw IOException("No tienes permiso para consultar estos datos.")
                    if (status !in 200..299) throw IOException("La API respondió HTTP $status.")
                    callback(Result(body, status), null)
                } finally {
                    connection.disconnect()
                }
            } catch (error: Exception) {
                callback(null, error.message ?: "No se pudo conectar con la API.")
            }
        }
    }

    fun parseList(body: String): List<JSONObject> {
        val trimmed = body.trim()
        val payload: Any = if (trimmed.startsWith("[")) {
            JSONArray(trimmed)
        } else {
            val root = JSONObject(trimmed)
            root.opt("data") ?: root.opt("results") ?: root
        }
        val array = when (payload) {
            is JSONArray -> payload
            is JSONObject -> payload.optJSONArray("data") ?: payload.optJSONArray("items") ?: JSONArray()
            else -> JSONArray()
        }
        return (0 until array.length()).mapNotNull { array.optJSONObject(it) }
    }
}
