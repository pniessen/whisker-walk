// What a quality step changes in the walk that is running: the pixel ratio, the
// live changes of each rung and their fades. Lifted out of createQualityAdapter
// (adaptquality.js, which decides WHEN a step is taken).
import { LADDER, BARE_RUNG, BARE } from '../render/quality.js';
import { setBareGate } from '../render/baregate.js';
import { BLOOM_STRENGTH } from './composer.js';
import { trimShadowCasters } from '../render/rig.js';

export const BLOOM_FADE_MS = 1500;
// The step to the lite rung fades the real shadows out the way rung 2 fades
// the bloom, and for the same reason: every shadow in view vanishing in one
// frame is a pop a child sees; a second and a half of them thinning is not.
export const SHADOW_FADE_MS = 1500;

// TRIAL (2026-11-30, to revert or keep after one reading): inside the iPhone/iPad app only (a device profile at
// boot), the bare rung draws at 0.5 instead of BARE's 0.75. Charlie's iPad 7 spends about 30 of its ~40 ms frame
// waiting on the graphics side at 0.75; one Gorge walk at 0.5 says whether that cost is pixels (the wait falls to
// about 13-15 ms, 44% of the pixels) or fixed per frame (it barely moves). The perf log's pxRatio column tells
// the two readings apart. Browsers keep 0.75, and BARE itself is unchanged (quality.test.js pins it at 0.6 or more).
export const BARE_APP_TRIAL_CAP = 0.5;

/** @typedef {{ scene?: import('three').Scene, useComposer?: boolean, shadows?: { stop(): void, setStrength(k: number): void } }} LiveSession */

/**
 * @param {{ renderer: { getPixelRatio(): number, setPixelRatio(pr: number): void },
 *   composerRig: { setPixelRatio(pr: number): void, setBloomStrength(k: number): void },
 *   devicePixelRatio: () => number, deviceAtBoot: unknown }} deps
 */
export function createLiveSteps({ renderer, composerRig, devicePixelRatio, deviceAtBoot }) {
  let fadeSession = /** @type {LiveSession | null} */ (null); // the session a fade belongs to, or null
  let fadeStart = 0;
  let fadeKind = 'bloom'; // 'bloom' (rung 2) or 'shadows' (rung 5)

  // setPixelRatio reassigns canvas.width, which clears the drawing buffer, so
  // an unchanged ratio (a dpr-1 desktop stepping to rung 1) touches neither.
  // The composer is only ever set here, beside the renderer, and is built
  // from the renderer's ratio, so the two cannot drift apart while skipped.
  function applyPixelRatio(/** @type {{ bare?: boolean, pixelRatioCap: number }} */ tier) {
    const cap = tier.bare && deviceAtBoot ? Math.min(tier.pixelRatioCap, BARE_APP_TRIAL_CAP) : tier.pixelRatioCap;
    const pr = Math.min(devicePixelRatio(), cap);
    if (pr === renderer.getPixelRatio()) return;
    renderer.setPixelRatio(pr);
    composerRig.setPixelRatio(renderer.getPixelRatio());
  }

  // What a step to rung `to` changes in the walk that is running (the table
  // at the top of adaptquality.js). Everything else about the rung waits for
  // the next walk to be built on it.
  function applyLive(/** @type {number} */ to, /** @type {LiveSession} */ session, /** @type {number} */ nowMs) {
    const tier = LADDER[to] ?? BARE;
    if (to === BARE_RUNG) {
      applyPixelRatio(BARE);
      setBareGate(null, true, session?.scene);
    } else if (to === 1) {
      applyPixelRatio(tier);
    } else if (to === 2) {
      fadeSession = session;
      fadeStart = nowMs;
      fadeKind = 'bloom';
    } else if (to === 4) {
      if (session.scene) trimShadowCasters(session.scene, tier.shadowMinPart);
    } else if (to === 5) {
      // The pixels at once (as rung 1 does), the shadows over SHADOW_FADE_MS.
      applyPixelRatio(tier);
      fadeSession = session;
      fadeStart = nowMs;
      fadeKind = 'shadows';
    }
    // to === LOW_RUNG: nothing live; the next walk starts there.
  }

  // One frame of a running fade, for `session`'s frame. True on the frame it
  // finishes. Another session's frame leaves it alone. Allocates nothing.
  function stepFade(/** @type {LiveSession} */ session, /** @type {number} */ nowMs) {
    if (session !== fadeSession) return false;
    if (fadeKind === 'shadows') {
      // session.shadows is render/shadowfit.js's rig.
      const k = (nowMs - fadeStart) / SHADOW_FADE_MS;
      if (k >= 1) {
        session.shadows?.stop();
        fadeSession = null;
        return true;
      }
      session.shadows?.setStrength(1 - Math.max(0, k));
      return false;
    }
    const k = (nowMs - fadeStart) / BLOOM_FADE_MS;
    if (k >= 1) {
      composerRig.setBloomStrength(0);
      session.useComposer = false;
      fadeSession = null;
      return true;
    }
    composerRig.setBloomStrength(BLOOM_STRENGTH * (1 - Math.max(0, k)));
    return false;
  }

  return {
    applyPixelRatio,
    applyLive,
    stepFade,
    get fading() { return fadeSession !== null; },
    // A fade left over from the last walk belongs to that walk.
    cancelFade() { fadeSession = null; },
  };
}
