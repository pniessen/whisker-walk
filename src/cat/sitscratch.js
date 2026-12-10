// THE SITTING CAT SCRATCHES BEHIND HER EAR (cat motion, look only; called from idleLife, idlelife.js, for the upright sit).
// A sitting cat breathes, blinks, flicks an ear and twitches her tail, but her haunches stay folded and still for as long as she
// sits. Here, rarely (idlelife.js picks the moment on its own seeded slot: per cat, a pure hash, no clock, no Math.random), she
// lifts one hind leg, tilts her head into it, presses that ear back and scratches behind it with 4 to 6 quick strokes, about
// 1.4 s in all, then the leg folds back to the sit. The leg swings rigidly about its hip (its length is never scaled) and the
// haunch slides forward and up a little to carry the paw to the ear; the torso leans a hair the other way (her weight).
// Everything is a bell of the event's progress u (0 .. 1) that is exactly nothing at both ends, so the start and the end are the
// plain sit. Never the cat's group, nor the body's turn or place, nor the head's place (the head turns about its own box's
// middle, turn.js). The caller says when it may run (not in the water, not for Hagrid, not with reduced motion, not while her
// head is aimed at something or a hand is on it). Allocates nothing.
import { turnHeadInPlace } from './turn.js';

export const SCRATCH = Object.freeze({
  every: 60, p: 0.5, dur: 1.4, // a slot of 60 s holds one with chance 1/2: about once in 120 s, and never more than once per slot
  edge: 0.2,                   // the lift and the settle each take this share of the event; the strokes fill the rest
  strokes: Object.freeze([4, 6]),
  lift: 1.4, stroke: 0.12,     // rad the leg swings up about the hip, and each stroke's swing about that
  haunch: Object.freeze({ y: 0.07, z: -0.1 }), // m the haunch rises and slides forward
  tilt: Object.freeze({ pitch: 0.38, roll: 0.38 }), // rad the head dips and rolls toward the lifted leg
  ear: 0.4, lean: 0.03,        // rad: the ear pressed back; the torso's roll away from the lifted leg
  reach: 0.15,                 // m: how near the toe comes to the ear at the most
});
/** @param {number} x */
const smooth = (x) => x * x * (3 - 2 * x);

/**
 * @param {import('three').Object3D} cat
 * @param {number} u the event's progress 0..1 (idlelife.js slotEvent)
 * @param {number} r0 the event's first random value (which side)
 * @param {number} r1 the event's second random value (how many strokes)
 * @param {number} w how still she is, 0..1
 */
export function sitScratch(cat, u, r0, r1, w) {
  const parts = cat.userData.parts, S = SCRATCH;
  const side = r0 < 0.5 ? -1 : 1; // -1 her left (legs[2], earL), 1 her right
  const e = (u < S.edge ? smooth(u / S.edge) : u > 1 - S.edge ? smooth((1 - u) / S.edge) : 1) * w;
  const v = (u - S.edge) / (1 - 2 * S.edge); // 0..1 over the strokes
  const n = S.strokes[0] + Math.floor(r1 * (S.strokes[1] - S.strokes[0] + 1));
  const stroke = v > 0 && v < 1 ? Math.sin(2 * Math.PI * n * v) * S.stroke * w : 0;
  const leg = parts.legs[side < 0 ? 2 : 3];
  leg.rotation.x += S.lift * e + stroke;
  leg.position.y += S.haunch.y * e;
  leg.position.z += S.haunch.z * e;
  parts.body.rotation.z += side * S.lean * e;
  (side < 0 ? parts.earL : parts.earR).rotation.x += S.ear * e;
  turnHeadInPlace(cat, parts.head, S.tilt.pitch * e, 0, -side * (S.tilt.roll * e + 0.15 * stroke));
}
