package com.mistock.mobile.wear

import android.content.Intent
import com.google.android.gms.wearable.MessageEvent
import com.google.android.gms.wearable.WearableListenerService
import org.json.JSONObject

class WearMessageService : WearableListenerService() {
    override fun onMessageReceived(event: MessageEvent) {
        if (event.path != PING_PATH && event.path != PONG_PATH) return
        val request = try { JSONObject(String(event.data, Charsets.UTF_8)) } catch (_: Exception) { return }
        val expectedType = if (event.path == PING_PATH) "ping" else "pong"
        if (request.optInt("version") != 1 || request.optString("type") != expectedType) return
        val messageId = request.optString("messageId")
        if (messageId.isBlank() || messageId.length > 80) return

        val result = Intent(ACTION_PONG)
            .setPackage(packageName)
            .putExtra(EXTRA_MESSAGE_ID, messageId)
        sendBroadcast(result)
        if (event.path != PING_PATH) return

        val response = JSONObject().put("version", 1).put("type", "pong").put("messageId", messageId)
        com.google.android.gms.wearable.Wearable.getMessageClient(this)
            .sendMessage(event.sourceNodeId, PONG_PATH, response.toString().toByteArray(Charsets.UTF_8))
    }

    companion object {
        const val PING_PATH = "/mistock/v1/ping"
        const val PONG_PATH = "/mistock/v1/pong"
        const val ACTION_PONG = "com.mistock.mobile.wear.PONG_RECEIVED"
        const val EXTRA_MESSAGE_ID = "message_id"
    }
}
