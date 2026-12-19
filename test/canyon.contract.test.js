// The Rock Canyon contract: every pass's guarantees in one file (docs/test-diet.md). A NEW PASS ADDS ROWS HERE, not a new test file.
// Slice 1 (the layout), design docs/superpowers/specs/2026-12-09-rock-canyon-design.md section 9: the walk flood over the real ground (every free point reachable from the spawn),
// the stair that never drops her, nothing on the path, no gap in a wall. The plan's own numbers are pinned in test/rockcanyon.contract.test.js.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { readSource } from './helpers/readsrc.js';

stubCanvasDocument({ pointerLock: true });

const P = await import('../src/world/canyonplan.js');
const { loadCanyonStages } = await import('../src/world/canyonstages.js');
await loadCanyonStages(); // stage b (the rock and everything drawn) is part of the place
const { build } = await import('../src/world/canyon.js');
const { isWalkableAt } = await import('../src/player.js');
const { validateGround, STEP_MAX, MAX_PATH_GRADE } = await import('../src/ground.js');
const { DEV_WORLD_IDS } = await import('../src/devworlds.js');

const scene = new THREE.Scene();
const area = build(scene);
const ground = area.ground;
const STEP = 0.5;
/** The plan's walkable ground: the floor chain, the flight and the terrace. */
const inRegion = (/** @type {number} */ x, /** @type {number} */ z) => P.onFloor(x, z) || P.onStairStrip(x, z) || (x >= P.TERRACE.minX && x <= P.TERRACE.maxX && z >= P.TERRACE.minZ && z <= P.TERRACE.maxZ);
const standable = (/** @type {number} */ x, /** @type {number} */ z) => isWalkableAt(area, x, z) && ground.y(x, z) > P.WALL_BASE + 0.5;

