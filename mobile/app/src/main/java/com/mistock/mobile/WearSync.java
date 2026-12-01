package com.mistock.mobile;

import android.content.Context;
import android.net.Uri;

import com.google.android.gms.tasks.Task;
import com.google.android.gms.tasks.Tasks;
import com.google.android.gms.wearable.Node;
import com.google.android.gms.wearable.PutDataMapRequest;
import com.google.android.gms.wearable.PutDataRequest;
import com.google.android.gms.wearable.Wearable;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.List;
import java.util.concurrent.TimeUnit;

/**
 * Puente teléfono -> reloj (mismo contrato que tenía mobile/modules/mistock-wear en Expo).
 *
 * La sesión (token, sucursal y URL de la API) se publica como DataItem en /mistock/v1/session.
 * El Wearable Data Layer solo la entrega a la app del reloj con el mismo applicationId
 * (com.mistock.mobile) y el MISMO certificado de firma, y viaja cifrada entre dispositivos
 * emparejados. Las llaves del DataMap no se deben cambiar: el reloj las lee tal cual.
 *
 * Los métodos bloquean, así que se llaman desde un hilo de fondo.
 */
final class WearSync {
    static final String SESSION_PATH = "/mistock/v1/session";
    private static final long TIMEOUT_SECONDS = 15;

    private WearSync() {}

    static void syncSession(Context context, String token, String apiBaseUrl, String branchId,
                            String branchName, String userName, String userEmail) throws Exception {
        PutDataMapRequest map = PutDataMapRequest.create(SESSION_PATH);
        map.getDataMap().putString("access_token", token);
        map.getDataMap().putString("api_base_url", apiBaseUrl);
        map.getDataMap().putString("branch_id", branchId);
        map.getDataMap().putString("branch_name", branchName == null ? "" : branchName);
        map.getDataMap().putString("user_name", userName == null ? "" : userName);
        map.getDataMap().putString("user_email", userEmail == null ? "" : userEmail);
        // Fuerza onDataChanged en el reloj aunque los demás valores no cambien.
        map.getDataMap().putLong("updated_at", System.currentTimeMillis());
        PutDataRequest request = map.asPutDataRequest().setUrgent();
        await(Wearable.getDataClient(context).putDataItem(request));
    }

    static void clearSession(Context context) throws Exception {
        Uri uri = new Uri.Builder().scheme(PutDataRequest.WEAR_URI_SCHEME).path(SESSION_PATH).build();
        await(Wearable.getDataClient(context).deleteDataItems(uri));
    }

    /** Relojes conectados: [{ id, displayName, nearby }]. */
    static JSONArray connectedNodes(Context context) throws Exception {
        List<Node> nodes = await(Wearable.getNodeClient(context).getConnectedNodes());
        JSONArray out = new JSONArray();
        for (Node node : nodes) {
            out.put(new JSONObject()
                    .put("id", node.getId())
                    .put("displayName", node.getDisplayName())
                    .put("nearby", node.isNearby()));
        }
        return out;
    }

    private static <T> T await(Task<T> task) throws Exception {
        return Tasks.await(task, TIMEOUT_SECONDS, TimeUnit.SECONDS);
    }
}
