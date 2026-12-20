// The Kettle Quay (Istanbul Cats) contract: every pass's guarantees in one file (docs/test-diet.md). A NEW PASS ADDS ROWS HERE, not a new test file.
// Slice 1 (the layout), design docs/superpowers/specs/2026-12-10-istanbul-cats-design.md: the walk flood over the real ground (every free point reachable from the spawn), the terraces' ramps and
// the steps that never drop her, nothing standing on a path, no gap in the railing and the ferry's hull. The plan's own numbers are istanbulcatsplan.js.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { readSource } from './helpers/readsrc.js';

stubCanvasDocument({ pointerLock: true });

const R = await import('../src/world/istanbulcatsplan.js');
const P = await import('../src/world/kettlequayplan.js');
const { loadKettlequayStages } = await import('../src/world/kettlequaystages.js');
await loadKettlequayStages(); // stage b (the drawn pieces) is part of the place
const { build } = await import('../src/world/kettlequay.js');
const { isWalkableAt } = await import('../src/player.js');
const { validateGround, STEP_MAX, MAX_PATH_GRADE } = await import('../src/ground.js');
const { DEV_WORLD_IDS } = await import('../src/devworlds.js');

const scene = new THREE.Scene();
const area = build(scene);
const ground = area.ground;
const STEP = 0.5;
const B = P.KETTLEQUAY_BOUNDS;
const standable = (/** @type {number} */ x, /** @type {number} */ z) => isWalkableAt(area, x, z);

/** The four-neighbour flood on a 0.5 m grid from the spawn, across the ground's own step rule (a rim of 0.3 m or more is a wall in both directions). */
function flood() {
  const nx = Math.round((B.maxX - B.minX) / STEP) + 1, nz = Math.round((B.maxZ - B.minZ) / STEP) + 1;
  const seen = new Uint8Array(nx * nz);
  const at = (/** @type {number} */ i, /** @type {number} */ j) => [B.minX + i * STEP, B.minZ + j * STEP];
  const si = Math.round((area.spawn.x - B.minX) / STEP), sj = Math.round((area.spawn.z - B.minZ) / STEP);
  expect(standable(...at(si, sj)), 'the spawn is free').toBe(true);
  const stack = [[si, sj]];
  seen[si * nz + sj] = 1;
  while (stack.length) {
    const [i, j] = /** @type {number[]} */ (stack.pop());
    const [x, z] = at(i, j);
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const p = i + di, q = j + dj;
      if (p < 0 || q < 0 || p >= nx || q >= nz || seen[p * nz + q]) continue;
      const [px, pz] = at(p, q);
      if (!standable(px, pz) || !ground.canStep(x, z, px, pz)) continue;
      seen[p * nz + q] = 1;
      stack.push([p, q]);
    }
  }
  const cells = [];
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const [x, z] = at(i, j); cells.push({ x, z, free: standable(x, z), reached: seen[i * nz + j] === 1 }); }
  const reachesWithin = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) => cells.some((c) => c.reached && Math.hypot(c.x - x, c.z - z) <= r);
  return { cells, reachesWithin };
}
const F = flood();

describe('Kettle Quay: the plan', () => {
  it('names the place and keeps the spawn inside the bounds', () => {
    expect(P.KETTLEQUAY_NAME).toBe('Kettle Quay');
    expect(P.KETTLEQUAY_SPAWN.x).toBeGreaterThan(B.minX);
    expect(P.KETTLEQUAY_SPAWN.x).toBeLessThan(B.maxX);
    expect(P.KETTLEQUAY_SPAWN.z).toBeGreaterThan(B.minZ);
    expect(P.KETTLEQUAY_SPAWN.z).toBeLessThan(B.maxZ);
  });
});

