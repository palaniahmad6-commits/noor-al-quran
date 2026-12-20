package com.nooralquran.app;

import android.app.Activity;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.Collections;

public class MainActivity extends Activity {
    private static final String ASSET_HOST = "appassets.androidplatform.net";
    private static final String API_HOST = "api.alquran.cloud";
    private static final String AUDIO_HOST = "cdn.islamic.network";
    private WebView webView;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().setStatusBarColor(Color.rgb(23, 107, 85));
        getWindow().setNavigationBarColor(Color.BLACK);

        webView = new WebView(this);
        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setMediaPlaybackRequiresUserGesture(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setAllowFileAccessFromFileURLs(false);
        settings.setAllowUniversalAccessFromFileURLs(false);
        settings.setJavaScriptCanOpenWindowsAutomatically(false);
        settings.setSupportMultipleWindows(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            settings.setSafeBrowsingEnabled(true);
        }

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return !isLocalAsset(request.getUrl())
                        || !"GET".equalsIgnoreCase(request.getMethod());
            }

            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                if (isLocalAsset(uri) && "GET".equalsIgnoreCase(request.getMethod())) {
                    String assetPath = uri.getPath().substring("/assets/".length());
                    try {
                        InputStream stream = getAssets().open(assetPath);
                        return new WebResourceResponse(
                                mimeType(assetPath), "UTF-8", 200, "OK",
                                Collections.singletonMap("X-Content-Type-Options", "nosniff"), stream);
                    } catch (IOException exception) {
                        return forbidden();
                    }
                }

                if (isAllowedRemoteRequest(uri, request.getMethod())) {
                    return null;
                }
                return forbidden();
            }
        });
        setContentView(webView);
        webView.loadUrl("https://" + ASSET_HOST + "/assets/index.html");
    }

    private static boolean isLocalAsset(Uri uri) {
        if (!"https".equalsIgnoreCase(uri.getScheme())
                || !ASSET_HOST.equalsIgnoreCase(uri.getHost())
                || (uri.getPort() != -1 && uri.getPort() != 443)) {
            return false;
        }
        String path = uri.getPath();
        return "/assets/index.html".equals(path)
                || "/assets/app.js".equals(path)
                || "/assets/styles.css".equals(path)
                || "/assets/fonts/UthmanTN1-Ver10.woff2".equals(path);
    }

    private static boolean isAllowedRemoteRequest(Uri uri, String method) {
        String host = uri.getHost();
        boolean allowedHost = API_HOST.equalsIgnoreCase(host) || AUDIO_HOST.equalsIgnoreCase(host);
        return "https".equalsIgnoreCase(uri.getScheme())
                && allowedHost
                && (uri.getPort() == -1 || uri.getPort() == 443)
                && "GET".equalsIgnoreCase(method);
    }

    private static String mimeType(String path) {
        if (path.endsWith(".html")) return "text/html";
        if (path.endsWith(".js")) return "application/javascript";
        if (path.endsWith(".css")) return "text/css";
        if (path.endsWith(".woff2")) return "font/woff2";
        return "application/octet-stream";
    }

    private static WebResourceResponse forbidden() {
        return new WebResourceResponse(
                "text/plain", "UTF-8", 403, "Forbidden",
                Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
    }

    @Override
    public void onBackPressed() {
        if (webView != null && webView.canGoBack()) {
            webView.goBack();
        } else {
            super.onBackPressed();
        }
    }
}
