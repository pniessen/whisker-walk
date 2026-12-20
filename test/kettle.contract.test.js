// The Geyser Basin contract: every pass's guarantees in one file (docs/test-diet.md). A NEW PASS ADDS ROWS HERE, not a new test file.
// Slice 1 (the place): the build uses the plan's numbers; every free point is reachable from the spawn; the pools and the geyser are walled; nothing stands on a board.
import { describe, it, expect } from 'vitest';
import * as P from '../src/world/kettleplan.js';
import { build } from '../src/world/kettle.js';
import { ST } from '../src/world/kettlestages.js';
import { loadKettleStages } from '../src/world/kettlestages.js';
import { devWorldShortcut } from '../src/devworlds.js';

const CAT_R = 0.35; // CAT_RADIUS (src/playermove.js)
const B = P.KETTLE_BOUNDS;
const S = P.KETTLE_SPAWN;
const inside = (/** @type {number} */ x, /** @type {number} */ z) => x >= B.minX && x <= B.maxX && z >= B.minZ && z <= B.maxZ;
const cs = P.kettleColliders();
const hit = (/** @type {number} */ x, /** @type {number} */ z, pad = CAT_R) => cs.find((c) => Math.hypot(x - c.x, z - c.z) < c.r + pad);
const STEP = 0.25;
const flood = (() => {
  const seen = new Set(), q = [[Math.round(S.x / STEP), Math.round(S.z / STEP)]];
  while (q.length) { const [i, j] = /** @type {number[]} */ (q.pop()), key = i + ',' + j; if (seen.has(key) || !inside(i * STEP, j * STEP) || hit(i * STEP, j * STEP)) continue; seen.add(key); q.push([i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]); }
  return seen;
})();
const reached = (/** @type {number} */ x, /** @type {number} */ z, d = 0.5) => { for (let a = -d; a <= d; a += STEP) for (let c = -d; c <= d; c += STEP) if (flood.has(Math.round((x + a) / STEP) + ',' + Math.round((z + c) / STEP))) return true; return false; };

describe('Geyser Basin: the plan', () => {
  it('names the place and keeps the spawn inside the bounds', () => {
    expect(P.KETTLE_NAME).toBe('Geyser Basin');
    expect(inside(S.x, S.z)).toBe(true);
  });
});

describe('Geyser Basin: the layout (slice 1)', () => {
  it('is reached only by ?kettle=1: no switch, no shortcut', () => {
    expect(devWorldShortcut()).not.toBe('kettle');
    /** @type {any} */ (globalThis).location = { search: '?kettle=1' };
    try { expect(devWorldShortcut()).toBe('kettle'); } finally { delete (/** @type {any} */ (globalThis)).location; }
  });
  it('builds a bare walkable place from the plan: its bounds, spawn, points, colliders, no life', async () => {
    await loadKettleStages();
    const scene = new (await import('three')).Scene();
    const w = build(scene);
    expect(w.bounds).toEqual(B);
    expect(w.spawn).toEqual(S);
    expect(w.pois).toEqual(P.KETTLE_POIS.map((p) => ({ ...p })));
    expect(w.colliders.length).toBe(cs.length);
    expect(w.waters).toEqual([]);
    expect(w.collectibles).toEqual([]);
    expect(w.critterSpawns).toEqual([]);
    expect(ST.b).toBeTruthy();
    expect(scene.children.length).toBeGreaterThan(2);
  });
  it('reaches every free point of interest from the spawn on foot (the hut by its door)', () => {
    expect(flood.size).toBeGreaterThan(4000);
    for (const p of P.KETTLE_POIS) {
      if (P.inWater(p.x, p.z) && !P.onPath(p.x, p.z)) continue;
      const c = hit(p.x, p.z, 0);
      expect(reached(p.x, p.z, c ? c.r + CAT_R + 2 : 0.5), `${p.x},${p.z}`).toBe(true);
    }
  });
  it('reaches the deck, the geyser spot and the far end of the shelf by boards from the spawn', () => {
    for (const [x, z] of [[28, -26], [28, -2], [-20.5, 18], [17.5, -26], [-6, -10], [-38, 34.5]]) expect(reached(x, z), `${x},${z}`).toBe(true);
  });
  it('never lets her stand in a pool, on the geyser or in the mud, even through the shelf gap', () => {
    const wet = (/** @type {number} */ x, /** @type {number} */ z) => {
      const R = P.POOLS[0];
      if (((x - R.x) / ((R.w ?? 0) / 2)) ** 2 + ((z - R.z) / ((R.d ?? 0) / 2)) ** 2 < 1) return !P.onPath(x, z) || x < -18.5; // the rainbow pool: only the ledge is walkable
      if (P.POOLS.slice(1).some((p) => Math.hypot(x - p.x, z - p.z) < p.r)) return true;
      return Math.hypot(x - P.GEYSER.x, z - P.GEYSER.z) < P.GEYSER.fenceR - 0.5;
    };
    const ledge = (/** @type {number} */ x, /** @type {number} */ z) => x >= P.SHELF.x - 2 && x <= P.SHELF.x + 2 && Math.abs(z - P.SHELF.z) <= 1;
    for (const key of flood) { const [i, j] = key.split(',').map(Number); const x = i * STEP, z = j * STEP; if (wet(x, z) && !ledge(x, z)) throw new Error(`reached water at ${x},${z}`); }
  });
  it('lets her stand on the warm shelf and on all three paw plates', () => {
    for (const [x, z] of [...P.PLATES, [P.SHELF.x, P.SHELF.z]]) expect(flood.has(Math.round(x / STEP) + ',' + Math.round(z / STEP)), `${x},${z}`).toBe(true);
  });
  it('stands nothing solid on a board: no post, vent, ledge or shrub is more than 0.12 m inside a path', () => {
    for (const c of cs) expect(P.pathGap(c.x, c.z), JSON.stringify(c)).toBeGreaterThanOrEqual(-0.12);
  });
  it('leaves the boardwalks wide enough to walk: 0.7 m free at every metre of every segment', () => {
    for (const g of P.PATHS) for (const [ax, az, bx, bz] of g.segs) {
      const n = Math.ceil(Math.hypot(bx - ax, bz - az));
      for (let i = 0; i <= n; i++) { const x = ax + ((bx - ax) * i) / n, z = az + ((bz - az) * i) / n; expect(reached(x, z, 1), `${x},${z}`).toBe(true); } // the doorstep's end is 1 m from the hut's circle
    }
  });
  it('keeps the rail posts close enough to be a wall (0.9 m apart at most) round every pool', () => {
    const ps = P.rails();
    for (const p of P.POOLS.slice(1)) {
      const ring = ps.filter(([x, z]) => Math.abs(Math.hypot(x - p.x, z - p.z) - (p.r + 0.9)) < 0.05);
      expect(ring.length, p.colour).toBeGreaterThanOrEqual(Math.floor((2 * Math.PI * (p.r + 0.9)) / 0.9) - 1);
    }
  });
  it('keeps the scatters clear of the boards and the pools', () => {
    for (const c of [...P.crustLedges(), ...P.dryShrubs()]) { expect(P.pathGap(c.x, c.z)).toBeGreaterThan(0.8); expect(P.inWater(c.x, c.z)).toBe(false); }
  });
});
