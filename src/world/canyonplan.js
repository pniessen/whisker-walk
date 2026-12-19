// =============================================================================
// ROCK CANYON: THE PLAN. The numbers of the walkable place: pure data and pure functions (no THREE, no clock, no Math.random).
// canyon.js and the stage draw from these; test/canyon.contract.test.js reads them. North is -z, east is +x, heights are metres.
// The place itself (the rectangle chain, the spring, the channel, the stair, the terrace, the facades, the paths, the scatter, the colliders) is
// rockcanyonplan.js, written by the local Codex model and repaired in slice 1; this file only adds what BUILDING it needs: the ground the cat
// walks on (createGround), the shape of the drawn rock, and the stair's treads. Design: docs/superpowers/specs/2026-12-09-rock-canyon-design.md.
//   * The floor is one flat level (0 m) under every rectangle of the chain: the drawn relief is the rock round it, never under her feet. The terrace
//     stands nine 0.2 m risers (1.8 m) up, reached by one flight that is a ramp of 1 in 3.9 for her feet; the treads are drawn on it (+-0.1 m).
//   * Everything outside the floor, the stair and the terrace is ROCK: the ground there is WALL_BASE (4 m under the floor: createGround takes the highest shape, as the Terraces'
//     pit does), so every edge is a rim of 4 m or more, a wall in both directions (ground.js canStep): nothing to fall from, nothing to climb, no gap in a wall.
// =============================================================================

import { createGround } from '../ground.js';
import { hash01 } from './hashmath.js';
import * as R from './rockcanyonplan.js';

export * from './rockcanyonplan.js';
export const CANYON_NAME = R.ROCKCANYON_NAME;
export const CANYON_BOUNDS = R.ROCKCANYON_BOUNDS;
export const CANYON_SPAWN = R.ROCKCANYON_SPAWN;
// places of interest: never empty (every walk hides a gnome at one, secrets.js); five or more also gets the daily race
export const CANYON_POIS = R.ROCKCANYON_POIS;

export const WALL_BASE = -4; // the ground off the walkable chain (ground.js takes the highest shape, so the rock is the PIT under the drawn wall): a rim of 4 m at every edge, a wall in both directions
export const WALL_TOP = 9; // the canyon rim over the floor
export const WALL_SLOPE = 2.2; // rise per metre out: the walls lean back in a V (about 65 degrees)
export const RISER = 0.2;
const { STAIR, TERRACE_Y } = R;

// ---- the stair ----------------------------------------------------------------------------------------------------------------------------
const STAIR_LEN = STAIR.fromZ - STAIR.toZ;
/** The ramp's height at z (the walk's own ground): 0 at the foot, TERRACE_Y at the head. */
export const rampY = (/** @type {number} */ z) => Math.min(TERRACE_Y, Math.max(0, (TERRACE_Y * (STAIR.fromZ - z)) / STAIR_LEN));
const zAtY = (/** @type {number} */ y) => STAIR.fromZ - (y / TERRACE_Y) * STAIR_LEN;
export const STAIR_STEPS = Math.round(TERRACE_Y / RISER);
/** The drawn treads, foot first: tread i has its top i risers up and covers the ramp from half a riser under to half a riser over, so her feet are within 0.1 m of it. z0 is its south (foot) edge. */
export const STAIR_TREADS = Object.freeze(Array.from({ length: STAIR_STEPS }, (_, k) => {
  const i = k + 1;
  return Object.freeze({ i, top: i * RISER, z0: i === 1 ? zAtY(0.5 * RISER) : zAtY((i - 0.5) * RISER), z1: i === STAIR_STEPS ? STAIR.toZ : zAtY((i + 0.5) * RISER) });
}));
export const onStairStrip = (/** @type {number} */ x, /** @type {number} */ z) => Math.abs(x - STAIR.x) <= STAIR.w / 2 && z <= STAIR.fromZ && z >= STAIR.toZ;
/** The height of the drawn tread under (x, z) on the flight, else null. */
export function treadTop(/** @type {number} */ x, /** @type {number} */ z) {
  if (!onStairStrip(x, z)) return null;
  return Math.min(STAIR_STEPS, Math.max(0, Math.round(rampY(z) / RISER))) * RISER;
}

