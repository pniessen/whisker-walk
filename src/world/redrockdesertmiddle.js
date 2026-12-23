// Red Rock Desert, the middle of the view: the rock groups of the Flats (a boulder, two smaller rocks and pebbles, in three sizes), the low red ledges a cat hops onto, and the
// things to do among them (finds, places to stop and look, the animals and the brief moments). Drawn by the lazy stage (redrockdesertstageb.js) into its 'rocks' mesh; its colliders,
// perches and things reach the area through ST.b (redrockdesert.js). Every number is set here by hand and checked clear of the paths, the wash, the pool and the story's spots
// (test/redrockdesert.contract.test.js). Animals and stones only: nothing made by people.
import * as K from './hollowkit.js';
import * as R from './redrockdesertrock.js';

/** @typedef {import('./redrockdesertrock.js').Step} Step */
const B = R.BEDS;
/** A boulder: a dark foot, a soft maroon band worn back, a paler hard bed, a rounded cap. */
const BOULDER = /** @type {Step[]} */ ([[0, 1.0, B.scree], [0.14, 1.03, B.mid1], [0.46, 0.9, B.maroon], [0.5, 0.86, B.mid3], [0.8, 0.7, B.salmon], [1, 0.42, B.cap]]);
/** A smaller rock: three courses and a rounded top. */
const ROCK = /** @type {Step[]} */ ([[0, 1.0, B.scree], [0.32, 0.96, B.mid2], [0.72, 0.76, B.mid3], [1, 0.42, B.cap]]);
/** A ledge: a low slab with a level top (the hop-up). */
const LEDGE = /** @type {Step[]} */ ([[0, 1.04, B.scree], [0.22, 1.0, B.mid1], [0.84, 0.96, B.salmon], [1, 0.9, B.cap]]);

/** The rock groups: [x, z, size (0.75 small, 1 middling, 1.35 big), yaw]. */
const GROUPS = Object.freeze([
  [9, 14, 1, 0.4], [-14, -2, 0.75, 1.2], [12, 2, 1.35, 2.0], [-20, -18, 1.35, 0.7], [40, 10, 1.35, 2.6], [-40, -12, 1, 1.9],
  [38, -14, 1, 0.2], [-38, 28, 1.35, 3.1], [-28, 2, 0.75, 0.9], [24, 12, 1, 4.0], [6, -20, 0.75, 2.4], [-25, -50, 1, 1.5],
]);
/** Each group's pieces: [local x, local z, radius, height] per unit of size (the first is the boulder; the last three are pebbles, under a cat's knee). */
const PIECES = Object.freeze([[0, 0, 1.1, 1.5], [1.9, 0.9, 0.6, 0.75], [-1.5, 1.3, 0.5, 0.55], [0.8, -1.7, 0.24, 0], [-2.2, -0.5, 0.2, 0], [2.7, -0.7, 0.18, 0]]);
/** The low ledges: [x, z, yaw, height]. */
const LEDGES = Object.freeze([[-6, 32, 0.3, 0.55], [8, 32, -0.2, 0.62], [-22, 30, 1.45, 0.5], [20, 4, 0.2, 0.66], [32, -4, 1.7, 0.58], [-34, -16, 1.4, 0.6], [-16, 36, 0.1, 0.52]]);
const LEDGE_R = 0.8, LEDGE_AX = 2.0, LEDGE_AZ = 0.85;

const at = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ yaw, /** @type {number} */ lx, /** @type {number} */ lz) => ({ x: x + lx * Math.cos(yaw) - lz * Math.sin(yaw), z: z + lx * Math.sin(yaw) + lz * Math.cos(yaw) });
const r2 = (/** @type {number} */ v) => Math.round(v * 100) / 100;

/** The solid circles: one per rock (pebbles are stepped over), three along each ledge. */
export function middleColliders() {
  /** @type {{ x: number, z: number, r: number }[]} */
  const out = [];
  for (const [x, z, s, yaw] of GROUPS) for (const [lx, lz, r, h] of PIECES) if (h > 0) { const p = at(x, z, yaw, lx * s, lz * s); out.push({ x: r2(p.x), z: r2(p.z), r: r2(r * s * 1.02) }); }
  for (const [x, z, yaw] of LEDGES) for (const k of [-1, 0, 1]) { const p = at(x, z, yaw, k * 1.0, 0); out.push({ x: r2(p.x), z: r2(p.z), r: 0.72 }); }
  return out;
}