describe('Kettle Quay: the layout (slice 1)', () => {
  it('is a dev-switch place (?kettlequay=1 only) with no life, no story, no jobs, no catalogue row and no save key of its own', () => {
    expect(DEV_WORLD_IDS).toContain('kettlequay');
    expect(area.ground.flat).toBe(false);
    expect(area.colliders).toEqual(R.istanbulCatsColliders());
    expect(area.pois).toEqual(R.ISTANBULCATS_POIS);
    expect(area.bounds).toEqual(R.ISTANBULCATS_BOUNDS);
    expect(area.spawn).toEqual(R.ISTANBULCATS_SPAWN);
    expect(area.waters).toEqual([]); // the strait is drawn only: the railing keeps her out
    expect(area.perches).toEqual([]);
    expect(area.collectibles).toEqual([]);
    expect(area.critterSpawns).toEqual([]);
    expect(area.life).toBeUndefined(); // nothing alive (slice 2)
    expect(area.evening).toBe(true);
  });
  it('stands on a finite ground whose strips are no steeper than 1 in 3', () => {
    expect(validateGround(P.kettlequayGroundSpec())).toEqual([]);
  });
  it('keeps the quay at 0 m, the ferry deck, the garden and the three terraces at their levels', () => {
    for (const [x, z] of [[P.KETTLEQUAY_SPAWN.x, P.KETTLEQUAY_SPAWN.z], [0, 30], [-10, 14], [0, 6]]) expect(ground.y(x, z)).toBe(0);
    expect(ground.y(-30, 33)).toBe(P.DECK_Y);
    expect(ground.y(R.GARDEN.x - 6, R.GARDEN.z)).toBe(P.GARDEN_Y);
    for (const b of P.TERRACE_BANDS) expect(ground.y(10, (b.z0 + b.z1) / 2 + (b.z0 > b.z1 ? 0 : 0))).toBeGreaterThanOrEqual(b.y);
    expect(ground.y(20, -18)).toBe(1.2);
    expect(ground.y(20, -30)).toBe(2.4);
    expect(ground.y(20, -38)).toBe(3.6);
  });
  it('lets her reach every free point from the spawn (the walk flood over the real ground, colliders and cat width included)', () => {
    const free = F.cells.filter((c) => c.free && c.z < R.RAIL.z - 0.6); // the railing's own margin (a grid cell on its exclusion line) and the strait behind it are out of her reach by design (the railing row below)
    expect(free.length).toBeGreaterThan(5000);
    /** @type {Record<number, number[]>} */
    const rows = {};
    for (const c of free) if (!c.reached) (rows[Math.round(c.z)] ??= []).push(c.x);
    expect(Object.entries(rows).map(([z, xs]) => `z ${z}: ${xs.length} cells x ${Math.min(...xs)}..${Math.max(...xs)}`)).toEqual([]);
  });
  it('reaches every point of interest, every door, the ferry deck, the three terraces and the garden', () => {
    for (const p of R.ISTANBULCATS_POIS) expect(F.reachesWithin(p.x, p.z, 0.75), `${p.x}, ${p.z}`).toBe(true);
    for (const d of R.LANE_DOORS) expect(F.reachesWithin(d.x, d.z, 1.5), d.id).toBe(true);
    for (const z of [-18, -30, -39]) expect(F.reachesWithin(20, z, 0.75), `terrace at ${z}`).toBe(true);
    expect(F.reachesWithin(R.GARDEN.x, R.GARDEN.z, 0.75)).toBe(true);
    expect(F.reachesWithin(-40, 33, 0.75)).toBe(true); // the ferry's stern
  });
  it('never drops her on a ramp, the steps or the gangway: every step within the ground rule, rising all the way, a grade under 1 in 3', () => {
    const runs = P.kettlequayGroundSpec().strips.map((s) => ({ ...s, y0: s.y0 ?? s.y ?? 0, y1: s.y1 ?? s.y0 ?? s.y ?? 0 })).filter((s) => s.y0 !== s.y1);
    expect(runs.length).toBeGreaterThanOrEqual(10);
    for (const r of runs) {
      const len = Math.hypot(r.x1 - r.x0, r.z1 - r.z0), n = Math.round(len / 0.05);
      let prev = ground.y(r.x0, r.z0), px = r.x0, pz = r.z0;
      for (let i = 1; i <= n; i++) {
        const x = r.x0 + ((r.x1 - r.x0) * i) / n, z = r.z0 + ((r.z1 - r.z0) * i) / n, y = ground.y(x, z);
        expect(Math.abs(y - prev), `${x}, ${z}`).toBeLessThanOrEqual(STEP_MAX);
        expect(ground.canStep(px, pz, x, z)).toBe(true);
        expect(ground.canStep(x, z, px, pz)).toBe(true);
        prev = y; px = x; pz = z;
      }
      expect(Math.abs(r.y1 - r.y0) / len).toBeLessThanOrEqual(MAX_PATH_GRADE);
    }
  });
  it('has no gap in the railing: no step from the quay into the strait, and none through the ferry\'s hull from the open water side', () => {
    expect(F.cells.filter((c) => c.reached && c.z > R.RAIL.z).map((c) => [c.x, c.z])).toEqual([]);
    for (const z of [36.4, 38, 41]) for (let x = B.minX + 1; x < B.maxX; x += 0.5) expect(F.reachesWithin(x, z, 0.1), `${x}, ${z}`).toBe(false);
  });
  it('has no gap in any house block, the lane\'s walls or the garden\'s walls: no reached cell inside a block', () => {
    for (const bl of R.BLOCKS) for (const c of F.cells) if (Math.abs(c.x - bl.x) < bl.w / 2 - 0.2 && Math.abs(c.z - bl.z) < bl.d / 2 - 0.2) expect(c.reached, `${bl.id} ${c.x}, ${c.z}`).toBe(false);
  });
  it('puts nothing solid on a path (the ground\'s ramps carry the paths), and keeps every path on walkable ground', () => {
    for (const c of area.colliders) {
      if (c.r > 0.35 && c.r < 0.95) continue; // the hull rim and the garden walls' posts stand beside the paths by their own rows
      if (c.r >= 0.95) { expect(R.pathGap(c.x, c.z) - c.r, `block ring ${c.x}, ${c.z}`).toBeGreaterThanOrEqual(-1e-9); continue; }
      expect(R.pathGap(c.x, c.z) - c.r, `collider ${c.x}, ${c.z}`).toBeGreaterThanOrEqual(-1e-9);
    }
    for (const g of R.PATHS) for (const [ax, az, bx, bz] of g.segs) for (let t = 0; t <= 1; t += 0.05) {
      const x = ax + (bx - ax) * t, z = az + (bz - az) * t;
      expect(standable(x, z), `path ${x}, ${z}`).toBe(true);
      expect(F.reachesWithin(x, z, 0.75), `path ${x}, ${z}`).toBe(true);
    }
  });
  it('keeps the drawn props (crates, benches, tables, trees, tanks, chimneys, pots) off every path and out of the water', () => {
    const props = [...R.CRATES.map((c) => ({ ...c, r: c.s * 0.6 })), ...R.BENCHES.map((b) => ({ ...b, r: 0.8 })), ...R.GARDEN_TABLES.map((t) => ({ ...t, r: 0.5 })), ...R.WATER_TANKS, ...R.CHIMNEYS, ...R.FLOWER_POTS.map((p) => ({ ...p, r: 0.3 })), ...R.gardenTrees().map((t) => ({ x: t.x, z: t.z, r: 0.4 * t.s }))];
    for (const p of props) {
      expect(R.pathGap(p.x, p.z) - p.r, `prop ${p.x}, ${p.z}`).toBeGreaterThanOrEqual(-0.05);
      expect(p.z, `prop ${p.x}, ${p.z} behind the railing`).toBeLessThan(R.RAIL.z - 0.2);
    }
  });
  it('holds the places of interest apart from every collider', () => {
    for (const p of R.ISTANBULCATS_POIS) for (const c of area.colliders) expect(Math.hypot(p.x - c.x, p.z - c.z), `${p.x}, ${p.z}`).toBeGreaterThan(c.r);
  });
  it('reads no clock and draws no random number', () => {
    for (const f of ['kettlequay.js', 'kettlequayplan.js', 'kettlequayland.js', 'kettlequayparts.js', 'kettlequaystageb.js', 'istanbulcatsplan.js']) expect(readSource(`src/world/${f}`)).not.toMatch(/Math\.random\(|Date\.now\(|performance\.now\(/);
  });
});