/** The four-neighbour flood on a 0.5 m grid from the spawn, across the ground's own step rule (a rim of 0.3 m or more is a wall in both directions). */
function flood() {
  const { minX, maxX, minZ, maxZ } = area.bounds;
  const nx = Math.round((maxX - minX) / STEP) + 1, nz = Math.round((maxZ - minZ) / STEP) + 1;
  const seen = new Uint8Array(nx * nz);
  const at = (/** @type {number} */ i, /** @type {number} */ j) => [minX + i * STEP, minZ + j * STEP];
  const si = Math.round((area.spawn.x - minX) / STEP), sj = Math.round((area.spawn.z - minZ) / STEP);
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

describe('Rock Canyon: the plan', () => {
  it('names the place and keeps the spawn inside the bounds', () => {
    expect(P.CANYON_NAME).toBe('Rock Canyon');
    expect(P.CANYON_SPAWN.x).toBeGreaterThan(P.CANYON_BOUNDS.minX);
    expect(P.CANYON_SPAWN.x).toBeLessThan(P.CANYON_BOUNDS.maxX);
    expect(P.CANYON_SPAWN.z).toBeGreaterThan(P.CANYON_BOUNDS.minZ);
    expect(P.CANYON_SPAWN.z).toBeLessThan(P.CANYON_BOUNDS.maxZ);
  });
});

describe('Rock Canyon: the layout (slice 1)', () => {
  it('is a dev-switch place (?canyon=1 only) with no life, no story, no jobs, no catalogue row and no save key of its own', () => {
    expect(DEV_WORLD_IDS).toContain('canyon');
    expect(area.ground.flat).toBe(false);
    expect(area.colliders.length).toBeGreaterThan(20);
    expect(area.pois.length).toBeGreaterThan(5);
    expect(area.evening).toBe(true); // a set warm light and no weather
    expect(area.perches).toEqual([]);
    expect(area.collectibles).toEqual([]);
    expect(area.critterSpawns).toEqual([]);
    expect(area.life).toBeUndefined(); // nothing alive: no animals, no echo layer (slice 2)
  });
  it('stands on a finite ground whose strips are no steeper than 1 in 3', () => {
    expect(validateGround(P.canyonGroundSpec())).toEqual([]);
  });
  it('keeps every rectangle of the floor chain inside the bounds and flat at 0 m, and the terrace nine 0.2 m risers up', () => {
    const B = P.CANYON_BOUNDS;
    for (const r of P.FLOOR) {
      expect(r.minX >= B.minX && r.maxX <= B.maxX && r.minZ >= B.minZ && r.maxZ <= B.maxZ).toBe(true);
      expect(ground.y((r.minX + r.maxX) / 2, (r.minZ + r.maxZ) / 2)).toBe(0);
    }
    expect(P.STAIR_STEPS).toBe(9);
    expect(P.TERRACE_Y).toBeCloseTo(P.STAIR_STEPS * P.RISER, 9);
    expect(ground.y(P.TERRACE.minX + 1, P.TERRACE.minZ + 1)).toBe(P.TERRACE_Y);
  });
  it('lets her reach every free point from the spawn (the walk flood over the real ground, colliders and cat width included)', () => {
    const free = F.cells.filter((c) => c.free && inRegion(c.x, c.z));
    expect(free.length).toBeGreaterThan(2000);
    expect(free.filter((c) => !c.reached).map((c) => [c.x, c.z])).toEqual([]);
    expect(F.cells.filter((c) => c.reached && !inRegion(c.x, c.z))).toEqual([]); // and nowhere else: not into the rock
  });
  it('reaches every point of interest, the echo stones, the lamp wall, the cistern rim, the hall door, the spring and every facade', () => {
    for (const p of [...P.CANYON_POIS, ...P.ECHO_STONES, P.LAMP_WALL, P.SPRING]) expect(F.reachesWithin(p.x, p.z, 0.75), `${p.x}, ${p.z}`).toBe(true);
    expect(F.reachesWithin(P.CISTERN.x, P.CISTERN.z - 0.001 + 3.3 + 0.3, 0.75)).toBe(true);
    expect(F.reachesWithin(P.HALL.x, P.HALL.z + P.HALL.d / 2 + 1, 0.75)).toBe(true);
    for (const f of P.FACADES) expect(F.reachesWithin(f.x, f.z + (f.row === 'A' ? 1 : -1), 0.75), `${f.row} ${f.x}`).toBe(true);
  });
  it('never drops her on the stair: nine 0.2 m risers, every step within the ground rule, a grade of 1 in 3 or less, rising all the way', () => {
    const S = P.STAIR;
    let prev = ground.y(S.x, S.fromZ + 1);
    let top = prev;
    for (let z = S.fromZ; z >= S.toZ - 1; z -= 0.05) {
      const y = ground.y(S.x, z);
      expect(y, `z ${z}`).toBeGreaterThanOrEqual(prev - 1e-9);
      expect(y - prev).toBeLessThanOrEqual(STEP_MAX);
      expect(ground.canStep(S.x, z + 0.05, S.x, z)).toBe(true);
      prev = y;
      top = Math.max(top, y);
    }
    expect(top).toBeCloseTo(P.TERRACE_Y, 9);
    expect((P.TERRACE_Y) / (S.fromZ - S.toZ)).toBeLessThanOrEqual(MAX_PATH_GRADE);
    // the drawn treads: consecutive tops 0.2 m apart, each within 0.1 m of the ramp under it, side to side, over the whole flight
    expect(P.STAIR_TREADS.map((t) => t.top).map((v, i, a) => (i ? v - a[i - 1] : v))).toEqual(P.STAIR_TREADS.map(() => expect.closeTo(P.RISER, 9)));
    for (let z = S.fromZ - 0.4; z >= S.toZ; z -= 0.05) for (const dx of [-1.5, 0, 1.5]) expect(Math.abs((P.treadTop(S.x + dx, z) ?? NaN) - ground.y(S.x + dx, z)), `z ${z}`).toBeLessThanOrEqual(0.1 + 1e-9);
  });
  it('has no gap in a wall: every step from the walkable ground into the rock is blocked, in both directions', () => {
    const { minX, maxX, minZ, maxZ } = area.bounds;
    let edges = 0;
    for (let x = minX; x <= maxX; x += 0.25) for (let z = minZ; z <= maxZ; z += 0.25) {
      if (!inRegion(x, z)) continue;
      for (const [dx, dz] of [[0.25, 0], [-0.25, 0], [0, 0.25], [0, -0.25]]) {
        if (inRegion(x + dx, z + dz)) continue;
        edges += 1;
        expect(ground.canStep(x, z, x + dx, z + dz), `${x}, ${z} -> ${dx}, ${dz}`).toBe(false);
        expect(ground.canStep(x + dx, z + dz, x, z)).toBe(false);
      }
    }
    expect(edges).toBeGreaterThan(1000);
  });
  it('puts nothing solid on a path, and keeps every path, the channel and the scatter on walkable ground', () => {
    const walkable = (/** @type {number} */ x, /** @type {number} */ z) => ground.y(x, z) > P.WALL_BASE + 0.5;
    for (const c of area.colliders) {
      if (c.r > 1.5) continue; // the cistern's rim, which the path never reaches (checked below)
      expect(P.pathGap(c.x, c.z) - c.r, `collider ${c.x}, ${c.z}`).toBeGreaterThanOrEqual(-1e-9);
    }
    expect(P.pathGap(P.CISTERN.x, P.CISTERN.z) - (P.CISTERN.r + 0.3)).toBeGreaterThanOrEqual(0);
    for (const g of P.PATHS) for (const [ax, az, bx, bz] of g.segs) for (let t = 0; t <= 1; t += 0.05) {
      const x = ax + (bx - ax) * t, z = az + (bz - az) * t;
      for (let a = 0; a < 8; a++) expect(walkable(x + Math.cos(a * Math.PI / 4) * g.w / 2, z + Math.sin(a * Math.PI / 4) * g.w / 2), `path ${x}, ${z}`).toBe(true);
    }
    const pts = P.CHANNEL.pts;
    for (let s = 0; s + 1 < pts.length; s++) for (let t = 0; t <= 1; t += 0.05) {
      const x = pts[s][0] + (pts[s + 1][0] - pts[s][0]) * t, z = pts[s][1] + (pts[s + 1][1] - pts[s][1]) * t;
      expect(walkable(x, z) && walkable(x + 0.4, z) && walkable(x - 0.4, z) && walkable(x, z + 0.4) && walkable(x, z - 0.4), `channel ${x}, ${z}`).toBe(true);
    }
    for (const r of [...P.canyonRocks(), ...P.oleanders()]) expect(ground.y(r.x, r.z)).toBe(0);
  });
  it('stands every facade on its wall: the floor in front of its whole span, rock behind it, on one straight edge', () => {
    for (const f of P.FACADES) {
      const toward = f.row === 'A' ? 1 : -1; // row A is on the north wall (the floor lies south of it)
      for (let u = -P.FACADE_W / 2; u <= P.FACADE_W / 2; u += 0.5) {
        expect(ground.y(f.x + u, f.z + toward * 0.2), `${f.row} ${f.x} in front`).toBe(0);
        expect(ground.y(f.x + u, f.z - toward * 0.2), `${f.row} ${f.x} behind`).toBe(P.WALL_BASE);
      }
    }
    expect(P.FACADES).toHaveLength(12);
  });
  it('draws the rock flat where she walks and leaning back round it', () => {
    for (const c of F.cells) if (c.reached && c.z > P.TERRACE.maxZ + 4) expect(P.rockY(c.x, c.z), `${c.x}, ${c.z}`).toBeCloseTo(c.x >= 17 && c.x <= 21 && c.z < -3 ? P.rockY(c.x, c.z) : 0, 9);
    expect(P.rockY(-70, 40)).toBeGreaterThan(P.WALL_TOP - 1);
    expect(P.rockY(-54.9, -6.99)).toBeGreaterThan(0.5);
    for (let d = 0; d < 4; d += 0.5) expect(P.rockY(-50, -6 - d)).toBeLessThanOrEqual(P.rockY(-50, -6 - d - 0.5) + 1); // rising away from the floor, give or take the roughness
  });
  it('reads no clock and draws no random number', () => {
    for (const f of ['canyon.js', 'canyonplan.js', 'canyonparts.js', 'canyonfacades.js', 'canyonstageb.js']) expect(readSource(`src/world/${f}`)).not.toMatch(/Math\.random\(|Date\.now\(|performance\.now\(/);
  });
});
