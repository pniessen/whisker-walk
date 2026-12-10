package org.whiskerwalk.app

/**
 * Nearby one-tap joining (co-walk): PHASE 2, NOT BUILT. This is only the place it will go.
 *
 * On iOS (Nearby.swift) the shell finds other copies of the app on the local network over Bonjour and the
 * page (src/game/nearby.js) offers a Join button. On Android the page finds no `window.webkit` handler,
 * so `pickBridge` answers null and the game behaves as "no nearby": nothing is advertised or looked for,
 * and a room is joined by typing its code, as in a browser.
 *
 * The plan, when it is built: NsdManager (the same Bonjour service type iOS advertises, so an iPhone and
 * an Android phone can find each other), a `window.WhiskerAndroid.nearby(json)` call from the page and a
 * `whisker-nearby` event back, with the same message shape the page already sanitizes
 * (`{ op: 'advertise' | 'stopAdvertising' | 'browse' | 'stopBrowsing', code, name }`), and the same rule
 * that nothing starts until the page says so. Android 13+ needs the NEARBY_WIFI_DEVICES permission.
 */
object Nearby {
    /** Whether this build can find nearby rooms. The page is not told: it has no bridge to ask. */
    const val AVAILABLE = false
}
