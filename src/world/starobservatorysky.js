// THE STAR OBSERVATORY'S SKY (slice 3: the story). The one place the Observatory reads the Moon's own 44 stars (moonstars.js, a pure module: no THREE, no canvas, no clock): the first star of the Mouse, the Cat and the Fish,
// reused and never copied (spec section 5). Pure functions and numbers only: no THREE, no clock, no random. It lives beside the world's files so that the story (a lazy chunk) reads the Moon through the world, never the other way
// round, and no start-up file imports a Moon file (test/moonbase.test.js). North is -z, east is +x, metres and degrees.
import { CONSTELLATIONS, starSky, skyDir } from './moonstars.js';
import { DOME, RING_WALK } from './starobservatoryplan.js';

export const STAR_SET = Object.freeze([0, 1, 2]); // constellations of the Moon's own order: the Mouse, the Cat, the Fish (the first star of each)
export const MOON = Object.freeze({ b: 300, e: 24 }); // where the Moon hangs: west-north-west, easy to see from the climb
export const SKY_R = 88; // metres: how far the sky's pictures hang (inside the far plane, outside the hill)
export const DRAW_E_MAX = 38; // degrees: a star is drawn no higher than this, so the walking camera (it cannot look far up) can see it

/** The ids of the constellations the story's stars come from (for the tests). */
export const STAR_IDS = Object.freeze(STAR_SET.map((i) => CONSTELLATIONS[i].id));
/** The sky place of one of the story's three stars: { b, e } in degrees, straight from the Moon's data. */
export const starAt = (/** @type {number} */ k) => starSky(CONSTELLATIONS[STAR_SET[k]], 0);
/** A sky place as a point in the world's sky (the dome's middle is the observer), drawn no higher than DRAW_E_MAX. */
export function skyPoint(/** @type {{ b: number, e: number }} */ s) {
  const d = skyDir(s.b, Math.min(s.e, DRAW_E_MAX));
  return { x: DOME.x + d.x * SKY_R, y: d.y * SKY_R, z: DOME.z + d.z * SKY_R };
}
/** Where she stands to look at a sky place: on the ring walk, under it (a bearing from the dome's middle; north is -z). */
export function sightAt(/** @type {{ b: number, e: number }} */ s) {
  const r = RING_WALK.r, rad = (s.b * Math.PI) / 180;
  return Object.freeze({ x: +(DOME.x + r * Math.sin(rad)).toFixed(2), z: +(DOME.z - r * Math.cos(rad)).toFixed(2) });
}
