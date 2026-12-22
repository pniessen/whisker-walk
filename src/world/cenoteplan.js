// =============================================================================
// CENOTE PUEBLO: THE WORLD'S PLAN LAYER (slice 1, the layout). The numbers of the place are Codex's plan, cenotepuebloplan.js (bounds, spawn, paths, water, houses, scatter, points of
// interest, look); this file adds only what the walkable world needs on top of it: the hill's heights (the ground), the cenote's water footprint, and the solid pieces the plan leaves
// as drawing (the rim, the doorway wall, the iguana wall, the bench and trees of the plaza). Pure data and pure functions (no THREE, no clock, no Math.random). North is -z, east is +x.
// =============================================================================

import { createGround } from '../ground.js';
import * as Q from './cenotepuebloplan.js';

export const CENOTE_NAME = Q.CENOTEPUEBLO_NAME;
export const CENOTE_BOUNDS = Q.CENOTEPUEBLO_BOUNDS;
export const CENOTE_SPAWN = Q.CENOTEPUEBLO_SPAWN;
// places of interest: never empty (every walk hides a gnome at one, secrets.js); five or more also gets the daily race
export const CENOTE_POIS = Q.CENOTEPUEBLO_POIS;
export { pathGap, onPath, LOOK, PATHS, PLAZA, HOUSES, DOORWAY, IGUANA_WALL, CENOTE as POOL, APRON } from './cenotepuebloplan.js';

/** The water footprint the walk reads (the Farm pond's shape): one circle, the wade band 3 m in from its shore; a cat with Sea Legs swims on into the deep centre. */
export const CENOTE_WATER = Object.freeze({ id: 'cenote', kind: 'circle', x: Q.CENOTE.x, z: Q.CENOTE.z, r: Q.CENOTE.r, shallow: Q.CENOTE.shallow });

// ---- the hill: [z, height] corners, linear between. Three landings (flat): the lower (-4 to -14, the dog's doorway), the middle (-18 to -28, the iguana wall) and the plaza (-32 on). ----
// Every ramp is under the plan's 10 degrees (0.176): the lane's first ramp is 34 m for 4.9 m (0.144), the two short ones 0.15.
export const HILL = Object.freeze([[30, 0], [-4, 4.9], [-14, 4.9], [-18, 5.5], [-28, 5.5], [-32, 6.1], [-60, 6.1]].map((p) => Object.freeze(p)));
/** The hill's height at north-south position z (the same everywhere across x: a hillside, the lane on it). */
export function hillY(/** @type {number} */ z) {
  if (z >= HILL[0][0]) return HILL[0][1];
  for (let i = 1; i < HILL.length; i++) {
    const [z1, y1] = HILL[i], [z0, y0] = HILL[i - 1];
    if (z >= z1) return y0 + ((z0 - z) / (z0 - z1)) * (y1 - y0);
  }
  return HILL[HILL.length - 1][1];
}
export const HILL_WIDTH = 120;
export function cenoteGroundSpec() {
  const strips = [];
  for (let i = 1; i < HILL.length; i++) strips.push({ x0: 0, z0: HILL[i - 1][0], x1: 0, z1: HILL[i][0], width: HILL_WIDTH, y0: HILL[i - 1][1], y1: HILL[i][1] });
  return { base: 0, strips };
}
export const createCenoteGround = () => createGround(cenoteGroundSpec());

// ---- the rim: cream limestone on the cenote's south, east and west, 2 to 3.5 m high, from 16 to 164 degrees round from east through south. North (the lane) is open. ----
const r2 = (/** @type {number} */ v) => Math.round(v * 100) / 100;
export const RIM = Object.freeze({ from: 16, to: 164, step: 8, inner: 10.4, colliderR: 0.8, rings: Object.freeze([Object.freeze({ r: 11.1, h: 2.0 }), Object.freeze({ r: 12.4, h: 2.7 }), Object.freeze({ r: 13.7, h: 3.4 })]), block: Object.freeze({ w: 0.9, d: 1.3 }) }); // inner face 10.4 m from the water's centre: 1.2 m clear of the apron's outer edge (9.2), the plan asks 0.5; three stepped rings of small blocks, 2 to 3.5 m
/** The rim's angles in degrees (from east, turning through south). */
export const rimAngles = () => { const out = /** @type {number[]} */ ([]); for (let a = RIM.from; a <= RIM.to; a += RIM.step) out.push(a); return out; };
/** Solid circles under every ring of the rim (every second block and each ring's last, a circle of 1.05 m: they overlap), so the cat cannot walk in behind the front ring either. The nearest edge is 10.05 m from the water's centre. */
export function rimColliders() {
  return rimBlocks().filter((b) => b.i % 2 === 0 || b.last).map((b) => ({ x: b.x, z: b.z, r: 1.05 }));
}

