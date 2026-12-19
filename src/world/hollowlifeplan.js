// =============================================================================
// HARVEST HOLLOW (slice 2: life). THE LIFE'S PLAN: where the falling leaves, Burdock and the squirrel are at any moment, as pure functions of one clock T (and the cat's spot). Plain data and
// numbers: no THREE, no clock, no Math.random (the leaves' scatter is one seeded stream). hollowlife.js draws from these; test/hollow.contract.test.js reads them. Nothing here chases,
// startles or blocks the cat: Burdock and the squirrel are never in danger and never solid. North is -z; a creature faces +z at yaw 0.
// =============================================================================

import { mulberry32 } from '../rng.js';
import * as P from './hollowplan.js';

/** The clock the life holds at under reduced motion (a seeded still frame: leaves spread through their fall, the tail at rest). */
export const STILL_T = 41.3;

// ---- the falling leaves: one pooled draw ---------------------------------------------------------------------------------------------
export const LEAVES = Object.freeze({ count: 72, ground: 0.1, wind: 0.22 });
/** Every leaf's own numbers (a seeded scatter over the green and under the ring): start spot, the height it lets go at, its fall time, its sway and its colour. */
export const LEAF_PLAN = Object.freeze((() => {
  const rnd = mulberry32(0x1eaf);
  const cols = [...P.RING.reds, ...P.RING.golds, ...P.RING.golds, ...P.RING.oranges];
  return Array.from({ length: LEAVES.count }, () => Object.freeze({
    x: Math.round((rnd() * 2 - 1) * 25 * 100) / 100, z: Math.round((rnd() * 2 - 1) * 25 * 100) / 100,
    top: 5.5 + rnd() * 4, period: 9 + rnd() * 6, phase: rnd(), sway: 0.3 + rnd() * 0.5, rate: 0.9 + rnd() * 1.1, ph2: rnd() * 6.28, colour: cols[Math.floor(rnd() * cols.length)],
  }));
})());
const fract = (/** @type {number} */ v) => v - Math.floor(v);
/** Leaf i at time T: it lets go high in a tree, sways down and lies a moment on the grass. Writes into `out` and returns it. */
export function leafPose(/** @type {number} */ i, /** @type {number} */ T, /** @type {{ x: number, y: number, z: number }} */ out) {
  const L = LEAF_PLAN[i], f = fract(T / L.period + L.phase), fall = Math.min(1, f / 0.92); // the last 8 % of each round it lies still
  out.y = LEAVES.ground + (L.top - LEAVES.ground) * (1 - fall) ** 1.15;
  const sw = fall < 1 ? L.sway * (0.4 + 0.6 * (1 - fall)) : 0;
  out.x = L.x + Math.sin(T * L.rate + L.ph2) * sw + LEAVES.wind * L.period * fall;
  out.z = L.z + Math.cos(T * L.rate * 0.8 + L.ph2) * sw * 0.7;
  return out;
}

// ---- Burdock: round, slow and busy, under the great oak by her door ----------------------------------------------------------------------
export const BURDOCK = Object.freeze({ x: -3.4, z: -21.6, near: 10, icon: 'apple', hum: 2.4, radius: 0.36 });
const yawTo = (/** @type {{ x: number, z: number }} */ from, /** @type {{ x: number, z: number }} */ to) => Math.atan2(to.x - from.x, to.z - from.z);
const AT_HOME = Object.freeze({ x: BURDOCK.x, z: BURDOCK.z, lookX: P.GREAT_OAK.x, lookZ: P.GREAT_OAK.z, heading: /** @type {number | undefined} */ (undefined) }); // where she stands by default, and what she looks up at
const clamp01 = (/** @type {number} */ v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const ease = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const turn = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ k) => { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return a + d * k; };
/**
 * Burdock at T with the cat at `cat`: she hums (a small bob), looks up at the oak, and turns to the cat, bubble and all, within 10 m. `look` is 0 (the tree) to 1 (the cat).
 * `stand` is where the story has put her (src/placestory/hollow/): the spot, the tree she looks up at, and `heading` (a yaw) while she walks, which she faces instead.
 */
export function burdockPose(/** @type {number} */ T, /** @type {{ x: number, z: number } | undefined} */ cat, /** @type {{ x: number, z: number, yaw: number, pitch: number, bob: number, look: number, near: boolean, bubble: string | null }} */ out, /** @type {typeof AT_HOME} */ stand = AT_HOME) {
  const d = cat ? Math.hypot(cat.x - stand.x, cat.z - stand.z) : Infinity;
  const walking = stand.heading !== undefined;
  out.look = walking ? 0 : 1 - ease(BURDOCK.near - 1.5, BURDOCK.near + 1.5, d);
  out.near = d <= BURDOCK.near;
  const upYaw = yawTo(stand, { x: stand.lookX, z: stand.lookZ });
  const catYaw = cat ? yawTo(stand, cat) : upYaw;
  out.x = stand.x; out.z = stand.z;
  out.yaw = stand.heading ?? turn(upYaw, catYaw, out.look);
  out.pitch = walking ? 0 : 0.55 * (out.look - 1); // head up at the tree, level at the cat
  out.bob = Math.abs(Math.sin(T * BURDOCK.hum * (walking ? 2.2 : 1))) * (walking ? 0.05 : 0.025); // humming along (a waddle when she walks)
  out.bubble = out.near ? BURDOCK.icon : null;
  return out;
}

// ---- the squirrel: on a branch of the orchard tree nearest the green, watching ---------------------------------------------------------
const TREE = /** @type {{ x: number, z: number, s: number }} */ (P.orchardTrees().find((t) => t.x === -12 && t.z === 3));
const toGreen = Math.atan2(P.GREEN.x - TREE.x, P.GREEN.z - TREE.z);
export const SQUIRREL = Object.freeze({ tree: TREE, branchLen: 2.2, branchY: 1.55 * TREE.s, branchYaw: toGreen, x: TREE.x + Math.sin(toGreen) * 1.95, z: TREE.z + Math.cos(toGreen) * 1.95, y: 1.55 * TREE.s + 0.6 });
/** The squirrel at T: it stays on its branch (unless the story sends it on an errand: `led` is the spot it is at); the head follows the cat; the tail rests and every few seconds flicks (a short burst of quick swings). `flick` is the tail's side swing. */
export function squirrelPose(/** @type {number} */ T, /** @type {{ x: number, z: number } | undefined} */ cat, /** @type {{ x: number, y: number, z: number, yaw: number, flick: number, lift: number }} */ out, /** @type {{ x: number, y: number, z: number, yaw: number } | null} */ led = null) {
  const rest = SQUIRREL.branchYaw + Math.PI * 0.5;
  out.x = led ? led.x : SQUIRREL.x; out.y = led ? led.y : SQUIRREL.y; out.z = led ? led.z : SQUIRREL.z;
  out.yaw = led ? led.yaw : cat ? turn(rest, Math.atan2(cat.x - SQUIRREL.x, cat.z - SQUIRREL.z), 0.9) : rest;
  const k = fract(T / 4.3), burst = k < 0.22 ? Math.sin((k / 0.22) * Math.PI) : 0;
  out.flick = burst * Math.sin(k * 70) * 0.5;
  out.lift = 0.25 + Math.sin(T * 0.6) * 0.04 + burst * 0.2;
  return out;
}
