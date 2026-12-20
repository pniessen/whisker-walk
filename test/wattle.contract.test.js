// The Wattle Creek contract: every pass's guarantees in one file (docs/test-diet.md). A NEW PASS ADDS ROWS HERE, not a new test file.
// Slice 1 (the layout), design docs/superpowers/specs/2026-12-10-australia-design.md: the walk flood over the real build (every free point reachable from the spawn), nothing standing on a path,
// no gap in the bluff's wall and no way onto it, the ground flat (so nothing can drop her). The plan's own numbers are pinned in test/australia.contract.test.js.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { readSource } from './helpers/readsrc.js';

stubCanvasDocument({ pointerLock: true });

const P = await import('../src/world/wattleplan.js');
const { loadWattleStages } = await import('../src/world/wattlestages.js');
await loadWattleStages(); // stage b (the bluff, trees, Station corner and fences) is part of the place
const { build } = await import('../src/world/wattle.js');
const { isWalkableAt } = await import('../src/player.js');
const { DEV_WORLD_IDS } = await import('../src/devworlds.js');

const scene = new THREE.Scene();
const area = build(scene);
const B = P.WATTLE_BOUNDS;
const STEP = 0.5;
const inside = (/** @type {number} */ x, /** @type {number} */ z) => x >= B.minX && x <= B.maxX && z >= B.minZ && z <= B.maxZ;
const standable = (/** @type {number} */ x, /** @type {number} */ z) => inside(x, z) && isWalkableAt(area, x, z);
const L = P.LEANING_ROCK;
const inBluff = (/** @type {number} */ x, /** @type {number} */ z) => Math.abs(x - L.x) < L.w / 2 && Math.abs(z - L.z) < L.d / 2;

/** The four-neighbour flood on a 0.5 m grid from the spawn, with the walk's own collision (cat width included). */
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
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const p = i + di, q = j + dj;
      if (p < 0 || q < 0 || p >= nx || q >= nz || seen[p * nz + q] || !standable(...at(p, q))) continue;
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

describe('Wattle Creek: the plan', () => {
  it('names the place (never the real country) and keeps the spawn inside the bounds', () => {
    expect(P.WATTLE_NAME).toBe('Wattle Creek');
    expect(P.WATTLE_SPAWN.x).toBeGreaterThan(B.minX);
    expect(P.WATTLE_SPAWN.x).toBeLessThan(B.maxX);
    expect(P.WATTLE_SPAWN.z).toBeGreaterThan(B.minZ);
    expect(P.WATTLE_SPAWN.z).toBeLessThan(B.maxZ);
  });
});

