// =============================================================================
// CANAL LOCK: THE GROUND AND THE WATER THE WALK READS (slice 1). Pure data and pure functions (no THREE, no clock, no Math.random): every number comes from
// canallockplan.js (the heights, the pounds, the stairs, the bounds). The upper pound is 2.4 m above the lower one, so the ground under it, its banks and the
// cottage side are one raised terrace; the lock is a 3 m stone block between the two pounds; the towpath's stairs are a ramp strip (1 in 5) with a lawn beside it.
//   * the lawn beside the stairs, the terrace and its north ramp are walked (the ground's own edge rule makes every drop of 0.3 m or more a wall, both ways);
//   * the lock block (coping y 3) stands 0.6 m or more above anything she can reach, so it is a wall in slice 1 (the beams are slice 2);
//   * both pounds are `waters` rectangles (swimmable, a bank every few metres), the footbridge is a deck over the lower one.
// North is -z, east is +x, metres.
// =============================================================================

import { createGround } from '../ground.js';
import { tread } from './water.js';
import * as P from './canallockplan.js';

const CAT_R = 0.35; // src/player.js CAT_RADIUS (copied: this file imports no player code)
const B = P.CANALLOCK_BOUNDS;
const HI = P.POUNDS.upper.waterY; // the upper pound's water level, and the terrace's top
const EAST = B.maxX + 4; // the terrace runs on under the hedge and the ditch
const NORTH = B.minZ - 4;

/** The terrace's far south edge (where the slope down to the meadow ends) and the lawn beside the stairs. */
export const TERRACE = Object.freeze({ minX: P.POUNDS.upper.minX, maxX: EAST, minZ: NORTH, flatMaxZ: 22, slopeMaxZ: 30, y: HI });
export const LAWN = Object.freeze({ z0: 2, z1: 9 }); // the lock-side lawn (south of the chamber wall, beside the stairs): the windlass posts stand on it
/** The stairs' ramp: from x0 (y 0) to x1 (y riseM), centred on the lock. */
export const STAIR_RUN = Object.freeze({ x0: (P.STAIRS.fromX + P.STAIRS.toX) / 2 - P.STAIRS.runM / 2, x1: (P.STAIRS.fromX + P.STAIRS.toX) / 2 + P.STAIRS.runM / 2, z: (LAWN.z0 + LAWN.z1) / 2, w: LAWN.z1 - LAWN.z0 });
/** The north bank's ramp, from the lower bank up to the terrace (it joins the terrace at the terrace's west edge). */
export const NORTH_RAMP = Object.freeze({ x0: P.POUNDS.upper.minX - 12.4, x1: P.POUNDS.upper.minX, z: -16, w: 8 });
/** The lock's block: the whole footprint of the lock between the two pounds, at coping height. */
export const BLOCK = Object.freeze({ minX: P.LOCK.minX, maxX: P.LOCK.maxX, minZ: P.POUNDS.upper.minZ, maxZ: P.POUNDS.upper.maxZ, y: P.LOCK.copingY });

export function canalLockGroundSpec() {
  const T = TERRACE;
  const cx = (T.minX + T.maxX) / 2;
  const s = STAIR_RUN;
  const strips = [
    { x0: s.x0, z0: s.z, y0: 0, x1: s.x1, z1: s.z, y1: P.STAIRS.riseM, width: s.w }, // the stairs and the lawn beside them: 1 in 5
    { x0: s.x1, z0: s.z, y: HI, x1: P.POUNDS.upper.minX, z1: s.z, width: s.w }, // the lawn's top, level with the terrace
    { x0: cx, z0: T.minZ, y: HI, x1: cx, z1: T.flatMaxZ, width: T.maxX - T.minX }, // the north bank, the upper pound's bed and the cottage side: one terrace
    { x0: cx, z0: T.flatMaxZ, y0: HI, x1: cx, z1: T.slopeMaxZ, y1: 0, width: T.maxX - T.minX }, // its grass slope down to the meadow
    { x0: NORTH_RAMP.x0, z0: NORTH_RAMP.z, y0: 0, x1: NORTH_RAMP.x1, z1: NORTH_RAMP.z, y1: HI, width: NORTH_RAMP.w }, // the north bank's ramp up to the terrace
    { x0: BLOCK.minX, z0: (BLOCK.minZ + BLOCK.maxZ) / 2, y: BLOCK.y, x1: BLOCK.maxX, z1: (BLOCK.minZ + BLOCK.maxZ) / 2, width: BLOCK.maxZ - BLOCK.minZ }, // the lock: a stone block, a wall to her
  ];
  return { base: 0, strips, discs: [], ceilings: [] };
}
export const CANALLOCK_GROUND = createGround(canalLockGroundSpec());

