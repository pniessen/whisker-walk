// =============================================================================
// PLACE JOBS: THE HELP-LADDER CLOCK (pure core, task 4). No THREE, no DOM, no timers.
// Counts seconds without progress; rung 1 and 2 are nudges, 3 is the player asking.
// =============================================================================

// Seconds to rung 1, seconds to rung 2, metres the best distance to the step's target must improve to count as progress.
export const LADDER = { rung1: 40, rung2: 90, closer: 3 };

export function createLadder({ rung1 = LADDER.rung1, rung2 = LADDER.rung2 } = {}) {
  let idle = 0;
  let rung = 0;
  let asked = false;
  return {
    tick(/** @type {number} */ dt, /** @type {{ progressed?: boolean, paused?: boolean, playerMoving?: boolean }} */ opts = {}) {
      const { progressed, paused, playerMoving } = opts || {};
      if (progressed) { idle = 0; rung = 0; asked = false; return 0; }
      if (asked) return 3;
      const d = typeof dt === 'number' && Number.isFinite(dt) && dt > 0 ? dt : 0;
      if (!paused) idle += d;
      if (rung < 1 && idle >= rung1) rung = 1;
      // Rung 2 waits until the player has stopped moving; it never steps back down by itself.
      if (rung === 1 && idle >= rung2 && !playerMoving) rung = 2;
      return rung;
    },
    ask() { asked = true; return 3; },
    reset() { idle = 0; rung = 0; asked = false; },
    get rung() { return asked ? 3 : rung; },
  };
}
