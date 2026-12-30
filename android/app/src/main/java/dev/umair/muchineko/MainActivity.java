package dev.umair.muchineko;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.ValueCallback;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.window.OnBackInvokedCallback;
import android.window.OnBackInvokedDispatcher;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.Collections;

/** Single, offline game surface. All requests are resolved from the APK. */
public final class MainActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net";
    private WebView game;

    @Override
    @SuppressLint("SetJavaScriptEnabled")
    public void onCreate(Bundle state) {
        super.onCreate(state);
        Window window = getWindow();
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        if (Build.VERSION.SDK_INT >= 28) {
            WindowManager.LayoutParams lp = window.getAttributes();
            lp.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            window.setAttributes(lp);
        }
        game = new WebView(this);
        game.setBackgroundColor(Color.rgb(240, 234, 221));
        game.setHorizontalScrollBarEnabled(false);
        game.setVerticalScrollBarEnabled(false);
        game.setOverScrollMode(View.OVER_SCROLL_NEVER);
        game.setHapticFeedbackEnabled(false);
        WebSettings settings = game.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setBlockNetworkLoads(true);
        settings.setSupportZoom(false);
        settings.setTextZoom(100);
        settings.setUserAgentString(settings.getUserAgentString() + " MuchinekoApp/1");
        if (Build.VERSION.SDK_INT >= 33) settings.setAlgorithmicDarkeningAllowed(false);
        else if (Build.VERSION.SDK_INT >= 29) settings.setForceDark(WebSettings.FORCE_DARK_OFF);
        game.setWebViewClient(new BundledContent());
        setContentView(game);
        fullscreen();
        if (Build.VERSION.SDK_INT >= 33) setupBackGesture();
        game.loadUrl("https://" + HOST + "/index.html");
    }

    private final class BundledContent extends WebViewClient {
        @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            return true;
        }
        @Override public boolean shouldOverrideUrlLoading(WebView view, String url) {
            return true;
        }
        @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            Uri uri = request.getUrl();
            String path = uri.getPath();
            if ("https".equals(uri.getScheme()) && HOST.equals(uri.getHost()) && path != null
                    && path.startsWith("/") && !path.contains("..") && !path.contains("\\")) {
                String name = path.substring(1);
                String mime = mimeType(name);
                if (mime != null) {
                    try {
                        InputStream stream = getAssets().open(name);
                        String encoding = mime.startsWith("text/") || mime.startsWith("application/")
                            ? "UTF-8" : null;
                        return new WebResourceResponse(mime, encoding, stream);
                    } catch (IOException ignored) { /* Missing assets are never fetched remotely. */ }
                }
            }
            return new WebResourceResponse("text/plain", "UTF-8", 404, "Missing",
                Collections.<String,String>emptyMap(), new ByteArrayInputStream(new byte[0]));
        }
    }

    private static String mimeType(String file) {
        if (file.endsWith(".html")) return "text/html";
        if (file.endsWith(".css")) return "text/css";
        if (file.endsWith(".js")) return "application/javascript";
        if (file.endsWith(".png")) return "image/png";
        if (file.endsWith(".webp")) return "image/webp";
        if (file.endsWith(".mp3")) return "audio/mpeg";
        if (file.endsWith(".woff2")) return "font/woff2";
        if (file.endsWith(".webmanifest")) return "application/manifest+json";
        if (file.endsWith(".txt")) return "text/plain";
        return null;
    }

    private void fullscreen() {
        Window window = getWindow();
        if (Build.VERSION.SDK_INT >= 30) {
            window.setDecorFitsSystemWindows(false);
            WindowInsetsController controller = window.getInsetsController();
            if (controller != null) {
                controller.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
                controller.hide(WindowInsets.Type.systemBars());
            }
        } else {
            window.getDecorView().setSystemUiVisibility(
                View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN |
                View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN |
                View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
        }
    }

    @Override public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) fullscreen();
    }
    private void setupBackGesture() {
        getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
            OnBackInvokedDispatcher.PRIORITY_DEFAULT,
            new OnBackInvokedCallback() {
                @Override public void onBackInvoked() { back(); }
            });
    }
    @Override public void onBackPressed() { back(); }
    private void back() {
        game.evaluateJavascript("window.muchinekoBack && window.muchinekoBack()",
            new ValueCallback<String>() {
                @Override public void onReceiveValue(String result) {
                    if (!"true".equals(result)) finish();
                }
            });
    }
    @Override protected void onPause() {
        game.evaluateJavascript("window.muchinekoSuspend && window.muchinekoSuspend()", null);
        game.onPause();
        super.onPause();
    }
    @Override protected void onResume() {
        super.onResume();
        game.onResume();
        fullscreen();
    }
    @Override protected void onDestroy() {
        ViewGroup parent = (ViewGroup)game.getParent();
        if (parent != null) parent.removeView(game);
        game.destroy();
        super.onDestroy();
    }
}
