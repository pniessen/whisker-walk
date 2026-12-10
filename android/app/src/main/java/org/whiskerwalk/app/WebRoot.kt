package org.whiskerwalk.app

import android.net.Uri

/**
 * Where the bundled game lives. The build (`npm run build:android`) puts the game in `assets/web`, and
 * androidx.webkit's WebViewAssetLoader serves it from a real https origin, which the page sees as its
 * own: localStorage, fetch, workers and modules behave as on a website, and the page's CSP `'self'`
 * matches (docs/csp.md). The iOS twin is WebRoot.swift and AppScheme.swift.
 */
object WebRoot {
    /** The loader's own reserved host: it is never sent over the network. */
    const val HOST = "appassets.androidplatform.net"
    const val ORIGIN = "https://$HOST"
    /** Assets are served under /assets/, so the game is /assets/web/ in the asset folder. */
    const val ASSET_PREFIX = "/assets/"
    const val START_URL = "$ORIGIN/assets/web/index.html"

    /** Whether a URL is the game's own origin (https, that host, nothing sneaky in front of it). */
    fun isOwn(uri: Uri?): Boolean =
        uri != null && uri.scheme == "https" && uri.host == HOST && uri.port == -1 && uri.userInfo == null
}
