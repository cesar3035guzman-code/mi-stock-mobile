package com.mistock.mobile;

import android.Manifest;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;

import org.json.JSONArray;
import org.json.JSONObject;
import org.json.JSONTokener;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.HashSet;
import java.util.Iterator;
import java.util.Set;

/**
 * Notificaciones de stock bajo.
 *
 * Consulta GET /notificaciones/no-leidas de la sucursal activa y publica una notificación
 * de Android por cada alerta que todavía no se había notificado. Galaxy Wearable (o la app
 * Wear OS) reenvía las notificaciones del teléfono al reloj, así que también aparecen en el
 * Galaxy Watch sin cambiar la app del reloj.
 *
 * run() bloquea: se llama desde un hilo de fondo (NativeBridge o AlertJobService).
 */
final class AlertNotifier {
    static final String CHANNEL_ID = "stock_bajo";
    static final String EXTRA_OPEN_ALERTS = "com.mistock.mobile.OPEN_ALERTS";

    private static final String PREFS = "mistock_alerts";
    private static final String KEY_NOTIFIED = "notified_ids";
    private static final int TIMEOUT_MS = 15000;

    private AlertNotifier() {}

    /** Devuelve cuántas notificaciones nuevas publicó; -1 si no hay sesión o sucursal. */
    static synchronized int run(Context context) throws Exception {
        SecureStore secure = new SecureStore(context);
        String token = secure.get(SecureStore.TOKEN);
        String branchRaw = secure.get(SecureStore.BRANCH);
        if (token == null || branchRaw == null) return -1;

        String branchId = new JSONObject(branchRaw).optString("id");
        String query = new Uri.Builder().appendQueryParameter("sucursal_id", branchId).build().getEncodedQuery();
        URL url = new URL(NativeBridge.apiBaseUrl(context) + "/notificaciones/no-leidas?" + query);

        HttpURLConnection connection = (HttpURLConnection) url.openConnection();
        try {
            connection.setConnectTimeout(TIMEOUT_MS);
            connection.setReadTimeout(TIMEOUT_MS);
            connection.setRequestProperty("Accept", "application/json");
            connection.setRequestProperty("Authorization", "Bearer " + token);
            int status = connection.getResponseCode();
            if (status == 401) return -1; // token vencido: la app lo resuelve al abrirse
            if (status >= 300) throw new IOException("HTTP " + status);
            return notifyNew(context, extractList(readAll(connection.getInputStream())));
        } finally {
            connection.disconnect();
        }
    }

    /** Quita la notificación de una alerta (al marcarla como leída en la app). */
    static void cancel(Context context, String alertId) {
        NotificationManager manager = context.getSystemService(NotificationManager.class);
        if (manager != null && alertId != null) manager.cancel(alertId.hashCode());
    }

    /** Al cerrar sesión: quita todas y olvida cuáles se notificaron. */
    static void cancelAll(Context context) {
        NotificationManager manager = context.getSystemService(NotificationManager.class);
        if (manager != null) manager.cancelAll();
        prefs(context).edit().remove(KEY_NOTIFIED).apply();
    }

    static boolean canNotify(Context context) {
        if (Build.VERSION.SDK_INT >= 33
                && context.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
            return false;
        }
        NotificationManager manager = context.getSystemService(NotificationManager.class);
        return manager != null && manager.areNotificationsEnabled();
    }

    // ------------------------------------------------------------------ internos

    private static int notifyNew(Context context, JSONArray alerts) {
        if (!canNotify(context)) return 0;
        ensureChannel(context);
        SharedPreferences prefs = prefs(context);
        Set<String> notified = new HashSet<>(prefs.getStringSet(KEY_NOTIFIED, new HashSet<>()));
        Set<String> stillUnread = new HashSet<>();
        int posted = 0;
        for (int i = 0; i < alerts.length(); i++) {
            JSONObject alert = alerts.optJSONObject(i);
            if (alert == null || alert.optBoolean("leida", false)) continue;
            String id = first(alert, "_id", "id");
            if (id.isEmpty()) continue;
            stillUnread.add(id);
            if (!notified.contains(id)) {
                post(context, alert, id);
                posted++;
            }
        }
        // Las que ya se marcaron como leídas en otro lado (reloj o web) se quitan del teléfono;
        // Galaxy Wearable también las quita del reloj.
        NotificationManager manager = context.getSystemService(NotificationManager.class);
        for (String id : notified) {
            if (!stillUnread.contains(id) && manager != null) manager.cancel(id.hashCode());
        }
        // Solo se recuerdan las que siguen sin leer; así la lista no crece para siempre.
        prefs.edit().putStringSet(KEY_NOTIFIED, stillUnread).apply();
        return posted;
    }

