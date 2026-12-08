package org.whiskerwalk.app

import android.app.ActivityManager
import android.content.Context
import android.os.Build
import android.os.PowerManager
import java.util.Locale

/**
 * What the game is told about the device, so it can choose graphics for the hardware (the game's side is
 * src/render/deviceprofile.js; the iOS twin is DeviceProfile.swift). The page reads one frozen object,
 * `window.__whiskerDevice`, before the game boots (bootScript), and a `whisker-device` event when something
 * changes (eventScript). Pure functions of plain values, so they are unit-tested without a phone.
 */
data class DeviceProfile(
    /** Build.MODEL cleaned to letters, digits, comma, dash and underscore (spaces become dashes). */
    val model: String,
    /** Physical memory in GB, to one decimal. */
    val memoryGB: Double,
    /** nominal, fair, serious or critical. */
    val thermal: String,
    /** Battery Saver. */
    val lowPower: Boolean,
    /** Whether the phone has a vibration motor (HapticPlayer.available). */
    val haptics: Boolean,
) {
    /** The profile as JSON, keys in the same fixed order as iOS. Nothing here needs escaping: see [cleanModel]. */
    fun json(memoryWarning: Boolean = false): String {
        val warning = if (memoryWarning) "\"memoryWarning\":true," else ""
        val memory = String.format(Locale.US, "%.1f", memoryGB)
        return "{\"haptics\":$haptics,\"lowPower\":$lowPower,\"memoryGB\":$memory,$warning\"model\":\"$model\",\"thermal\":\"$thermal\"}"
    }

    /** Runs at document start, before any of the game's own code. */
    fun bootScript(): String = "window.$GLOBAL_NAME = Object.freeze(${json()});"

    /** Runs when something changes while the game is open. */
    fun eventScript(memoryWarning: Boolean = false): String =
        "(function () { window.$GLOBAL_NAME = Object.freeze(${json()}); " +
            "window.dispatchEvent(new CustomEvent('$EVENT_NAME', { detail: Object.freeze(${json(memoryWarning)}) })); })();"

    companion object {
        const val GLOBAL_NAME = "__whiskerDevice"
        const val EVENT_NAME = "whisker-device"

        fun cleanModel(raw: String): String =
            raw.replace(' ', '-')
                .filter { it.code < 128 && (it.isLetterOrDigit() || it == ',' || it == '-' || it == '_') }
                .take(32)

        fun memoryGB(bytes: Long): Double = Math.round(bytes / 1_073_741_824.0 * 10) / 10.0

        /** PowerManager.THERMAL_STATUS_*: 0 none, 1 light, 2 moderate, 3 severe, 4 critical, 5 emergency, 6 shutdown. */
        fun thermalName(status: Int): String = when {
            status >= 4 -> "critical"
            status == 3 -> "serious"
            status == 2 -> "fair"
            else -> "nominal"
        }

        fun current(context: Context, haptics: Boolean): DeviceProfile {
            val memory = ActivityManager.MemoryInfo()
            (context.getSystemService(Context.ACTIVITY_SERVICE) as ActivityManager).getMemoryInfo(memory)
            val power = context.getSystemService(Context.POWER_SERVICE) as PowerManager
            val thermal = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) power.currentThermalStatus else 0
            return DeviceProfile(
                model = cleanModel(Build.MODEL ?: ""),
                memoryGB = memoryGB(memory.totalMem),
                thermal = thermalName(thermal),
                lowPower = power.isPowerSaveMode,
                haptics = haptics,
            )
        }
    }
}
