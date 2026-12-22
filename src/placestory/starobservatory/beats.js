// THE STAR OBSERVATORY'S STORY, the beats (spec section 7; a lazy chunk on the place story host, docs/story-host.md; behind ?starobservatory=1 with the world). Plain data and pure functions: no THREE, no clock,
// no saved field, so the story lives for one walk and a missed day costs nothing. The sky comes from the Moon's own 44 stars (read through world/starobservatorysky.js, reused and never copied): the first star of the Mouse, the Cat and the Fish.
//   1 LAMPS  press the 24 lamp stones with her paws, each lights warm and stays lit this walk (the path is a picture of how far she has come).
//   2 STARS  three sight stones on the ring walk, one at a time; at each one the star above it is looked at through the tube and it shines (the Mouse's first star, then the Cat's, then the Fish's). The third glows the chart table.
//   3 MOON   a small steady blink shows on the Moon in the sky; she answers from the Moon's sight stone and every lamp on the path blinks back.
//   4 TOLD   the owl nods; the bench by the pond is a warm place to rest. Nothing ends, nothing is lost.
import { LAMP_STONES } from '../../world/starobservatoryplan.js';
import { STAR_SET, MOON, SKY_R, DRAW_E_MAX, starAt, skyPoint, sightAt } from '../../world/starobservatorysky.js';
export { STAR_SET, MOON, SKY_R, DRAW_E_MAX, starAt, skyPoint, sightAt };

export const BEAT = Object.freeze({ LAMPS: 1, STARS: 2, MOON: 3, TOLD: 4 });
export const STONES = LAMP_STONES.length;
export const LIGHT_R = 1.15; // metres: her paws wake a lamp stone within this (the path is 1.6 m wide and a stone 0.56 m across, so walking the path lights them)
export const SIGHT_R = 2.4; // metres from a sight stone to take its press
export const NUDGE_S = 60; // seconds with nothing done: the story takes the next step itself (a firefly lights a lamp; the tube finds the star), so no walk can stall
export const GROW_S = 0.6; // seconds a lamp or a star takes to come up
export const ECHO_S = 4.2; // seconds the lamps take to blink back, one after another along the path

export const SIGHTS = Object.freeze([...STAR_SET.keys()].map((k) => sightAt(starAt(k))));
export const MOON_SIGHT = sightAt(MOON);

/** The index of the lamp stone to light next (the lowest unlit one), or -1 when all are lit. `lit` is a list of booleans. */
export const nextStone = (/** @type {readonly boolean[]} */ lit) => lit.indexOf(false);
/** The stones within reach of a place that are not lit yet. */
export const stonesWoken = (/** @type {{ x: number, z: number }} */ p, /** @type {readonly boolean[]} */ lit) => LAMP_STONES.flatMap((s, i) => (!lit[i] && Math.hypot(p.x - s.x, p.z - s.z) <= LIGHT_R ? [i] : []));
/** One note of the lamps' one scale (a pentatonic ladder, so any order sounds right): the pitch of stone i. */
const LADDER = [0, 2, 4, 7, 9];
export const notePitch = (/** @type {number} */ i) => 0.75 * 2 ** ((LADDER[i % 5] + 12 * Math.floor(i / 10)) / 12);

/** The beat after this one, given what is done. */
export function beatAfter(/** @type {number} */ beat, /** @type {{ lit: number, stars: number, answered: boolean }} */ d) {
  if (beat === BEAT.LAMPS && d.lit >= STONES) return BEAT.STARS;
  if (beat === BEAT.STARS && d.stars >= STAR_SET.length) return BEAT.MOON;
  if (beat === BEAT.MOON && d.answered) return BEAT.TOLD;
  return beat;
}
/** How far (0 to 1) a thing that began `age` seconds ago has come up; under reduced motion it is up at once. */
export const grow = (/** @type {number} */ age, /** @type {boolean} */ reduced) => (reduced ? (age >= 0 ? 1 : 0) : Math.min(1, Math.max(0, age / GROW_S)));
