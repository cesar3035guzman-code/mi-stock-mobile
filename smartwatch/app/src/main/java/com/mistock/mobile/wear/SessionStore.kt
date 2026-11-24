package com.mistock.mobile.wear

import android.content.Context
import android.content.Intent
import android.content.SharedPreferences
import android.net.Uri
import androidx.security.crypto.EncryptedSharedPreferences
import androidx.security.crypto.MasterKey
import com.google.android.gms.wearable.DataMap
import com.google.android.gms.wearable.DataMapItem
import com.google.android.gms.wearable.PutDataRequest
import com.google.android.gms.wearable.Wearable

/**
 * Sesión del reloj, cifrada con Android Keystore.
 * La escribe el teléfono (app móvil) a través del Wearable Data Layer en /mistock/v1/session.
 */
object SessionStore {
    const val SESSION_PATH = "/mistock/v1/session"
    const val ACTION_SESSION_CHANGED = "com.mistock.mobile.wear.SESSION_CHANGED"

    private const val KEY_TOKEN = "access_token"
    private const val KEY_API_URL = "api_base_url"
    private const val KEY_BRANCH_ID = "branch_id"
    private const val KEY_BRANCH_NAME = "branch_name"
    private const val KEY_USER_NAME = "user_name"
    private const val KEY_SYNCED_AT = "synced_at"

    @Volatile private var cached: SharedPreferences? = null

    fun preferences(context: Context): SharedPreferences = cached ?: synchronized(this) {
        cached ?: EncryptedSharedPreferences.create(
            context.applicationContext,
            "mistock_wear_session",
            MasterKey.Builder(context.applicationContext).setKeyScheme(MasterKey.KeyScheme.AES256_GCM).build(),
            EncryptedSharedPreferences.PrefKeyEncryptionScheme.AES256_SIV,
            EncryptedSharedPreferences.PrefValueEncryptionScheme.AES256_GCM,
        ).also { cached = it }
    }

    fun token(context: Context): String? = preferences(context).getString(KEY_TOKEN, null)?.takeIf { it.isNotBlank() }
    fun branchId(context: Context): String? = preferences(context).getString(KEY_BRANCH_ID, null)?.takeIf { it.isNotBlank() }
    fun branchName(context: Context): String? = preferences(context).getString(KEY_BRANCH_NAME, null)?.takeIf { it.isNotBlank() }
    fun userName(context: Context): String? = preferences(context).getString(KEY_USER_NAME, null)?.takeIf { it.isNotBlank() }
    fun syncedAt(context: Context): Long = preferences(context).getLong(KEY_SYNCED_AT, 0L)
    fun hasSession(context: Context) = token(context) != null && branchId(context) != null

    /** URL enviada por el teléfono; si no hay, la configurada al compilar (-PMISTOCK_API_BASE_URL). */
    fun apiBaseUrl(context: Context): String =
        (preferences(context).getString(KEY_API_URL, null)?.takeIf { it.isNotBlank() } ?: BuildConfig.API_BASE_URL)
            .trimEnd('/')

    fun save(context: Context, map: DataMap) {
        val token = map.getString(KEY_TOKEN)
        val branch = map.getString(KEY_BRANCH_ID)
        if (token.isNullOrBlank() || branch.isNullOrBlank()) return
        preferences(context).edit()
            .putString(KEY_TOKEN, token)
            .putString(KEY_API_URL, map.getString(KEY_API_URL).orEmpty())
            .putString(KEY_BRANCH_ID, branch)
            .putString(KEY_BRANCH_NAME, map.getString(KEY_BRANCH_NAME).orEmpty())
            .putString(KEY_USER_NAME, map.getString("user_name").orEmpty())
            .putLong(KEY_SYNCED_AT, System.currentTimeMillis())
            .apply()
        notifyChanged(context)
    }

    /** Debug: sesión de prueba contra el backend simulado (mock-server) desde el emulador. */
    fun saveDebug(context: Context) {
        preferences(context).edit()
            .putString(KEY_TOKEN, "debug-token")
            .putString(KEY_API_URL, "http://10.0.2.2:3000/api/v1")
            .putString(KEY_BRANCH_ID, "s00000000000000000000001")
            .putString(KEY_BRANCH_NAME, "Sucursal Centro (debug)")
            .putString(KEY_USER_NAME, "Operario de prueba")
            .putLong(KEY_SYNCED_AT, System.currentTimeMillis())
            .apply()
        notifyChanged(context)
    }

    fun clear(context: Context) {
        preferences(context).edit()
            .remove(KEY_TOKEN).remove(KEY_API_URL).remove(KEY_BRANCH_ID)
            .remove(KEY_BRANCH_NAME).remove(KEY_USER_NAME).remove(KEY_SYNCED_AT)
            .apply()
        notifyChanged(context)
    }

    /**
     * Lee la sesión vigente del Data Layer (por si el reloj estaba apagado cuando el teléfono la publicó).
     * callback(true) si había una sesión del teléfono.
     */
    fun pullFromPhone(context: Context, callback: (Boolean) -> Unit) {
        val uri = Uri.Builder().scheme(PutDataRequest.WEAR_URI_SCHEME).path(SESSION_PATH).build()
        Wearable.getDataClient(context).getDataItems(uri)
            .addOnSuccessListener { buffer ->
                var found = false
                try {
                    buffer.forEach { item ->
                        save(context, DataMapItem.fromDataItem(item).dataMap)
                        found = true
                    }
                } finally {
                    buffer.release()
                }
                callback(found)
            }
            .addOnFailureListener { callback(false) }
    }

    private fun notifyChanged(context: Context) {
        context.sendBroadcast(Intent(ACTION_SESSION_CHANGED).setPackage(context.packageName))
    }
}
