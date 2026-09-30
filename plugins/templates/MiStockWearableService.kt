package com.mistock.mobile

import com.google.android.gms.wearable.MessageEvent
import com.google.android.gms.wearable.WearableListenerService
import org.json.JSONObject

/** Minimal, credential-free bridge for the versioned Wear OS connectivity exercise. */
class MiStockWearableService : WearableListenerService() {
    override fun onMessageReceived(event: MessageEvent) {
        if (event.path != PING_PATH) return
        val request = try { JSONObject(String(event.data, Charsets.UTF_8)) } catch (_: Exception) { return }
        if (request.optInt("version") != 1 || request.optString("type") != "ping") return
        val messageId = request.optString("messageId")
        if (messageId.isBlank() || messageId.length > 80) return

        val response = JSONObject()
            .put("version", 1)
            .put("type", "pong")
            .put("messageId", messageId)
            .toString()
            .toByteArray(Charsets.UTF_8)
        com.google.android.gms.wearable.Wearable.getMessageClient(this)
            .sendMessage(event.sourceNodeId, PONG_PATH, response)
    }

    companion object {
        private const val PING_PATH = "/mistock/v1/ping"
        private const val PONG_PATH = "/mistock/v1/pong"
    }
}
