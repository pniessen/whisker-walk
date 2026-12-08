// The Hayloft's rules (docs/mochi.md, slice 2): the goat's clock and Mochi's four hops. Pure: clocks and counts, no THREE, no DOM.
//
// The goat by the stack rests, TELLS (backs up two steps, lowers its head, bleats), then BUTTS and the stack shudders. Mochi hops a
// beat after the cat, one landing for each of the cat's. A hop that is in the air when the stack shudders ends in the soft hay: she
// pops up at the foot with straw on her head, and the child climbs again. So the cat must hop just after a butt, so that the one a
// beat behind has landed before the next. The cat is never moved by any of it.
//
// Silent help (nothing is said): after EASE_AT tumbles at one landing the goat waits longer; after WANDER_AT it wanders off to eat.

export const LANDINGS = 4; // ground > two bales > the hay door > the loft: the cat's own perches (world/farm.js baleRoute)
export const TELL_S = 1.8;
export const BUTT_S = 0.5; // the stack shudders for this long, from the butt
export const REST_S = 3.4;
export const WAIT_LONGER = 1.7; // the rest is this much longer once the goat is eased
export const BEAT_S = 0.6; // she hops this long after the cat has landed
export const HOP_S = 0.55;
export const TUMBLE_S = 1.3;
export const POP_S = 0.9;
export const EASE_AT = 3;
export const WANDER_AT = 6;

/** @typedef {'rest' | 'tell' | 'butt' | 'away'} GoatPhase */

export function createGoatClock() {
  const s = { phase: /** @type {GoatPhase} */ ('rest'), t: 0, wait: 1, butts: 0 };
  const go = (/** @type {GoatPhase} */ p) => { s.phase = p; s.t = 0; };
  return {
    s,
    shuddering: () => s.phase === 'butt',
    telling: () => s.phase === 'tell',
    // How many tumbles one landing has had: the goat waits longer, then wanders off.
    help(/** @type {number} */ worst) { s.wait = worst >= EASE_AT ? WAIT_LONGER : 1; if (worst >= WANDER_AT && s.phase === 'rest') go('away'); },
    // One frame: 'tell' or 'butt' when that phase has just begun, else null.
    update(/** @type {number} */ dt) {
      s.t += dt;
      if (s.phase === 'rest' && s.t >= REST_S * s.wait) { go('tell'); return 'tell'; }
      if (s.phase === 'tell' && s.t >= TELL_S) { go('butt'); s.butts++; return 'butt'; }
      if (s.phase === 'butt' && s.t >= BUTT_S) { go('rest'); return null; }
      return null;
    },
  };
}

/** @typedef {'wait' | 'hop' | 'tumble' | 'pop'} ClimbPhase */

export function createClimb() {
  const s = { at: -1, phase: /** @type {ClimbPhase} */ ('wait'), t: 0, queue: /** @type {number[]} */ ([]), seen: -1, tumbles: [0, 0, 0, 0], total: 0, cat: -1 };
  const go = (/** @type {ClimbPhase} */ p) => { s.phase = p; s.t = 0; };
  return {
    s,
    target: () => (s.queue.length ? s.queue[0] : -1),
    worst: () => Math.max(...s.tumbles),
    // Where the cat stands now: -1 on the ground, 0 to 3 on a landing. Each landing she reaches is one hop for Mochi, a beat later.
    catAt(/** @type {number} */ i) {
      s.cat = i;
      if (i > s.seen) { if (!s.queue.length && s.phase === 'wait') s.t = 0; for (let j = Math.max(s.seen + 1, s.at + 1); j <= i; j++) s.queue.push(j); s.seen = i; } else if (i < s.seen) { s.queue = s.queue.filter((j) => j <= i); s.seen = i; }
    },
    // One frame (`shudder`: the stack is shaking). Returns 'hop', 'landed', 'done', 'tumble', 'popped', 'down' or null.
    update(/** @type {number} */ dt, /** @type {boolean} */ shudder) {
      s.t += dt;
      if (s.phase === 'wait') {
        if (s.queue.length && s.queue[0] === s.at + 1 && s.t >= BEAT_S) { go('hop'); return 'hop'; }
        if (!s.queue.length && s.cat < s.at && s.t >= 1) { s.at = s.cat; s.t = 0; return 'down'; } // the cat went down: she comes down after her
        return null;
      }
      if (s.phase === 'hop') {
        const to = s.queue[0];
        if (shudder) { s.tumbles[to]++; s.total++; s.queue = []; s.seen = s.cat; go('tumble'); return 'tumble'; }
        if (s.t >= HOP_S) { s.at = to; s.queue.shift(); go('wait'); return to === LANDINGS - 1 ? 'done' : 'landed'; }
        return null;
      }
      if (s.phase === 'tumble' && s.t >= TUMBLE_S) { s.at = -1; go('pop'); return null; }
      if (s.phase === 'pop' && s.t >= POP_S) { go('wait'); return 'popped'; }
      return null;
    },
    clean: () => s.total === 0,
  };
}
