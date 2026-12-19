// What depends on the device: Auto quality, the app's device news, the performance readout and haptics. Lifted out of
// init() (src/main.js), called where the block stood. The performance log is made later, so it arrives as a thunk.
import { createQualityAdapter } from '../game/adaptquality.js';
import { parseForcedRung, boardRungFor } from '../render/quality.js';
import { readDeviceProfile, DEVICE_EVENT } from '../render/deviceprofile.js';
import { releaseThumbnails } from '../thumbnails.js';
import { createLazyPerfHud } from '../ui/perfhudlazy.js';
import { createHaptics } from '../haptics.js';
import { diagnostics } from '../diagnostics.js';
import { BUILD_STAMP } from '../buildstamp.js';

/** @typedef {{ renderer: import('three').WebGLRenderer, composerRig: ReturnType<typeof import('../game/composer.js').createComposerRig> }} Draw */
/** @typedef {{ storage: Storage, settings: ReturnType<typeof import('../settings.js').createSettings>, coarse: boolean }} Deps */
/** @typedef {{ getPerfLog: () => ReturnType<typeof import('../perflog.js').startPerfLog> | null }} Late */

/** @param {Draw & Deps & Late} deps */
export function createDeviceBits({ renderer, composerRig, storage, settings, coarse, getPerfLog }) {
  // Adaptive Auto quality: every device starts a walk on the high rung and
  // steps down live if its frames stay slow; the step is remembered per
  // device in localStorage['whisker-walk-adapt'] (never the save).
  // ?rung=N holds Auto on rung N for this page load (testing; never saved). The Board console builds (src/board/) hold a rung per place (boardRungFor).
  const qualityAdapter = createQualityAdapter({
    renderer, composerRig, storage,
    forcedRung: parseForcedRung(location.search) ?? (__BOARD__ ? boardRungFor : null),
    // What the iPhone and iPad app says it is running on; null in a browser.
    device: readDeviceProfile(window),
  });
  // The app's news about the device while the game is open: running hot, Low
  // Power Mode, memory short. Never fired in a browser. A memory warning also
  // lets go of the menu pictures (thumbnails.js), which are remade on demand.
  window.addEventListener(DEVICE_EVENT, (e) => {
    getPerfLog()?.onDevice(e.detail);
    qualityAdapter.deviceChanged(e.detail);
    if (e.detail?.memoryWarning === true) releaseThumbnails();
  });
  const perfHud = createLazyPerfHud({ renderer, settings, coarse, adapter: qualityAdapter, diagnostics, build: BUILD_STAMP });
  // Haptics (src/haptics.js): the app's bridge on an iPhone (an iPad in the
  // app says it has no Taptic Engine, so stays still), navigator.vibrate on a
  // touch device that has it (desktop Chrome has the function but no motor,
  // hence `coarse`), else nothing. The game's moments reach it through the
  // bus (init), never from game code directly.
  const haptics = createHaptics({
    bridge: window.webkit?.messageHandlers?.haptic ?? null,
    deviceHaptics: readDeviceProfile(window)?.haptics === true,
    vibrate: coarse && typeof navigator.vibrate === 'function' ? (/** @type {number | number[]} */ pattern) => navigator.vibrate(pattern) : null,
    now: () => performance.now(),
    enabled: settings.get('haptics'),
  });
  return { qualityAdapter, perfHud, haptics };
}