    @SuppressWarnings("deprecation")
    private static void post(Context context, JSONObject alert, String id) {
        String product = first(alert, "producto_nombre", "product_name", "titulo");
        String title = product.isEmpty() ? "Stock bajo" : "Stock bajo: " + product;
        String text;
        if (alert.has("existencia") && !alert.isNull("existencia")) {
            text = "Quedan " + alert.opt("existencia")
                    + (alert.has("stock_minimo") ? " (mínimo " + alert.opt("stock_minimo") + ")" : "");
        } else {
            text = first(alert, "mensaje", "message");
        }
        String body = first(alert, "mensaje", "message");

        Intent intent = new Intent(context, MainActivity.class)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP)
                .putExtra(EXTRA_OPEN_ALERTS, true);
        PendingIntent open = PendingIntent.getActivity(context, 0, intent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);

        Notification.Builder builder = Build.VERSION.SDK_INT >= 26
                ? new Notification.Builder(context, CHANNEL_ID)
                : new Notification.Builder(context).setPriority(Notification.PRIORITY_HIGH).setDefaults(Notification.DEFAULT_ALL);
        Notification notification = builder
                .setSmallIcon(R.drawable.ic_stat_mistock)
                .setColor(0xFF1E88E5)
                .setContentTitle(title)
                .setContentText(text)
                .setStyle(new Notification.BigTextStyle().bigText(body.isEmpty() ? text : body))
                .setCategory(Notification.CATEGORY_STATUS)
                .setContentIntent(open)
                .setAutoCancel(true)
                .setShowWhen(true)
                .build();

        NotificationManager manager = context.getSystemService(NotificationManager.class);
        if (manager != null) manager.notify(id.hashCode(), notification);
    }

    private static void ensureChannel(Context context) {
        if (Build.VERSION.SDK_INT < 26) return;
        NotificationManager manager = context.getSystemService(NotificationManager.class);
        if (manager == null || manager.getNotificationChannel(CHANNEL_ID) != null) return;
        NotificationChannel channel = new NotificationChannel(CHANNEL_ID, "Alertas de stock bajo",
                NotificationManager.IMPORTANCE_HIGH);
        channel.setDescription("Avisa cuando un producto de tu sucursal llega al stock mínimo.");
        channel.enableVibration(true);
        manager.createNotificationChannel(channel);
    }

    /** Mismo criterio que extractList de api.js: [..], {notificaciones:[..]}, {data:[..]}... */
    private static JSONArray extractList(String body) throws Exception {
        Object value = new JSONTokener(body).nextValue();
        if (value instanceof JSONArray) return (JSONArray) value;
        if (!(value instanceof JSONObject)) return new JSONArray();
        JSONObject object = (JSONObject) value;
        for (String key : new String[]{"notificaciones", "data", "items", "results"}) {
            JSONArray list = object.optJSONArray(key);
            if (list != null) return list;
            JSONObject nested = object.optJSONObject(key);
            if (nested != null && nested.optJSONArray("data") != null) return nested.optJSONArray("data");
        }
        Iterator<String> keys = object.keys();
        while (keys.hasNext()) {
            JSONArray list = object.optJSONArray(keys.next());
            if (list != null) return list;
        }
        return new JSONArray();
    }

    private static String first(JSONObject object, String... keys) {
        for (String key : keys) {
            String value = object.optString(key, "");
            if (!value.isEmpty() && !"null".equals(value)) return value;
        }
        return "";
    }

    private static SharedPreferences prefs(Context context) {
        return context.getApplicationContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    private static String readAll(InputStream stream) throws IOException {
        try (InputStream in = stream; ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            byte[] buffer = new byte[8192];
            int read;
            while ((read = in.read(buffer)) != -1) out.write(buffer, 0, read);
            return out.toString(StandardCharsets.UTF_8.name());
        }
    }
}
