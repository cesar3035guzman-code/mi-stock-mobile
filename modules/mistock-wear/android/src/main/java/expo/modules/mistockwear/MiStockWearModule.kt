package expo.modules.mistockwear

import android.content.Context
import android.net.Uri
import com.google.android.gms.wearable.PutDataMapRequest
import com.google.android.gms.wearable.PutDataRequest
import com.google.android.gms.wearable.Wearable
import expo.modules.kotlin.Promise
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/**
 * Puente teléfono -> reloj.
 *
 * La sesión (token, sucursal y URL de la API) se publica como DataItem en
 * /mistock/v1/session. El Wearable Data Layer solo entrega este dato a la app del reloj
 * con el mismo applicationId (com.mistock.mobile) y el MISMO certificado de firma, y viaja
 * cifrado entre los dispositivos emparejados. Es el método "Data Layer token sharing"
 * que recomienda la guía de autenticación de Wear OS.
 */
class MiStockWearModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  override fun definition() = ModuleDefinition {
    Name("MiStockWear")

    AsyncFunction("syncSession") { session: Map<String, Any?>, promise: Promise ->
      val token = session["token"] as? String
      val apiBaseUrl = session["apiBaseUrl"] as? String
      val branchId = session["branchId"]?.toString()
      if (token.isNullOrBlank() || apiBaseUrl.isNullOrBlank() || branchId.isNullOrBlank()) {
        promise.reject("ERR_INVALID_SESSION", "Faltan token, URL de API o sucursal.", null)
        return@AsyncFunction
      }
      val request = PutDataMapRequest.create(SESSION_PATH).apply {
        dataMap.putString("access_token", token)
        dataMap.putString("api_base_url", apiBaseUrl)
        dataMap.putString("branch_id", branchId)
        dataMap.putString("branch_name", session["branchName"]?.toString() ?: "")
        dataMap.putString("user_name", session["userName"]?.toString() ?: "")
        dataMap.putString("user_email", session["userEmail"]?.toString() ?: "")
        // Fuerza onDataChanged en el reloj aunque los demás valores no cambien.
        dataMap.putLong("updated_at", System.currentTimeMillis())
      }.asPutDataRequest().setUrgent()

      Wearable.getDataClient(context).putDataItem(request)
        .addOnSuccessListener { item -> promise.resolve(item.uri.toString()) }
        .addOnFailureListener { error ->
          promise.reject("ERR_WEAR_SYNC", error.localizedMessage ?: "No se pudo sincronizar con el reloj.", error)
        }
    }

    AsyncFunction("clearSession") { promise: Promise ->
      val uri = Uri.Builder().scheme(PutDataRequest.WEAR_URI_SCHEME).path(SESSION_PATH).build()
      Wearable.getDataClient(context).deleteDataItems(uri)
        .addOnSuccessListener { count -> promise.resolve(count) }
        .addOnFailureListener { error ->
          promise.reject("ERR_WEAR_CLEAR", error.localizedMessage ?: "No se pudo cerrar la sesión del reloj.", error)
        }
    }

    AsyncFunction("getConnectedNodes") { promise: Promise ->
      Wearable.getNodeClient(context).connectedNodes
        .addOnSuccessListener { nodes ->
          promise.resolve(nodes.map { mapOf("id" to it.id, "displayName" to it.displayName, "nearby" to it.isNearby) })
        }
        .addOnFailureListener { error ->
          // Sin Google Play Services / sin app Wear OS en el teléfono: se reporta como "sin reloj".
          promise.reject("ERR_WEAR_NODES", error.localizedMessage ?: "Wear OS no disponible en este teléfono.", error)
        }
    }
  }

  companion object {
    const val SESSION_PATH = "/mistock/v1/session"
  }
}
