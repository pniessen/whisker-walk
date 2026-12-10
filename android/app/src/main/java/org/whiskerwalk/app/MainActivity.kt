package org.whiskerwalk.app

import android.annotation.SuppressLint
import android.app.Activity
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.ApplicationInfo
import android.graphics.Bitmap
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.os.PowerManager
import android.view.View
import android.view.WindowManager
import android.webkit.JavascriptInterface
import android.webkit.RenderProcessGoneDetail
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import androidx.webkit.WebViewAssetLoader
import androidx.webkit.WebViewCompat
import androidx.webkit.WebViewFeature

/**
 * The game, full screen, with nothing browser-like around it (the iOS twin is GameViewController.swift):
 * one WebView over a [LaunchCover], loading the bundled build offline from [WebRoot.START_URL].
 * It keeps the screen awake while the game is open (as iOS does), and recovers from a dead renderer.
 */
class MainActivity : Activity() {
    private lateinit var root: FrameLayout
    private var webView: WebView? = null
    private var cover: LaunchCover? = null
    private val main = Handler(Looper.getMainLooper())
    private lateinit var haptics: HapticPlayer
    private lateinit var assetLoader: WebViewAssetLoader
    private val crashBudget = CrashBudget()
    private var thermalListener: Any? = null
    private var powerReceiver: BroadcastReceiver? = null

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        haptics = HapticPlayer(this)
        assetLoader = WebViewAssetLoader.Builder()
            .setDomain(WebRoot.HOST)
            .addPathHandler(WebRoot.ASSET_PREFIX, WebViewAssetLoader.AssetsPathHandler(this))
            .build()