/** The ledges' tops: a hop up from the sand (under the climb), one perch each. */
export function middlePerches() {
  return LEDGES.map(([x, z, , h]) => ({ x, z, y: h, kind: 'stone', label: 'a warm red ledge' }));
}

/** Draws the groups and the ledges into the stage's 'rocks' mesh (sunk a little, so nothing floats on the sand). */
export function drawMiddle(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  GROUPS.forEach(([x, z, s, yaw], g) => PIECES.forEach(([lx, lz, r, h], k) => {
    const p = at(x, z, yaw, lx * s, lz * s), salt = 900 + g * 7 + k;
    if (h === 0) { kit.put('rocks', M.paint, K.paint(K.blob(p.x, 0.02, p.z, r * s, salt, { detail: 0, squash: 0.55 }), k % 2 ? B.mid3 : B.scree, 0.2)); return; }
    kit.put('rocks', M.paint, R.mass(p.x, -0.08, p.z, r * s, h * s + 0.08, k === 0 ? BOULDER : ROCK, B.cap, { n: k === 0 ? 8 : 6, salt, ax: 1.15, az: 0.9, lump: 0.14, yaw: yaw + k }));
  }));
  LEDGES.forEach(([x, z, yaw, h], i) => kit.put('rocks', M.paint, R.mass(x, -0.06, z, LEDGE_R, h + 0.06, LEDGE, B.cap, { n: 10, salt: 960 + i, ax: LEDGE_AX, az: LEDGE_AZ, lump: 0.08, yaw })));
}

const freeze = Object.freeze;
/** The things to do, each one either cat can finish: finds lying in the sand, places to stop and look, the animals that live here, and the moments that dash past. */
export const MIDDLE_THINGS = freeze({
  collectibles: freeze([
    freeze({ id: 'rrd-find-1', x: 13, z: 17.5, label: 'a hawk feather' }),
    freeze({ id: 'rrd-find-2', x: -11.5, z: 1.5, label: 'a smooth red pebble from the wash' }),
    freeze({ id: 'rrd-find-3', x: 16, z: 6, label: 'a lizard\'s shed skin' }),
    freeze({ id: 'rrd-find-4', x: -24, z: -13.5, label: 'a quail feather' }),
    freeze({ id: 'rrd-find-5', x: -36, z: -8, label: 'a sprig of sage' }),
    freeze({ id: 'rrd-find-6', x: -33, z: 31, label: 'a pale snail shell' }),
    freeze({ id: 'rrd-find-7', x: 27.5, z: 16, label: 'a juniper berry' }),
    freeze({ id: 'rrd-find-8', x: 35, z: -10, label: 'a dried cactus fruit' }),
    freeze({ id: 'rrd-find-9', x: -21.5, z: -46, label: 'a beetle\'s shiny wing case' }),
  ]),
  scenics: freeze([
    freeze({ id: 'rrd-scenic-mesas', x: -43, z: 21, label: 'the mesas at the edge of the sky' }),
    freeze({ id: 'rrd-scenic-flats', x: 43, z: -4, label: 'the red flats and the two buttes' }),
    freeze({ id: 'rrd-scenic-fins', x: 14, z: -70, label: 'the fins standing in a row' }),
  ]),
  critterSpawns: freeze([
    freeze({ type: 'rabbit', x: -30, z: -6 }), freeze({ type: 'rabbit', x: 30, z: 22 }),
    freeze({ type: 'bird', x: -18, z: 24 }), freeze({ type: 'bird', x: 34, z: -24 }), freeze({ type: 'bird', x: 16, z: -62 }),
    freeze({ type: 'mouse', x: -10, z: -6 }), freeze({ type: 'mouse', x: 21, z: 9 }),
    freeze({ type: 'butterfly', x: -4, z: 27 }), freeze({ type: 'butterfly', x: 26, z: 30 }),
  ]),
  moments: freeze([
    freeze({ id: 'rrd-hare-bolt', type: 'rabbit', label: 'a hare bolting for the sagebrush', x: 35, z: 27, from: freeze({ x: 29, z: 17 }) }),
    freeze({ id: 'rrd-quail-flush', type: 'bird', label: 'a quail whirring up out of the grass', x: -36, z: 22, from: freeze({ x: -29, z: 26 }) }),
    freeze({ id: 'rrd-mouse-dash', type: 'mouse', label: 'a mouse dashing between the rocks', x: -26, z: -26, from: freeze({ x: -16, z: -26 }) }),
    freeze({ id: 'rrd-butterfly', type: 'butterfly', label: 'a butterfly drifting over the flowers', x: 12, z: 22, from: freeze({ x: 6, z: 28 }) }),
  ]),
});
