package com.mistock.mobile;

import com.google.android.gms.wearable.MessageEvent;
import com.google.android.gms.wearable.Wearable;
import com.google.android.gms.wearable.WearableListenerService;

import org.json.JSONObject;

import java.nio.charset.StandardCharsets;

/**
 * Responde el "ping" de la pantalla de diagnóstico del reloj. No maneja credenciales.
 * Mismo contrato que plugins/templates/MiStockWearableService.kt de la app Expo.
 */
public class MiStockWearableService extends WearableListenerService {
    private static final String PING_PATH = "/mistock/v1/ping";
    private static final String PONG_PATH = "/mistock/v1/pong";

    @Override
    public void onMessageReceived(MessageEvent event) {
        if (!PING_PATH.equals(event.getPath())) return;
        try {
            JSONObject request = new JSONObject(new String(event.getData(), StandardCharsets.UTF_8));
            if (request.optInt("version") != 1 || !"ping".equals(request.optString("type"))) return;
            String messageId = request.optString("messageId");
            if (messageId.isEmpty() || messageId.length() > 80) return;

            byte[] response = new JSONObject()
                    .put("version", 1)
                    .put("type", "pong")
                    .put("messageId", messageId)
                    .toString()
                    .getBytes(StandardCharsets.UTF_8);
            Wearable.getMessageClient(this).sendMessage(event.getSourceNodeId(), PONG_PATH, response);
        } catch (Exception ignored) {
            // Mensaje mal formado: se ignora.
        }
    }
}
