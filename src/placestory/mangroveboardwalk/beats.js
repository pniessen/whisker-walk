// THE LANTERN WALK, the rules as pure functions (no THREE, no clock, no saved field: the story lives for one walk). Nobody chases anyone, nothing is lost, nothing is timed.
//   0 DARK  light the first two lanterns, on the near side of the first broken span   1 HOP  hop the span and light the lantern on the Heron Bend   2 FORK  the Fork's lantern
//   3 LOW   the low lantern: on the spur when the tide is out, on the upper loop when it is in   4 HUT  the last lantern, at the hut   5 TOLD  the fireflies fill the roots, Brine curls up
import { LANTERNS } from './spots.js';

export const BEAT = Object.freeze({ DARK: 0, HOP: 1, FORK: 2, LOW: 3, HUT: 4, TOLD: 5 });
export const LOW_TIDE = 0.3; // the tide level (1 high, 0 low) at or below which the low spur is "open" (the plan's TIDE.lowSpur)
export const TOTAL = 6; // lanterns in all
export const FADE_S = 2.2; // a lantern's glow comes up over this long
export const DUSK_S = 3; // the sky's warm-up over each lantern lit
export const WALK_MPS = 4.5; // Brine's pace to the next lantern

/** Which lantern ids a beat asks for (the low one by the tide read once at the start of the walk: `low` true when the tide is out). */
export function stageLanterns(/** @type {number} */ beat, /** @type {boolean} */ low) {
  if (beat === BEAT.DARK) return [LANTERNS.landing.id, LANTERNS.longwalk.id];
  if (beat === BEAT.HOP) return [LANTERNS.bend.id];
  if (beat === BEAT.FORK) return [LANTERNS.fork.id];
  if (beat === BEAT.LOW) return [low ? LANTERNS.spur.id : LANTERNS.loop.id];
  if (beat === BEAT.HUT) return [LANTERNS.hut.id];
  return [];
}
/** The tide, read once: true when it is out far enough for the low spur (never changes during a walk). */
export const tideIsLow = (/** @type {number} */ level) => level <= LOW_TIDE;

/** Which beat comes next given the ids lit. */
export function beatAfter(/** @type {number} */ beat, /** @type {ReadonlySet<string>} */ lit, /** @type {boolean} */ low) {
  if (beat >= BEAT.TOLD) return beat;
  return stageLanterns(beat, low).every((id) => lit.has(id)) ? beat + 1 : beat;
}

/** How far the dusk has come (0 the warm afternoon .. 1 the last of the light) with `n` lanterns lit, in twelfths so the sky is painted at most thirteen times. */
export const duskStep = (/** @type {number} */ n) => Math.round((Math.min(Math.max(n, 0), TOTAL) / TOTAL) * 12) / 12;

/** How many fireflies are about with `n` lanterns lit and the story told or not: none for two lanterns, two arrive with the third, more with each, all of them at the end. */
export function fireflyCount(/** @type {number} */ n, /** @type {boolean} */ told, /** @type {number} */ max) {
  if (told) return max;
  if (n < 3) return 0;
  return Math.min(max - 4, 2 + (n - 3) * 4);
}

/** How far into a change (0 none .. 1 whole) after `t` seconds; `reduced` is at once. */
export const ramp = (/** @type {number} */ t, /** @type {number} */ over, reduced = false) => (reduced ? (t > 0 ? 1 : 0) : Math.max(0, Math.min(1, t / over)));

/** Mixes two 0xRRGGBB colours (k 0 is `a`, 1 is `b`). */
export function mix(/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ k) {
  const ch = (/** @type {number} */ s) => Math.round(((a >> s) & 255) * (1 - k) + ((b >> s) & 255) * k);
  return (ch(16) << 16) | (ch(8) << 8) | ch(0);
}
