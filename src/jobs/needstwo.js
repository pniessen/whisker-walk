// =============================================================================
// PLACE JOBS: "NEEDS TWO" MOMENTS, THE RULE AND THE PLACES (pure: no THREE, no DOM, no imports). Behind ?needstwo=1 (needstwoflag.js).
// With two cats walking, one step of a job opens only after a small thing two cats do together: two marks on the ground, and two DIFFERENT cats on them
// at once. Which cat stands on which mark never matters, so either child can take either part, and nobody presses a button or carries anything for it.
// Solo walks never see one. A friend who leaves, or 90 seconds without it happening, lets the job go on: nobody is ever stuck.
// =============================================================================

export const TWO_RADIUS = 0.9; // metres from a mark's middle that count as standing on it
export const TWO_HEIGHT = 1; // metres above the ground that still count (a cat on a wall above a mark is not on it)
export const TWO_GIVE_UP = 90; // seconds the moment waits before the job goes on by itself

// By job id: `step` is the step that waits (never 0: the walk has only just started), `hold` the seconds both marks must be taken, `marks` the two spots.
//   push  both cats lean on a hay bale and it slides off the track
//   gate  marks[0] is the plate that lifts the barrier while a cat stands on it; marks[1] is beyond the barrier, for the other cat
//   calm  a stone each side of the fountain: with both taken, the spray over the feather drops
//   door  a sun mark each side of a little stone door in a terrace wall: with both taken, the door slides down into the ground (the Terraces' store)
/** @typedef {{ x: number, z: number, lift?: number }} Pt  (lift: how far above the ground the mark is drawn: a bridge deck) */
/** @typedef {{ kind: 'push' | 'gate' | 'calm' | 'door', step: number, hold: number, marks: readonly Pt[], at: Pt }} Moment */
/** @type {Readonly<Record<string, Moment>>} */
export const MOMENTS = Object.freeze({
  'farm-kitten': { kind: 'push', step: 1, hold: 1, marks: [{ x: 9.6, z: -22.9 }, { x: 11.4, z: -22.9 }], at: { x: 10.5, z: -24.2 } },
  'docks-kitten': { kind: 'gate', step: 3, hold: 0.4, marks: [{ x: 3.7, z: 9 }, { x: 0, z: 4, lift: 0.16 }], at: { x: 0, z: 7 } },
  'park-feathers': { kind: 'calm', step: 2, hold: 1, marks: [{ x: 4.8, z: 18.8 }, { x: 3.6, z: 25 }], at: { x: 2.8, z: 22.2 } },
  'venice-parcel': { kind: 'gate', step: 2, hold: 0.4, marks: [{ x: -20, z: 16.5 }, { x: -20, z: 11 }], at: { x: -20, z: 14 } }, // the bar across the west lane, before the small bridge
  'venice-lamp': { kind: 'calm', step: 2, hold: 1, marks: [{ x: 5, z: 1.4 }, { x: 11, z: 1.4 }], at: { x: 8, z: 4.6 } }, // a stone each side of the lamp's water
  'terraces-door': { kind: 'door', step: 1, hold: 1, marks: [{ x: -2.8, z: -16.2 }, { x: 0.8, z: -16.2 }], at: { x: -1, z: -17.7 } }, // a sun mark each side of the store door in the fourth terrace's north wall
});

/** @typedef {{ x: number, y: number, z: number }} Cat */
const on = (/** @type {Cat} */ c, /** @type {Pt} */ m, /** @type {(x: number, z: number) => number} */ groundY) => Math.hypot(c.x - m.x, c.z - m.z) <= TWO_RADIUS && c.y - groundY(m.x, m.z) <= TWO_HEIGHT;

/**
 * One moment's rule. step(dt, cats) takes every cat in the walk (mine and the friends') and answers
 * { taken: [boolean, boolean], done, gaveUp }. `done`: two different cats held both marks for `hold` seconds.
 * It is asked every frame, so the answer is one object, good until the next step. `taken` is a new array only when it changes, so it may be kept.
 */
export function createTwoRule(/** @type {Moment} */ m, /** @type {(x: number, z: number) => number} */ groundY = () => 0) {
  let held = 0, waited = 0;
  const answer = { taken: [false, false], done: false, gaveUp: false };
  return {
    step(/** @type {number} */ dt, /** @type {readonly Cat[]} */ cats) {
      let onA = 0, onB = 0, lastA = -1, lastB = -1; // how many cats on each mark, and which was the last
      for (let i = 0; i < cats.length; i++) {
        if (on(cats[i], m.marks[0], groundY)) { onA++; lastA = i; }
        if (on(cats[i], m.marks[1], groundY)) { onB++; lastB = i; }
      }
      const pair = onA > 0 && onB > 0 && (onA > 1 || onB > 1 || lastA !== lastB); // not one cat alone on both
      held = pair ? held + dt : 0;
      waited += dt;
      if ((onA > 0) !== answer.taken[0] || (onB > 0) !== answer.taken[1]) answer.taken = [onA > 0, onB > 0];
      answer.done = held >= m.hold;
      answer.gaveUp = waited >= TWO_GIVE_UP;
      return answer;
    },
  };
}
