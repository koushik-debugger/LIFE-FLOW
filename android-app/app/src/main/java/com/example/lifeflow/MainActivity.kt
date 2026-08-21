package com.example.lifeflow

import android.Manifest
import android.content.pm.PackageManager
import android.os.Bundle
import android.webkit.*
import androidx.activity.ComponentActivity
import androidx.core.app.ActivityCompat
import androidx.core.content.ContextCompat

class MainActivity : ComponentActivity() {

    private lateinit var webView: WebView
    private val LOCATION_PERMISSION_REQUEST = 1001

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        
        webView = WebView(this)
        setContentView(webView)

        setupWebView()
        requestPermissions()

        val defaultUrl = "http://10.0.2.2:5000"
        val targetUrl = intent.getStringExtra("TARGET_URL") ?: defaultUrl
        webView.loadUrl(targetUrl)
    }

    private fun setupWebView() {
        val settings = webView.settings
        settings.javaScriptEnabled = true
        settings.domStorageEnabled = true
        settings.setGeolocationEnabled(true)
        settings.allowFileAccess = true
        settings.allowContentAccess = true
        settings.mixedContentMode = WebSettings.MIXED_CONTENT_ALWAYS_ALLOW
        settings.useWideViewPort = true
        settings.loadWithOverviewMode = true

        webView.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(view: WebView?, request: WebResourceRequest?): Boolean {
                return false
            }

            override fun onReceivedError(
                view: WebView?,
                request: WebResourceRequest?,
                error: WebResourceError?
            ) {
                // If main page load fails due to host offline, show built-in offline QR & Download page
                if (request?.isForMainFrame == true) {
                    val fallbackHtml = """
                        <!DOCTYPE html>
                        <html>
                        <head>
                            <meta name="viewport" content="width=device-width, initial-scale=1.0">
                            <style>
                                body { font-family: sans-serif; background: #0b0f19; color: #f8fafc; text-align: center; padding: 2rem 1rem; }
                                .card { background: #151c2c; border-radius: 16px; padding: 2rem 1.5rem; max-width: 400px; margin: auto; border: 1px solid rgba(255,255,255,0.1); }
                                h1 { color: #ef233c; font-size: 1.8rem; margin-bottom: 0.5rem; }
                                p { color: #94a3b8; font-size: 0.95rem; margin-bottom: 1.5rem; }
                                img { width: 220px; height: 220px; border-radius: 12px; border: 2px solid #d90429; padding: 8px; background: #0b0f19; margin-bottom: 1.5rem; }
                                .btn { background: #d90429; color: #fff; border: none; padding: 0.8rem 1.5rem; border-radius: 10px; font-weight: bold; cursor: pointer; text-decoration: none; display: inline-block; }
                            </style>
                        </head>
                        <body>
                            <div class="card">
                                <h1>🩸 LifeFlow App</h1>
                                <p>Connecting Voluntary Donors in Real-Time</p>
                                <img src="file:///android_asset/qr-download.png" alt="LifeFlow APK QR Code" />
                                <p>Scan this QR Code on any phone to download & share the LifeFlow APK!</p>
                                <a href="javascript:location.reload()" class="btn">🔄 Reconnect Server</a>
                            </div>
                        </body>
                        </html>
                    """.trimIndent()
                    view?.loadDataWithBaseURL("file:///android_asset/", fallbackHtml, "text/html", "UTF-8", null)
                }
            }
        }

        webView.webChromeClient = object : WebChromeClient() {
            override fun onGeolocationPermissionsShowPrompt(
                origin: String?,
                callback: GeolocationPermissions.Callback?
            ) {
                callback?.invoke(origin, true, false)
            }
        }
    }

    private fun requestPermissions() {
        if (ContextCompat.checkSelfPermission(this, Manifest.permission.ACCESS_FINE_LOCATION) != PackageManager.PERMISSION_GRANTED) {
            ActivityCompat.requestPermissions(
                this,
                arrayOf(Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION),
                LOCATION_PERMISSION_REQUEST
            )
        }
    }

    @Deprecated("Deprecated in Java")
    override fun onBackPressed() {
        if (webView.canGoBack()) {
            webView.goBack()
        } else {
            super.onBackPressed()
        }
    }
}
