import { gorgeGround } from '../../src/world/gorgeshape.js';

// The Gorge's walkability flood ("Task 2's flood"): from the spawn, on a
// 0.25 m grid over the map's bounds, four-neighbour, stepping wherever
// ground.canStep allows. Water is ignored: the stream is wadeable.
//
// GORGE_BOUNDS and GORGE_SPAWN are the numbers table's; gorge.js owns them
// from Task 4, and this helper can import them from there then.
export const GORGE_BOUNDS = Object.freeze({ minX: -50, maxX: 50, minZ: -50, maxZ: 50 });
export const GORGE_SPAWN = Object.freeze({ x: -44, z: -11 });
export const FLOOD_STEP = 0.25;

const { minX, maxX, minZ, maxZ } = GORGE_BOUNDS;
const NX = Math.round((maxX - minX) / FLOOD_STEP) + 1;
const NZ = Math.round((maxZ - minZ) / FLOOD_STEP) + 1;
const cellX = (i) => minX + i * FLOOD_STEP;
const cellZ = (j) => minZ + j * FLOOD_STEP;

// floodGorge({ blocked }) -> { ground, reached(x, z), reachedHigh(x, z) (on the hanging bridge), forEachReached(fn), grid }.
// `blocked(x, z)` removes cells from the flood. reached() snaps to the
// nearest grid cell; points outside the bounds are never reached. The
// unblocked flood is computed once per test file and shared.
let shared = null;
export function floodGorge({ blocked = null } = {}) {
  if (!blocked && shared) return shared;
  const ground = gorgeGround();
  const seen = new Uint8Array(NX * NZ);
  const si = Math.round((GORGE_SPAWN.x - minX) / FLOOD_STEP);
  const sj = Math.round((GORGE_SPAWN.z - minZ) / FLOOD_STEP);
  if (blocked?.(cellX(si), cellZ(sj))) throw new Error('the flood start is blocked');
  // The Gorge's ground is stacked (the hanging bridge is over the floor), so a cell can be walked at two heights: the floor
  // under the log and the bridge itself. The flood walks each cell once per layer (0: her feet low, 1: on the bridge, 5 m up and
  // more over a cell under it), noting her height on the ground (focus) before every step, as the walk does.
  const seenHigh = new Uint8Array(NX * NZ);
  const seenLow = new Uint8Array(NX * NZ);
  const hLow = new Float32Array(NX * NZ);
  const hHigh = new Float32Array(NX * NZ);
  const under = (x, z) => x >= -18 && x <= 2.4 && Math.abs(z + 26) <= 1.01;
  const layerOf = (x, z, h) => (under(x, z) && h >= 5 ? 1 : 0);
  const stack = [[si * NZ + sj, ground.y(GORGE_SPAWN.x, GORGE_SPAWN.z)]];
  seen[stack[0][0]] = 1;
  seenLow[stack[0][0]] = 1;
  hLow[stack[0][0]] = stack[0][1];
  const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  while (stack.length) {
    const [k, h] = stack.pop();
    const i = Math.floor(k / NZ);
    const j = k - i * NZ;
    const ax = cellX(i);
    const az = cellZ(j);
    for (const [di, dj] of DIRS) {
      const p = i + di;
      const q = j + dj;
      if (p < 0 || q < 0 || p >= NX || q >= NZ) continue;
      const n = p * NZ + q;
      const bx = cellX(p);
      const bz = cellZ(q);
      if (blocked?.(bx, bz)) continue;
      ground.focus?.(h, ax, az);
      if (!ground.canStep(ax, az, bx, bz)) continue;
      const bh = ground.y(bx, bz);
      const up = layerOf(bx, bz, bh) === 1;
      const layer = up ? seenHigh : seenLow;
      if (layer[n]) continue;
      layer[n] = 1;
      (up ? hHigh : hLow)[n] = bh;
      seen[n] = 1;
      stack.push([n, bh]);
    }
  }
  ground.focus?.(0, 0, 0);
  const reached = (x, z) => {
    const i = Math.round((x - minX) / FLOOD_STEP);
    const j = Math.round((z - minZ) / FLOOD_STEP);
    return i >= 0 && j >= 0 && i < NX && j < NZ && seen[i * NZ + j] === 1;
  };
  const reachedHigh = (x, z) => {
    const i = Math.round((x - minX) / FLOOD_STEP);
    const j = Math.round((z - minZ) / FLOOD_STEP);
    return i >= 0 && j >= 0 && i < NX && j < NZ && seenHigh[i * NZ + j] === 1;
  };
  // Once for each layer a cell was reached in, with her height noted on the ground (focus), so the ground reads there as she does.
  const forEachReached = (fn) => {
    for (let i = 0; i < NX; i++) {
      for (let j = 0; j < NZ; j++) {
        const n = i * NZ + j;
        for (const [seenL, hL] of [[seenLow, hLow], [seenHigh, hHigh]]) {
          if (!seenL[n]) continue;
          ground.focus?.(hL[n], cellX(i), cellZ(j));
          fn(cellX(i), cellZ(j));
        }
      }
    }
    ground.focus?.(0, 0, 0);
  };
  const forEachCell = (fn) => {
    for (let i = 0; i < NX; i++) {
      for (let j = 0; j < NZ; j++) fn(cellX(i), cellZ(j), seen[i * NZ + j] === 1);
    }
  };
  const result = Object.freeze({
    ground, reached, reachedHigh, forEachReached, forEachCell,
    grid: Object.freeze({ minX, minZ, step: FLOOD_STEP, nx: NX, nz: NZ, seen }),
  });
  if (!blocked) shared = result;
  return result;
}
