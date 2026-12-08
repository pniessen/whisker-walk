// Where a walk starts: its tier, its rung and what the rung memory holds. Lifted
// out of createQualityAdapter's beginWalk (adaptquality.js).
import { resolveQuality, isAdaptive, BARE_RUNG } from '../render/quality.js';
import { DEFAULT_MEMORY, hasMemory, readMemory, writeMemory, planWalkStart } from '../render/adaptive.js';
import { startRungFor } from '../render/deviceprofile.js';

/** @typedef {import('../types/render.js').AdaptMemory} AdaptMemory */

/**
 * @param {{ override: Parameters<typeof resolveQuality>[0]['override'], reducedMotion: boolean, forced: number | null,
 *   storage: Parameters<typeof readMemory>[0] & Parameters<typeof writeMemory>[0], device: Parameters<typeof startRungFor>[0],
 *   wallClock: () => number, tempWanted: number, tempWhy: () => string }} opts
 */
export function planStart({ override, reducedMotion, forced, storage, device, wallClock, tempWanted, tempWhy }) {
  let adaptive = isAdaptive({ override, reducedMotion });
  let mem = /** @type {AdaptMemory | null} */ (null);
  let startMem = /** @type {AdaptMemory | null} */ (null);
  let retryPending = false;
  let tempDrop = 0;
  let mode, startReason, tier;
  // The rung the walk starts on. The tier's own rung, except on CAP_RUNG, which is the lite tier plus the 30 fps cap.
  let startRung = -1;
  if (adaptive && forced != null) {
    // Forced: Auto's ladder, but no governor and no memory. `adaptive` off
    // is what keeps frame() from sampling; storage is not even read.
    adaptive = false;
    tier = resolveQuality({ reducedMotion, override, rung: forced });
    startRung = forced;
    mode = 'forced';
    startReason = 'forced';
  } else if (adaptive) {
    // No memory yet: the device profile's table says where to start (0
    // without a profile, which is the top, as it always was). From this
    // walk on the memory exists, so the table is never asked again and
    // what the frames say is what is remembered. steppedAt stays 0, so
    // the retry tries one rung higher as soon as five walks have started:
    // the table is a guess, and this is how a low guess is corrected.
    const fresh = !hasMemory(storage);
    const seeded = fresh ? startRungFor(device) : 0;
    const remembered = fresh ? { ...DEFAULT_MEMORY, rung: seeded } : readMemory(storage);
    const plan = planWalkStart(remembered, wallClock(), startRungFor(device) >= BARE_RUNG ? BARE_RUNG : 0);
    mem = plan.mem;
    startMem = { ...plan.mem };
    writeMemory(storage, mem);
    retryPending = plan.reason === 'retry';
    // Running hot, or warned about memory: one rung lower each for this
    // walk, on top of the remembered rung and never written to it.
    tempDrop = Math.min(tempWanted, BARE_RUNG - plan.rung);
    startRung = plan.rung + tempDrop;
    tier = resolveQuality({ reducedMotion, override, rung: startRung });
    mode = 'auto';
    startReason = (seeded > 0 ? 'device' : plan.reason) + (tempDrop > 0 ? ` +${tempDrop} ${tempWhy()}` : '');
  } else {
    tier = resolveQuality({ reducedMotion, override });
    mode = override === 'auto' ? 'reduced-motion' : 'manual';
    startReason = mode;
  }
  if (startRung < 0) startRung = tier.rung;
  return { adaptive, mem, startMem, retryPending, tempDrop, tier, startRung, mode, startReason };
}
