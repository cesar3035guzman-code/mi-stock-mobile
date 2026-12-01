package com.mistock.mobile;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.graphics.Insets;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.Window;
import android.view.WindowInsets;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.window.OnBackInvokedCallback;
import android.window.OnBackInvokedDispatcher;

import org.json.JSONObject;

/**
 * Contenedor nativo de la interfaz de Mi-Stock (assets/index.html). Toda la lógica de pantallas
 * está en assets/js; aquí solo se configuran el WebView, los márgenes del sistema, el botón
 * Atrás, la apertura desde notificaciones y el puente nativo (NativeBridge).
 */
public class MainActivity extends Activity {
    static final int REQUEST_NOTIFICATIONS = 7;
    private static final String START_URL = "file:///android_asset/index.html";

    private WebView webView;
    private NativeBridge bridge;
    private OnBackInvokedCallback backCallback;

    @SuppressLint({"SetJavaScriptEnabled", "JavascriptInterface"})
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_main);
        setupEdgeToEdge();

        webView = findViewById(R.id.webView);
        webView.setBackgroundColor(Color.parseColor("#0A1628"));
        webView.setOverScrollMode(View.OVER_SCROLL_NEVER);

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        // Los assets (file:///android_asset) se cargan aunque el acceso a archivos esté apagado.
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMediaPlaybackRequiresUserGesture(true);
        WebView.setWebContentsDebuggingEnabled(BuildConfig.DEBUG);

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                // Solo se navega dentro de los assets de la app.
                return !request.getUrl().toString().startsWith("file:///android_asset/");
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                pushInsets();
            }
        });

        bridge = new NativeBridge(this, this::resolveJs);
        bridge.setOpenAlertsPending(getIntent().getBooleanExtra(AlertNotifier.EXTRA_OPEN_ALERTS, false));
        webView.addJavascriptInterface(bridge, "MiStockNative");
        webView.loadUrl(START_URL);

        if (Build.VERSION.SDK_INT >= 33) {
            backCallback = this::handleBack;
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                    OnBackInvokedDispatcher.PRIORITY_DEFAULT, backCallback);
        }
    }

    // ------------------------------------------------------------------ notificaciones

    /** Se tocó una notificación con la app ya abierta: ir a Alertas. */
    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        if (webView != null && intent.getBooleanExtra(AlertNotifier.EXTRA_OPEN_ALERTS, false)) {
            webView.evaluateJavascript("window.MiStockApp && window.MiStockApp.openAlerts()", null);
        }
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode == REQUEST_NOTIFICATIONS && grantResults.length > 0
                && grantResults[0] == PackageManager.PERMISSION_GRANTED && bridge != null) {
            bridge.checkAlerts(); // notificar de inmediato las alertas que ya existen
        }
    }

    // ------------------------------------------------------------------ márgenes del sistema

    private int lastTop = 0;
    private int lastBottom = 0;

    /**
     * La app dibuja detrás de las barras del sistema (obligatorio desde Android 15). El alto de
     * la barra de estado y de navegación se pasa al CSS (--safe-top / --safe-bottom) y el
     * teclado reduce el alto del WebView.
     */
    @SuppressWarnings("deprecation")
    private void setupEdgeToEdge() {
        Window window = getWindow();
        View root = findViewById(R.id.root);
        window.setStatusBarColor(Color.TRANSPARENT);
        window.setNavigationBarColor(Color.TRANSPARENT);
        if (Build.VERSION.SDK_INT >= 30) {
            window.setDecorFitsSystemWindows(false);
        } else {
            root.setSystemUiVisibility(View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                    | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                    | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
        }

        root.setOnApplyWindowInsetsListener((view, insets) -> {
            int top;
            int bottom;
            int keyboard;
            int left;
            int right;
            if (Build.VERSION.SDK_INT >= 30) {
                Insets bars = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
                Insets ime = insets.getInsets(WindowInsets.Type.ime());
                top = bars.top;
                bottom = bars.bottom;
                left = bars.left;
                right = bars.right;
                keyboard = ime.bottom;
            } else {
                top = insets.getSystemWindowInsetTop();
                left = insets.getSystemWindowInsetLeft();
                right = insets.getSystemWindowInsetRight();
                bottom = insets.getStableInsetBottom();
                keyboard = Math.max(0, insets.getSystemWindowInsetBottom() - bottom);
            }
            // Con teclado abierto el WebView se encoge; la barra de navegación queda tapada.
            view.setPadding(left, 0, right, keyboard);
            float density = getResources().getDisplayMetrics().density;
            lastTop = Math.round(top / density);
            lastBottom = keyboard > 0 ? 0 : Math.round(bottom / density);
            pushInsets();
            return insets;
        });
    }

    private void pushInsets() {
        String json = "{\"top\":" + lastTop + ",\"bottom\":" + lastBottom + "}";
        if (bridge != null) bridge.setInsets(json);
        if (webView != null) {
            webView.evaluateJavascript("window.__setInsets && window.__setInsets(" + json + ")", null);
        }
    }

    // ------------------------------------------------------------------ puente

    private void resolveJs(String callId, boolean ok, String json) {
        String script = "window.__nativeResolve(" + JSONObject.quote(callId) + "," + ok + ","
                + JSONObject.quote(json) + ")";
        runOnUiThread(() -> {
            if (webView != null) webView.evaluateJavascript(script, null);
        });
    }

    // ------------------------------------------------------------------ botón Atrás

    /** La interfaz web decide: cierra un diálogo, regresa de pantalla o deja salir de la app. */
    private void handleBack() {
        if (webView == null) {
            finish();
            return;
        }
        webView.evaluateJavascript("window.MiStockApp ? window.MiStockApp.handleBack() : false", result -> {
            if (!"true".equals(result)) finish();
        });
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        handleBack();
    }

    @Override
    protected void onDestroy() {
        if (Build.VERSION.SDK_INT >= 33 && backCallback != null) {
            getOnBackInvokedDispatcher().unregisterOnBackInvokedCallback(backCallback);
        }
        if (bridge != null) bridge.shutdown();
        if (webView != null) {
            webView.removeJavascriptInterface("MiStockNative");
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }
}
