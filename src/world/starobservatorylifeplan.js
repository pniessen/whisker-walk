// =============================================================================
// THE STAR OBSERVATORY: slice 2 LIFE plan (pure data; the spec's section 6). Quill the owl on the hut roof, a slow cloud of fireflies round the pond and the lower path, six moths
// round lamp stones, a hedgehog with a tiny lantern trotting round the hill, a shooting star now and then, one soft cloud, and the three ambient sound spots. PURE DATA: imports only
// the slice 1 plan (never copies its numbers); no THREE, no clock, no DOM, no Math.random, no words. Cultural care (the spec's section 8 is binding): animals only, no person; nothing
// chases, frightens or harms; no real star, place or name; fireflies are round and white-green and never gold, and nothing here is a four-point gold star (that is the cue's own mark).
// North is -z, east is +x, metres. The hedgehog's route and the sound spots are walkable ground (test/starobservatory.contract.test.js checks bounds, colliders, water and reach on foot);
// Quill sits on the roof and the fireflies, moths, star and cloud are in the air, so they need no ground.
// =============================================================================

import { HUT, POND, LAMP_STONES } from './starobservatoryplan.js';

const freeze = Object.freeze;

/** Quill, the keeper, on the hut's ridge (y is the roof's top, metres): he turns his head to the cat within `notice` metres. */
export const QUILL = freeze({ x: HUT.x + 1, z: HUT.z, y: 4.95, notice: 16 });

/** The firefly cloud: `n` points drifting round two centres (the pond, the lower path), each within `r` metres, `y` metres up (low, in reach of the eye). */
export const FIREFLIES = freeze({
  n: 36,
  clouds: freeze([freeze({ x: POND.x, z: POND.z, r: 10, n: 22 }), freeze({ x: 0, z: 22, r: 9, n: 14 })]),
  y: freeze({ lo: 0.5, hi: 2.4 }),
});

/** The six moths: the lamp stones (by number, 0 at the gate to 23 at the dome) each circles, radius `r`, height `y`. */
export const MOTHS = freeze({ stones: freeze([2, 6, 10, 14, 18, 21]), r: 0.8, y: 1.3 });
/** The moth's stone positions, from the slice 1 plan. */
export const mothCentres = () => MOTHS.stones.map((k) => freeze({ x: LAMP_STONES[k].x, z: LAMP_STONES[k].z }));

/** The hedgehog's closed loop round the hill, clear of the hedge, the trees, the hut, the pond and the dome: { x, z } corners, walked at `speed` m/s (a slow trot). The lantern is a tiny warm light on its back. */
export const HEDGEHOG = freeze({
  speed: 0.7, notice: 4,
  route: freeze([[-20, -29], [0, -29], [27, -28], [30, -14], [30, 10], [27, 28], [10, 29], [-10, 29], [-12, 22], [-12, 8], [-14, -2], [-14, -16]].map(([x, z]) => freeze({ x, z }))),
});

/** The shooting star: a streak across the high sky every `every` seconds, lasting `secs`, from `from` to `to` (x, y, z in the sky; far beyond the hill). Soft white, never gold, never a four-point star. */
export const SHOOTING_STAR = freeze({ every: 47, secs: 1.4, from: freeze({ x: -40, y: 52, z: -60 }), to: freeze({ x: 25, y: 34, z: -52 }) });

/** The one cloud: it crosses the sky from west to east in `secs` seconds at height `y`, `z` metres north; a soft grey-white, thin enough to see stars through. */
export const CLOUD = freeze({ secs: 90, y: 46, z: -48, fromX: -110, toX: 110 });

/** The ambient sound spots (on walkable ground; the same places as three of the slice 1 points of interest): the pond's south bank, the hut's door, the chart table's south edge. */
export const SOUND_SPOTS = freeze([freeze({ x: -23, z: 11 }), freeze({ x: -25.05, z: -2.5 }), freeze({ x: 21, z: 1.5 })]);

/** What the plan promises: the life counts the contract test checks. */
export const LIFE_COUNTS = freeze({ quill: 1, fireflies: 36, moths: 6, hedgehogs: 1 });
