package org.whiskerwalk.app

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

/** Pure rules only (no Android framework calls), so `./gradlew testDebugUnitTest` runs them on the JVM. */
class ShellRulesTest {
    @Test fun hapticWordsAreTheFiveTheGameSends() {
        assertEquals(HapticKind.PURR, HapticKind.from("purr"))
        assertNull(HapticKind.from("buzz"))
        assertNull(HapticKind.from(null))
        for (k in HapticKind.entries) assertEquals(k.timings.size, k.amplitudes.size)
    }

    @Test fun modelIsCleaned() {
        assertEquals("Pixel-8-Pro", DeviceProfile.cleanModel("Pixel 8 Pro"))
        assertEquals(32, DeviceProfile.cleanModel("x".repeat(80)).length)
    }

    @Test fun thermalNamesMatchIos() {
        assertEquals("nominal", DeviceProfile.thermalName(0))
        assertEquals("fair", DeviceProfile.thermalName(2))
        assertEquals("serious", DeviceProfile.thermalName(3))
        assertEquals("critical", DeviceProfile.thermalName(5))
    }

    @Test fun profileJsonKeepsTheFixedKeyOrder() {
        val p = DeviceProfile("Pixel-8", 7.4, "nominal", false, true)
        assertEquals("{\"haptics\":true,\"lowPower\":false,\"memoryGB\":7.4,\"model\":\"Pixel-8\",\"thermal\":\"nominal\"}", p.json())
    }

    @Test fun crashRecoveryReloadsOnlyTheGamePage() {
        assertEquals(CrashRecovery.RELOAD, CrashRecovery.action(WebRoot.START_URL))
        assertEquals(CrashRecovery.LOAD_START, CrashRecovery.action(null))
    }

    @Test fun crashBudgetStopsALoop() {
        var t = 0L
        val budget = CrashBudget { t }
        repeat(CrashBudget.MAX_PER_WINDOW) { assertTrue(budget.allow()) }
        assertFalse(budget.allow())
        t += CrashBudget.WINDOW_MS + 1
        assertTrue(budget.allow())
    }
}
