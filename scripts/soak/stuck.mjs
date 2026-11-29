// The stuck notice and the frozen-page watch, the pure part (soak fix 4). A second injected context loss inside
// 60 s gives the game's designed "stuck" notice and stops its loop; that ends the fault episode, so the driver
// recovers the way a player would (click "Start again"), and if the page does not come back, opens a fresh tab
// (new session, same seed and place). A page whose frames stop for FROZEN_MAX_MS outside a planned fault ends the
// run as a harness problem instead of idling for hours. test/soakstuck.test.js pins this file.
export const RECOVER_SETTLE_MS = 45e3;   // after each recovery step the game has this long to draw again
export const RECOVER_FRAMES = 60;        // frames that must pass to call the page alive again
export const FROZEN_MAX_MS = 120e3;      // frames not advancing this long, outside a planned fault: harness
export const FROZEN_KIND = 'frames-frozen';
export const FROZEN_MESSAGE = `no frames for ${FROZEN_MAX_MS / 1000} s outside a planned fault: the page is dead or hung (harness problem, not a build verdict)`;
export const RECOVERED_KIND = 'expected-stuck-recovered';

// Steps: 'click' (the notice's own button) -> 'reopen' (a new tab, same URL) -> 'failed'.
// poll() returns null (nothing to do), { act: 'click' | 'reopen' }, { done: true } or { failed: true }.
export function createStuckRecovery({ now = Date.now, settleMs = RECOVER_SETTLE_MS, needFrames = RECOVER_FRAMES } = {}) {
  let step = null; let since = 0; let base = 0; let count = 0; let started = false;
  return {
    get active() { return step !== null; },
    get recovered() { return count; },
    // the notice showed; frames: the page's frame count now
    begin(frames) { step = 'click'; since = now(); base = frames ?? 0; started = false; },
    poll({ frames, phase }) {
      if (step === null) return null;
      if (!started) { started = true; return { act: step }; }
      // alive again: the walk is drawing and the counter moved well away from the dead value (a reload also resets it)
      if (phase === 'walk' && Math.abs((frames ?? 0) - base) >= needFrames) { step = null; count += 1; return { done: true }; }
      if (now() - since < settleMs) return null;
      if (step === 'click') { step = 'reopen'; since = now(); base = frames ?? 0; return { act: 'reopen' }; }
      step = null;
      return { failed: true };
    },
    // after a reopen the page counter starts at 0: judge from there
    rebase(frames = 0) { base = frames; },
  };
}

// Frames that do not advance for maxMs, outside a planned fault, outside a recovery. planned: a fault is in
// progress, the page is held or being reopened, a reload is expected. Only judges once the walk has been seen.
export function createFrameWatch({ now = Date.now, maxMs = FROZEN_MAX_MS } = {}) {
  let lastFrames = null; let movedAt = now();
  return {
    // true when the frames have been frozen too long
    update({ frames, planned = false, walkSeen = true }) {
      const t = now();
      if (planned || !walkSeen || lastFrames === null || frames !== lastFrames) { lastFrames = frames; movedAt = t; return false; }
      return t - movedAt > maxMs;
    },
    reset() { lastFrames = null; movedAt = now(); },
  };
}
