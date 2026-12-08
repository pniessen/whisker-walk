package org.whiskerwalk.app

import android.content.Context
import android.graphics.Color
import android.os.Handler
import android.os.Looper
import android.view.Gravity
import android.view.View
import android.widget.FrameLayout
import android.widget.ImageView

/**
 * The native loading view: the same cat on the splash colour as the page's own boot splash (index.html),
 * drawn the moment the app opens, so the first seconds of a cold start (the WebView starting and the game's
 * scripts being read) are never a blank colour. It sits over the web view and fades away when the page
 * says its splash has painted (`window.WhiskerAndroid.painted()`). The iOS twin is LaunchCover.swift.
 */
class LaunchCover(context: Context) : FrameLayout(context) {
    private val handler = Handler(Looper.getMainLooper())
    private var hiding = false

    init {
        setBackgroundColor(Color.parseColor("#1C2431"))
        isClickable = false
        importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS // the page's splash is read aloud
        val cat = ImageView(context).apply {
            setImageResource(R.drawable.launch_cat)
            scaleType = ImageView.ScaleType.FIT_CENTER
        }
        val size = (220 * resources.displayMetrics.density).toInt()
        addView(cat, LayoutParams(size, size, Gravity.CENTER))
        // If the page never says it (a failed load), the cover goes anyway, so it can never trap anyone.
        handler.postDelayed({ hide() }, FALLBACK_MS)
    }

    /** Fades away once, then is removed from its parent. Safe to call from the main thread any number of times. */
    fun hide() {
        if (hiding) return
        hiding = true
        handler.removeCallbacksAndMessages(null)
        animate().alpha(0f).setDuration(FADE_MS).withEndAction {
            (parent as? FrameLayout)?.removeView(this)
        }.start()
    }

    companion object {
        const val FALLBACK_MS = 20_000L
        const val FADE_MS = 250L
        const val PAINTED = "painted"
    }
}
