// The first lesson, Up (design 4.3 and beat 2). Pure: a clock and a few rules, no THREE, no DOM.
//
//   can't  Mochi meets a hop she cannot make: she stops, slides down, sits, and says so (CANT_S)
//   show   the child hops up again with her near and watching. A clean show is a whole step, a sloppy one half (Up has no
//          sloppy show: every hop counts). `halves` counts halves of a step, and three whole steps are the lesson
//   try    TRY_DELAY_S later she does what the child did: the first try fails early, the second nearly makes it, the
//          third makes it (the try IS the progress bar)
//   got it she makes it: the bead, then she follows over hops for ever (flag)
//
// Phases: idle > cant > watch > delay > try > (watch again | won). While she watches nothing runs out: the child may leave
// and come back (WATCH_S only ends the watching, not the lesson: the half-steps are saved).

export const NEEDED_HALVES = 6; // three whole shows
export const SHOW_RANGE_M = 8; // a show counts when made within this of her
export const UP_MIN_M = 0.3; // a perch lower than this is a kerb, not a hop
export const CANT_S = 2.4;
export const TRY_DELAY_S = 1;
export const TRY_S = Object.freeze({ early: 2.6, near: 3.2, win: 3.8 });
export const PAYOFF_S = 3; // both cats held in the picture and the toasts held, after she makes it
export const WATCH_S = 20;
export const CANT_GAP_S = 120; // at most one "can't" in this long

/** @typedef {'idle' | 'cant' | 'watch' | 'delay' | 'try' | 'payoff'} Phase */
/** @typedef {'early' | 'near' | 'win'} TryKind */

/** @param {{ halves?: number, open?: boolean, learned?: boolean }} [from] */
export function createLesson({ halves = 0, open = false, learned = false } = {}) {
  const s = { learned, open: open && !learned, halves: learned ? 0 : Math.min(halves, NEEDED_HALVES - 1), phase: /** @type {Phase} */ ('idle'), t: 0, since: CANT_GAP_S, tries: 0, shows: 0, kind: /** @type {TryKind} */ ('early') };
  const go = (/** @type {Phase} */ phase) => { s.phase = phase; s.t = 0; };
  return {
    s,
    // a beat of hers is playing: from her "can't" to the end of the pay-off (the toasts wait for it)
    beat: () => s.phase === 'cant' || s.phase === 'delay' || s.phase === 'try' || s.phase === 'payoff',
    // She is stopped at the foot of a hop the cat is up on, with the cat within range. Returns true when she says "can't".
    cant() {
      if (s.learned || s.phase !== 'idle' || s.since < CANT_GAP_S) return false;
      s.open = true; s.since = 0; go('cant');
      return true;
    },
    // The cat hopped onto something with her near. Returns 'show' when it counts (a whole step: `clean`, else a half).
    show(clean = true) {
      if (s.learned || s.phase !== 'watch') return null;
      s.halves = Math.min(NEEDED_HALVES, s.halves + (clean ? 2 : 1)); s.shows++;
      s.kind = s.halves >= NEEDED_HALVES ? 'win' : s.halves >= 3 ? 'near' : 'early';
      go('delay');
      return 'show';
    },
    // One frame. Returns the event that just began: 'watch', 'try', 'won' (she made it) or 'failed' (the try is over), else null.
    update(/** @type {number} */ dt) {
      s.t += dt; s.since += dt;
      if (s.phase === 'cant' && s.t >= CANT_S) { go('watch'); return 'watch'; }
      if (s.phase === 'watch' && s.t >= WATCH_S) { go('idle'); return 'idle'; }
      if (s.phase === 'delay' && s.t >= TRY_DELAY_S) { s.tries++; go('try'); return 'try'; }
      if (s.phase === 'try' && s.t >= TRY_S[s.kind]) {
        if (s.kind === 'win') { s.learned = true; s.open = false; s.halves = 0; go('payoff'); return 'won'; }
        go('watch'); return 'failed';
      }
      if (s.phase === 'payoff' && s.t >= PAYOFF_S) { go('idle'); return 'idle'; }
      return null;
    },
    // What the record keeps: slot[0] the open lesson (1 = Up), slot[1] its half-steps.
    slots: () => [s.open ? 1 : 0, s.halves],
  };
}