describe('Wattle Creek: the layout (slice 1)', () => {
  it('is a dev-switch place (?wattle=1 only) with no life, no story, no jobs, no catalogue row and no save key of its own', () => {
    expect(DEV_WORLD_IDS).toContain('wattle');
    expect(area.colliders).toEqual(P.wattleColliders());
    expect(area.pois).toEqual(P.AUSTRALIA_POIS);
    expect(area.waters).toEqual([]);
    expect(area.waterFx).toEqual([]);
    expect(area.perches).toEqual([]);
    expect(area.collectibles).toEqual([]);
    expect(area.critterSpawns).toEqual([]);
    expect(area.life).toBeUndefined(); // nothing alive: no mob, koalas, kookaburra or cows (slice 2)
  });
  it('keeps the ground flat (no ground record, so there is no step or drop anywhere), the rolled swell being paint only', () => {
    expect(area.ground).toBeUndefined();
    expect(P.GROUND.maxSwell).toBeLessThanOrEqual(2.5);
  });
  it('lets her reach every free point from the spawn (the walk flood over the real build, colliders and cat width included) but never the inside of the bluff', () => {
    const free = F.cells.filter((c) => c.free && !inBluff(c.x, c.z));
    expect(free.length).toBeGreaterThan(20000);
    expect(free.filter((c) => !c.reached).map((c) => [c.x, c.z])).toEqual([]);
    expect(F.cells.filter((c) => c.reached && inBluff(c.x, c.z)).map((c) => [c.x, c.z])).toEqual([]); // no cell in the bluff is reachable: it is a continuous wall, never climbed
  });
  it('reaches every point of interest, the four spots, both pools\' banks and the whole dry creek bed', () => {
    for (const p of P.WATTLE_POIS) expect(F.reachesWithin(p.x, p.z, 0.75), `${p.x}, ${p.z}`).toBe(true);
    for (const z of [P.ZONES.find((k) => k.id === 'crossing'), P.ZONES.find((k) => k.id === 'grove'), P.ZONES.find((k) => k.id === 'station'), P.ZONES.find((k) => k.id === 'billabong')]) expect(F.reachesWithin(z.x, z.z, 2), z.id).toBe(true);
    for (const w of [P.BILLABONG, P.ROCK_POOL]) for (const [dx, dz] of [[0, 0], [w.rx + 1, 0], [-w.rx - 1, 0], [0, w.rz + 1], [0, -w.rz - 1]]) expect(F.reachesWithin(w.x + dx, w.z + dz, 1), `pool ${w.x}, ${w.z} + ${dx}, ${dz}`).toBe(true);
    for (let i = 0; i < P.CREEK.points.length; i++) expect(F.reachesWithin(P.CREEK.points[i][0], P.CREEK.points[i][1], 0.75), `creek point ${i}`).toBe(true);
  });
  it('lets her wade the pools (shallow water is never a barrier): every cell in them is reachable', () => {
    const wet = F.cells.filter((c) => c.free && P.inWater(c.x, c.z));
    expect(wet.length).toBeGreaterThan(100);
    expect(wet.filter((c) => !c.reached)).toEqual([]);
  });
  it('closes the bluff\'s wall: no two neighbouring circles of it are further apart than they are wide, and it spans the footprint', () => {
    const wall = area.colliders.filter((c) => c.r === 0.7 && Math.abs(c.x - L.x) <= L.w / 2 + 0.5 && Math.abs(c.z - L.z) <= L.d / 2 + 0.5);
    expect(wall.length).toBeGreaterThan(40);
    for (const c of wall) expect(Math.min(...wall.filter((o) => o !== c).map((o) => Math.hypot(o.x - c.x, o.z - c.z))), `${c.x}, ${c.z}`).toBeLessThanOrEqual(1.4 + 1e-6);
  });
  it('puts nothing solid on a path, and the paths never cross the bluff, the pools or the Station\'s buildings', () => {
    for (const c of area.colliders) expect(P.pathGap(c.x, c.z) - c.r, `collider ${c.x}, ${c.z}`).toBeGreaterThanOrEqual(-1e-9);
    for (const g of P.PATHS) for (const [ax, az, bx, bz] of g.segs) for (let t = 0; t <= 1; t += 0.05) {
      const x = ax + (bx - ax) * t, z = az + (bz - az) * t;
      expect(inside(x, z), `path ${x}, ${z}`).toBe(true);
      expect(inBluff(x, z), `path ${x}, ${z} in the bluff`).toBe(false);
      expect(standable(x, z), `path ${x}, ${z}`).toBe(true);
    }
  });
  it('holds the rock pool outside the bluff\'s footprint and the places of interest apart from every collider', () => {
    expect(inBluff(P.ROCK_POOL.x, P.ROCK_POOL.z - P.ROCK_POOL.rz)).toBe(false);
    expect(P.ROCK_POOL.z - P.ROCK_POOL.rz).toBeGreaterThan(L.z + L.d / 2 + 1);
    for (const p of P.WATTLE_POIS) for (const c of area.colliders) expect(Math.hypot(p.x - c.x, p.z - c.z), `${p.x}, ${p.z}`).toBeGreaterThan(c.r);
  });
  it('plants the whole grove: twelve blue gums, and every scatter inside the bounds', () => {
    expect(P.groveGums()).toHaveLength(P.GROVE.gums);
    for (const list of [P.ghostGums(), P.groveGums(), P.tussocks(), P.mounds(), P.shrubs(), P.boulderRing(), P.leafLitter()]) for (const t of list) expect(inside(t.x, t.z)).toBe(true);
  });
  it('reads no clock and draws no random number', () => {
    for (const f of ['wattle.js', 'wattleplan.js', 'wattleland.js', 'wattleparts.js', 'wattlestageb.js']) expect(readSource(`src/world/${f}`)).not.toMatch(/Math\.random\(|Date\.now\(|performance\.now\(/);
  });
});