// ---- the ground the cat walks on ----------------------------------------------------------------------------------------------------------
export function canyonGroundSpec() {
  /** @type {{ x0: number, z0: number, x1: number, z1: number, width: number, y0?: number, y1?: number, y?: number }[]} */
  const strips = R.FLOOR.map((r) => ({ x0: r.minX, z0: (r.minZ + r.maxZ) / 2, x1: r.maxX, z1: (r.minZ + r.maxZ) / 2, width: r.maxZ - r.minZ, y: 0 }));
  const T = R.TERRACE;
  strips.push({ x0: T.minX, z0: (T.minZ + T.maxZ) / 2, x1: T.maxX, z1: (T.minZ + T.maxZ) / 2, width: T.maxZ - T.minZ, y: TERRACE_Y });
  strips.push({ x0: STAIR.x, z0: STAIR.fromZ, x1: STAIR.x, z1: STAIR.toZ, width: STAIR.w, y0: 0, y1: TERRACE_Y });
  return { base: WALL_BASE, strips };
}
export const createCanyonGround = () => createGround(canyonGroundSpec());

// ---- the drawn rock: a heightfield on a 2 m grid whose lines are the plan's edges (every x edge is odd, every z edge even) ----------------------------
/** The rectangles the rock rises from, each with the level it rises from. The flight's own level lies 0.6 m under its ramp (never under the floor), so the treads stand clear of it. */
const FOOTS = [
  ...R.FLOOR.map((r) => ({ r, y: () => 0 })),
  { r: R.TERRACE, y: () => TERRACE_Y },
  { r: { minX: STAIR.x - STAIR.w / 2, maxX: STAIR.x + STAIR.w / 2, minZ: STAIR.toZ, maxZ: STAIR.fromZ }, y: (/** @type {number} */ z) => Math.max(0, rampY(z) - 0.6) },
];
const boxDist = (/** @type {{ minX: number, maxX: number, minZ: number, maxZ: number }} */ r, /** @type {number} */ x, /** @type {number} */ z) => Math.hypot(Math.max(r.minX - x, 0, x - r.maxX), Math.max(r.minZ - z, 0, z - r.maxZ));
/** How far (x, z) is from the walkable ground (0 on it). */
export const rockDistance = (/** @type {number} */ x, /** @type {number} */ z) => Math.min(...FOOTS.map((f) => boxDist(f.r, x, z)));
/** The rock's height at (x, z): the lowest of the cones that lean back from each walkable rectangle, capped at the rim, with a little roughness from a metre or two out. */
export function rockY(/** @type {number} */ x, /** @type {number} */ z) {
  let h = WALL_TOP, d0 = Infinity;
  for (const f of FOOTS) {
    const d = boxDist(f.r, x, z);
    d0 = Math.min(d0, d);
    if (f === FOOTS[FOOTS.length - 1] && d === 0 && z <= STAIR.toZ) continue; // the flight's open end at the terrace is the terrace's
    h = Math.min(h, f.y(Math.min(f.r.maxZ, Math.max(f.r.minZ, z))) + WALL_SLOPE * d);
  }
  const rough = Math.min(1, Math.max(0, (d0 - 2.5) / 2));
  return Math.min(WALL_TOP + 0.6 * rough, h + (hash01(x, z, 7) - 0.5) * 1.1 * rough);
}
export const TERRAIN = Object.freeze({ minX: -71, maxX: 71, minZ: -50, maxZ: 50, cell: 2 });

// ---- the look (warm and low: sandstone, a pale sky, the only green the oleander; the light follows Terraces' altitude light's shape) -------------------------------
export const CANYON_LIGHT = Object.freeze({
  sunColor: 0xffcf94, sunIntensity: 1.3, hemiSky: 0xe6d8c4, hemiIntensity: 0.72, groundDim: 0.85, envScale: 0.6,
  fogNear: 55, fogFar: 190, collarIntensity: 0.3,
  lawnTint: Object.freeze({ desat: 0, dark: 1, cool: Object.freeze([1, 1, 1]) }),
});
export const CANYON_LOOK = Object.freeze({
  ...R.LOOK,
  rockLight: 0xdcb888, rockTop: 0xb98f5d, dark: 0x7a5a38, pink: 0xd9879b, jar: 0xb36a45, pool: 0x95bdb8,
});
