package org.whiskerwalk.app

import android.net.Uri

/**
 * What to do with a page navigation (a link, a redirect, window.open). Network requests the game makes
 * itself, such as cloud saves and walking together, are not navigations and never pass through here.
 * The iOS twin is NavigationRule.swift, and the rules are the same.
 */
enum class NavigationRule {
    /** Load it in the game's web view. */
    ALLOW,
    /** Hand it to Android: web links open in the browser, mailto/tel in their apps. */
    OPEN_EXTERNALLY,
    /** Refuse it. */
    CANCEL;

    companion object {
        fun decide(uri: Uri?): NavigationRule {
            if (uri == null) return CANCEL
            if (WebRoot.isOwn(uri)) return ALLOW
            return when (uri.scheme?.lowercase()) {
                "about" -> ALLOW
                "http", "https", "mailto", "tel" -> OPEN_EXTERNALLY
                else -> CANCEL
            }
        }

        /**
         * The same, for a navigation the page started: an outside link leaves the app only when a person
         * tapped a link in the game's own page. A script, a redirect or a frame cannot send a child to
         * the browser, Mail or the phone (security audit F10).
         */
        fun decide(uri: Uri?, tapped: Boolean, mainFrame: Boolean): NavigationRule {
            val rule = decide(uri)
            return if (rule == OPEN_EXTERNALLY && !(tapped && mainFrame)) CANCEL else rule
        }
    }
}