// ---- the water footprints the walk reads (src/world/water.js) --------------------------------------------------------------------------------------------
/** The footbridge's deck: its planks' tops are 0.1 m over the ground (she walks on them: tread, src/world/water.js), 0.5 m past the water on each bank. */
export const FOOT_DECK = Object.freeze({ minX: P.FOOTBRIDGE.x - P.FOOTBRIDGE.w / 2, maxX: P.FOOTBRIDGE.x + P.FOOTBRIDGE.w / 2, minZ: P.POUNDS.lower.minZ - 0.5, maxZ: P.POUNDS.lower.maxZ + 0.5 });
export const FOOT_DECK_TOP = 0.1;
tread(FOOT_DECK, FOOT_DECK_TOP);
/** The lower pound and the upper pound as swimmable rectangles; the footbridge is a deck over the lower one. The chamber is inside the lock block, which she cannot enter. */
export const LOWER_WATER = Object.freeze({ id: 'canallock-lower', kind: 'rect', minX: P.POUNDS.lower.minX, maxX: P.POUNDS.lower.maxX, minZ: P.POUNDS.lower.minZ, maxZ: P.POUNDS.lower.maxZ, shallow: 1,
    decks: Object.freeze([FOOT_DECK]) });
export const UPPER_WATER = Object.freeze({ id: 'canallock-upper', kind: 'rect', minX: P.POUNDS.upper.minX, maxX: P.POUNDS.upper.maxX, minZ: P.POUNDS.upper.minZ, maxZ: P.POUNDS.upper.maxZ, shallow: 1 });
export const CANALLOCK_WATERS = Object.freeze([LOWER_WATER, UPPER_WATER]);

// ---- everything solid: the plan's colliders and the willows' trunks ---------------------------------------------------------------------------------------------
/** The plan's solid things, a trunk under every willow (r 0.3 of its size: a willow is something she walks round) and under each of the verge's trees (drawn on every quality setting: keep 'all'). */
export function canalLockSolids() {
  return [...P.canalLockColliders(), ...P.willows().map((t) => ({ x: t.x, z: t.z, r: Math.round(0.3 * t.s * 100) / 100 })), ...P.VERGE_TREES.map((t) => ({ x: t.x, z: t.z, r: t.r }))];
}

// ---- the walk: every cell she can stand on from the spawn ----------------------------------------------------------------------------------------------------
/** @typedef {{ x: number, z: number, r: number }} Circle */
const free = (/** @type {number} */ x, /** @type {number} */ z, /** @type {Circle[]} */ colliders) => !P.inWater(x, z) && colliders.every((c) => Math.hypot(x - c.x, z - c.z) >= c.r + CAT_R);

/** The cells a cat WALKING can stand on from `spawn`: 0.25 m grid, eight neighbours, each step asked of the ground's own canStep, the colliders and the water (the footbridge is dry). [{ x, z, y }]. */
export function walkFlood({ colliders = /** @type {Circle[]} */ (canalLockSolids()), bounds = B, spawn = /** @type {{ x: number, z: number }} */ (P.CANALLOCK_SPAWN), ground = CANALLOCK_GROUND, step = 0.25 } = {}) {
  const nx = Math.round((bounds.maxX - bounds.minX) / step) + 1;
  const nz = Math.round((bounds.maxZ - bounds.minZ) / step) + 1;
  const seen = new Uint8Array(nx * nz);
  const at = (/** @type {number} */ i, /** @type {number} */ j) => [bounds.minX + i * step, bounds.minZ + j * step];
  const ok = (/** @type {number} */ i, /** @type {number} */ j) => { const [x, z] = at(i, j); return free(x, z, colliders); };
  const si = Math.round((spawn.x - bounds.minX) / step);
  const sj = Math.round((spawn.z - bounds.minZ) / step);
  if (!ok(si, sj)) return [];
  const stack = [[si, sj]];
  seen[si * nz + sj] = 1;
  /** @type {{ x: number, z: number, y: number }[]} */ const out = [];
  while (stack.length) {
    const [i, j] = /** @type {number[]} */ (stack.pop());
    const [x, z] = at(i, j);
    out.push({ x, z, y: ground.y(x, z) });
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const p = i + di; const q = j + dj;
      if (p < 0 || q < 0 || p >= nx || q >= nz || seen[p * nz + q] || !ok(p, q)) continue;
      const [x2, z2] = at(p, q);
      if (!ground.canStep(x, z, x2, z2)) continue;
      seen[p * nz + q] = 1;
      stack.push([p, q]);
    }
  }
  return out;
}

/** Every open cell (dry, off every collider) of the bounds, whether or not she can walk to it, but not the lock's block (a wall in slice 1: its top is coping, the beams are slice 2): the flood must equal this. */
export function openCells({ colliders = /** @type {Circle[]} */ (canalLockSolids()), bounds = B, step = 0.25 } = {}) {
  /** @type {{ x: number, z: number }[]} */ const out = [];
  for (let x = bounds.minX; x <= bounds.maxX + 1e-9; x += step) {
    for (let z = bounds.minZ; z <= bounds.maxZ + 1e-9; z += step) if (free(x, z, colliders) && !(x >= BLOCK.minX && x <= BLOCK.maxX && z >= BLOCK.minZ && z <= BLOCK.maxZ)) out.push({ x, z });
  }
  return out;
}
