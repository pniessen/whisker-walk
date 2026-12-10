package org.whiskerwalk.app

import android.content.Context
import android.os.Build
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager

/**
 * The game's few small vibrations. The page (src/haptics.js) chooses the moments, keeps them sparse,
 * rate-limits them and owns the purr's rhythm; it calls `window.WhiskerAndroid.haptic(word)` and this
 * plays the word. The iOS twin is Haptics.swift, with the same five words.
 */
enum class HapticKind(val word: String) {
    TAP("tap"),
    DOUBLE("double"),
    SUCCESS("success"),
    HIT("hit"),
    PURR("purr");

    /** Buzz, pause, buzz... in milliseconds (starting with a pause of 0), and an amplitude per entry. */
    val timings: LongArray
        get() = when (this) {
            TAP -> longArrayOf(0, 12)
            DOUBLE -> longArrayOf(0, 12, 80, 12)
            SUCCESS -> longArrayOf(0, 16, 70, 16, 70, 34)
            HIT -> longArrayOf(0, 30)
            PURR -> longArrayOf(0, 10)
        }

    /** Strong enough to feel, soft enough that a purr is felt and not knocked. 0 means a pause. */
    val amplitudes: IntArray
        get() = when (this) {
            TAP -> intArrayOf(0, 160)
            DOUBLE -> intArrayOf(0, 160, 0, 160)
            SUCCESS -> intArrayOf(0, 200, 0, 200, 0, 255)
            HIT -> intArrayOf(0, 230)
            PURR -> intArrayOf(0, 90)
        }

    companion object {
        /** The page's word as a kind, or null for anything else, which is ignored. */
        fun from(word: String?): HapticKind? {
            if (word == null || word.length > 16) return null
            return entries.firstOrNull { it.word == word }
        }
    }
}

class HapticPlayer(context: Context) {
    private val vibrator: Vibrator? =
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            (context.getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as? VibratorManager)?.defaultVibrator
        } else {
            @Suppress("DEPRECATION")
            context.getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator
        }

    /** Whether this device has a motor at all; the device profile tells the page (so no switch is offered if not). */
    val available: Boolean get() = vibrator?.hasVibrator() == true

    fun play(kind: HapticKind) {
        val v = vibrator ?: return
        if (!v.hasVibrator()) return
        try {
            val hasAmplitude = Build.VERSION.SDK_INT < Build.VERSION_CODES.O || v.hasAmplitudeControl()
            val effect = if (hasAmplitude) {
                VibrationEffect.createWaveform(kind.timings, kind.amplitudes, -1)
            } else {
                VibrationEffect.createWaveform(kind.timings, -1)
            }
            v.vibrate(effect)
        } catch (_: RuntimeException) {
            // A missed buzz, nothing more.
        }
    }
}