        // Full screen, drawn under the status and navigation bars and the camera cut-out; swipe from an
        // edge shows the bars for a moment.
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        WindowCompat.setDecorFitsSystemWindows(window, false)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            window.attributes.layoutInDisplayCutoutMode =
                WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES
        }

        root = FrameLayout(this).apply { setBackgroundColor(getColor(R.color.launch_background)) }
        setContentView(root)
        startGame()
        watchDevice()
    }

    /** Makes the web view (again, after a crash) and loads the game, with the cover over it until it paints. */
    @SuppressLint("SetJavaScriptEnabled")
    private fun startGame(url: String = WebRoot.START_URL) {
        val view = WebView(this)
        view.setBackgroundColor(getColor(R.color.launch_background))
        view.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true // the save lives in localStorage
            allowFileAccess = false
            allowContentAccess = false
            mediaPlaybackRequiresUserGesture = false
            setSupportZoom(false)
            builtInZoomControls = false
        }
        if ((applicationInfo.flags and ApplicationInfo.FLAG_DEBUGGABLE) != 0) {
            WebView.setWebContentsDebuggingEnabled(true) // chrome://inspect, debug builds only
        }
        view.isLongClickable = false
        view.setOnLongClickListener { true }
        view.overScrollMode = View.OVER_SCROLL_NEVER
        view.isVerticalScrollBarEnabled = false
        view.isHorizontalScrollBarEnabled = false

        view.addJavascriptInterface(Bridge(), "WhiskerAndroid")
        installBootScript(view)
        view.webViewClient = GameClient()

        webView = view
        root.removeAllViews()
        root.addView(view, FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT))
        val newCover = LaunchCover(this)
        cover = newCover
        root.addView(newCover, FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT))
        view.loadUrl(url)
    }

    /** The device profile, before any of the game's own code runs. */
    private fun installBootScript(view: WebView) {
        val script = DeviceProfile.current(this, haptics.available).bootScript()
        if (WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT)) {
            WebViewCompat.addDocumentStartJavaScript(view, script, setOf(WebRoot.ORIGIN))
        } else {
            bootScriptFallback = script // an old WebView: set it as the page starts (GameClient.onPageStarted)
        }
    }
    private var bootScriptFallback: String? = null

    /** What the page can call: `window.WhiskerAndroid.haptic(word)` and `.painted()`. Only our own origin is ever loaded. */
    private inner class Bridge {
        @JavascriptInterface
        fun haptic(word: String?) {
            val kind = HapticKind.from(word) ?: return
            haptics.play(kind)
        }

        @JavascriptInterface
        fun painted() {
            main.post { cover?.hide() }
        }
    }

    private inner class GameClient : WebViewClient() {
        override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest): WebResourceResponse? =
            assetLoader.shouldInterceptRequest(request.url)

        override fun onPageStarted(view: WebView, url: String?, favicon: Bitmap?) {
            bootScriptFallback?.let { if (WebRoot.isOwn(Uri.parse(url))) view.evaluateJavascript(it, null) }
        }

        override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
            val rule = NavigationRule.decide(request.url, tapped = request.hasGesture(), mainFrame = request.isForMainFrame)
            if (rule == NavigationRule.OPEN_EXTERNALLY) openExternally(request.url)
            return rule != NavigationRule.ALLOW // true: the web view must not load it
        }

        override fun onRenderProcessGone(view: WebView, detail: RenderProcessGoneDetail): Boolean {
            // The renderer was killed (memory pressure). The old view is dead: make a new one and load the
            // game again; the save is in localStorage and is kept. Returning true says "handled".
            val shown = view.url
            val url = if (CrashRecovery.action(shown) == CrashRecovery.RELOAD && WebRoot.isOwn(Uri.parse(shown))) shown!! else WebRoot.START_URL
            (view.parent as? FrameLayout)?.removeView(view)
            view.destroy()
            webView = null
            if (crashBudget.allow()) startGame(url)
            return true
        }
    }

    private fun openExternally(uri: Uri) {
        try {
            startActivity(Intent(Intent.ACTION_VIEW, uri).addCategory(Intent.CATEGORY_BROWSABLE).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
        } catch (_: RuntimeException) {
            // Nothing can open it: nothing happens.
        }
    }

    // MARK: Device profile updates (thermal state, Battery Saver, memory)

    private fun sendProfile(memoryWarning: Boolean = false) {
        val script = DeviceProfile.current(this, haptics.available).eventScript(memoryWarning)
        main.post { webView?.evaluateJavascript(script, null) }
    }

    private fun watchDevice() {
        val power = getSystemService(Context.POWER_SERVICE) as PowerManager
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            val listener = PowerManager.OnThermalStatusChangedListener { sendProfile() }
            power.addThermalStatusListener(listener)
            thermalListener = listener
        }
        val receiver = object : BroadcastReceiver() {
            override fun onReceive(context: Context?, intent: Intent?) = sendProfile()
        }
        registerReceiver(receiver, IntentFilter(PowerManager.ACTION_POWER_SAVE_MODE_CHANGED))
        powerReceiver = receiver
    }

    @Deprecated("Memory warnings reach the game as a whisker-device event with memoryWarning: true")
    override fun onTrimMemory(level: Int) {
        super.onTrimMemory(level)
        if (level >= TRIM_MEMORY_RUNNING_LOW) sendProfile(memoryWarning = true)
    }

    // MARK: Lifecycle

    override fun onResume() {
        super.onResume()
        hideBars()
        webView?.onResume()
    }

    override fun onPause() {
        webView?.onPause()
        super.onPause()
    }

    override fun onWindowFocusChanged(hasFocus: Boolean) {
        super.onWindowFocusChanged(hasFocus)
        if (hasFocus) hideBars()
    }

    private fun hideBars() {
        val controller = WindowInsetsControllerCompat(window, window.decorView)
        controller.systemBarsBehavior = WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
        controller.hide(WindowInsetsCompat.Type.systemBars())
    }

    /** Back does not close the game under a child's thumb; it sends the app to the background, and the game stays as it was. */
    @Deprecated("Deprecated in Java")
    override fun onBackPressed() {
        moveTaskToBack(true)
    }

    override fun onDestroy() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            (thermalListener as? PowerManager.OnThermalStatusChangedListener)?.let {
                (getSystemService(Context.POWER_SERVICE) as PowerManager).removeThermalStatusListener(it)
            }
        }
        powerReceiver?.let { unregisterReceiver(it) }
        webView?.destroy()
        webView = null
        super.onDestroy()
    }
}