/** The rim's blocks: three stepped rings of small blocks (so no one block's box reaches the apron), each { x, z, yaw, w, d, h }; the heights jitter a little by a fixed hash. */
export function rimBlocks() {
  const out = /** @type {{ x: number, z: number, ring: number, i: number, last: boolean, yaw: number, w: number, d: number, h: number }[]} */ ([]);
  RIM.rings.forEach((ring, k) => {
    const a0 = (RIM.from * Math.PI) / 180, a1 = (RIM.to * Math.PI) / 180, n = Math.floor(((a1 - a0) * ring.r) / (RIM.block.w * 1.05));
    for (let i = 0; i <= n; i++) {
      const a = a0 + ((a1 - a0) * i) / n, j = Math.abs(Math.sin((i + 1) * 12.9898 + k * 78.233) * 43758.5453) % 1;
      out.push({ x: r2(Q.CENOTE.x + Math.cos(a) * ring.r), z: r2(Q.CENOTE.z + Math.sin(a) * ring.r), ring: k, i, last: i === n, yaw: r2(-a), w: RIM.block.w, d: RIM.block.d, h: r2(ring.h + j * 0.5) });
    }
  });
  return out;
}

// ---- the other solid pieces the plan leaves as drawing ----------------------------------------------------------------------------------------------------------------
export const DOORWAY_WALL = Object.freeze({ x: Q.DOORWAY.x - 1.6, z: Q.DOORWAY.z, len: 4.2 }); // the wall with the blue door, behind the step, facing east to the lane
export const BENCH = Object.freeze({ x: Q.PLAZA.x + 6, z: Q.PLAZA.z + 4 });
export const PLAZA_TREES = Object.freeze([Object.freeze({ x: Q.PLAZA.x - 8, z: Q.PLAZA.z - 4.5 }), Object.freeze({ x: Q.PLAZA.x + 8.5, z: Q.PLAZA.z - 4.5 })]);
function wallCircles(/** @type {number} */ x0, /** @type {number} */ z0, /** @type {number} */ x1, /** @type {number} */ z1, r = 0.55) {
  const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / (r * 1.6));
  const out = /** @type {{ x: number, z: number, r: number }[]} */ ([]);
  for (let i = 0; i <= n; i++) out.push({ x: r2(x0 + ((x1 - x0) * i) / n), z: r2(z0 + ((z1 - z0) * i) / n), r });
  return out;
}
/** The nature corners' two tall things beside the arrival lane (cenotecorners.js): the limestone outcrop (0.7 m high) and the west fallen branch (0.55 m): a small circle each, 1.3 m and 1.1 m clear of the lane's edge. */
export const CORNER_COLLIDERS = Object.freeze([Object.freeze({ x: 3.5, z: 22.4, r: 0.7 }), Object.freeze({ x: -2.95, z: 24.6, r: 0.3 })]);
/** Everything solid: the plan's colliders, the rim, the doorway wall, the iguana wall between its ends, the bench, the plaza's two trees and the two corner circles. Nothing stands on a path or within 0.5 m of the apron. */
export function cenoteColliders() {
  const W = DOORWAY_WALL, I = Q.IGUANA_WALL;
  return [
    ...CORNER_COLLIDERS.map((c) => ({ ...c })),
    ...Q.cenotePuebloColliders(),
    ...rimColliders(),
    ...wallCircles(W.x, W.z - W.len / 2, W.x, W.z + W.len / 2),
    ...wallCircles(I.x - I.len / 2 + 0.9, I.z, I.x + I.len / 2 - 0.9, I.z, 0.5),
    { x: BENCH.x, z: BENCH.z, r: 0.9 },
    ...PLAZA_TREES.map((t) => ({ x: t.x, z: t.z, r: 0.6 })),
  ];
}
