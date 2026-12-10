package org.whiskerwalk.app

/**
 * What to do after Android ends the web view's renderer process (memory pressure on an older phone,
 * usually while the app is in the background). The iOS twin is CrashRecovery.swift.
 */
enum class CrashRecovery {
    /** The game page was showing: load it again (the save is in localStorage and is kept). */
    RELOAD,
    /** The process died before the game page had loaded: load the game from the start. */
    LOAD_START;

    companion object {
        fun action(currentUrl: String?): CrashRecovery =
            if (currentUrl != null && currentUrl.startsWith(WebRoot.ORIGIN)) RELOAD else LOAD_START
    }
}

/**
 * A renderer that keeps dying right after it starts must not loop forever (and drain a battery): after
 * [MAX_PER_WINDOW] recoveries inside [WINDOW_MS] it stops and leaves the blank page for a grown-up.
 */
class CrashBudget(private val now: () -> Long = { System.currentTimeMillis() }) {
    private val times = ArrayDeque<Long>()

    fun allow(): Boolean {
        val t = now()
        while (times.isNotEmpty() && t - times.first() > WINDOW_MS) times.removeFirst()
        if (times.size >= MAX_PER_WINDOW) return false
        times.addLast(t)
        return true
    }

    companion object {
        const val MAX_PER_WINDOW = 3
        const val WINDOW_MS = 60_000L
    }
}
