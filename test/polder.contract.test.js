// The Tulip Polder contract: every pass's guarantees in one file (docs/test-diet.md). A NEW PASS ADDS ROWS HERE, not a new test file.
// Slice 1 (the layout), design docs/superpowers/specs/2026-12-10-tulip-polder-design.md: the walk flood over the real ground (every free point reachable from the spawn), the dyke's ramps that
// never drop her, nothing standing on a path, no gap in the dyke's wall. The plan's own numbers are pinned in test/tulippolder.contract.test.js.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { readSource } from './helpers/readsrc.js';

stubCanvasDocument({ pointerLock: true });

const P = await import('../src/world/polderplan.js');
const { loadPolderStages } = await import('../src/world/polderstages.js');
await loadPolderStages(); // stage b (the dyke, fields, mill, barn and trees) is part of the place
const { build } = await import('../src/world/polder.js');
const { isWalkableAt } = await import('../src/player.js');
const { validateGround, STEP_MAX, MAX_PATH_GRADE } = await import('../src/ground.js');
const { DEV_WORLD_IDS } = await import('../src/devworlds.js');

const scene = new THREE.Scene();
const area = build(scene);
const ground = area.ground;
const STEP = 0.5;
const B = P.POLDER_BOUNDS;
/** The plan's walkable ground: the polder floor east of the dyke's foot, the dyke's top path and its two ramps. */
function inRegion(/** @type {number} */ x, /** @type {number} */ z) {
  const D = P.DYKE;
  if (x < B.minX || x > B.maxX || z < B.minZ || z > B.maxZ) return false;
  if (x >= D.maxX) return true;
  if (Math.abs(x - D.topX) <= D.topPathW / 2) return true;
  return D.ramps.some((r) => Math.abs(z - r.z) <= r.w / 2 && x >= Math.min(r.fromX, r.toX) && x <= Math.max(r.fromX, r.toX));
}
const standable = (/** @type {number} */ x, /** @type {number} */ z) => isWalkableAt(area, x, z) && ground.y(x, z) > P.WALL_BASE + 0.5;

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

describe('Tulip Polder: the plan', () => {
  it('names the place and keeps the spawn inside the bounds', () => {
    expect(P.POLDER_NAME).toBe('Tulip Polder');
    expect(P.POLDER_SPAWN.x).toBeGreaterThan(B.minX);
    expect(P.POLDER_SPAWN.x).toBeLessThan(B.maxX);
    expect(P.POLDER_SPAWN.z).toBeGreaterThan(B.minZ);
    expect(P.POLDER_SPAWN.z).toBeLessThan(B.maxZ);
  });
});

describe('Tulip Polder: the layout (slice 1)', () => {
  it('is a dev-switch place (?polder=1 only) with no life, no story, no jobs, no catalogue row and no save key of its own', () => {
    expect(DEV_WORLD_IDS).toContain('polder');
    expect(area.ground.flat).toBe(false);
    expect(area.colliders).toEqual(P.polderColliders());
    expect(area.pois).toEqual(P.TULIPPOLDER_POIS);
    expect(area.waters).toBe(P.WATERS);
    expect(area.waterFx).toHaveLength(2); // the canal and the river; the sixteen ditch rings are painted
    expect(area.perches).toEqual([]);
    expect(area.collectibles).toEqual([]);
    expect(area.critterSpawns).toEqual([]);
    expect(area.life).toBeUndefined(); // nothing alive: no lambs, storks or ducks (slice 2)
  });
  it('stands on a finite ground whose strips are no steeper than 1 in 3', () => {
    expect(validateGround(P.polderGroundSpec())).toEqual([]);
  });
  it('keeps the polder floor flat at 0 m, the dyke top at 3.5 m and the dyke slope a rim of 4 m', () => {
    for (const [x, z] of [[P.POLDER_SPAWN.x, P.POLDER_SPAWN.z], [30, -30], [-49.9, 0], [7, 0]]) expect(ground.y(x, z)).toBe(0);
    expect(ground.y(P.DYKE.topX, 0)).toBe(P.DYKE.topY);
    expect(ground.y(P.DYKE.topX, B.minZ)).toBe(P.DYKE.topY);
    expect(ground.y(-52, 0)).toBe(P.WALL_BASE);
    expect(ground.y(-58, 0)).toBe(P.WALL_BASE);
  });
  it('lets her reach every free point from the spawn (the walk flood over the real ground, colliders and cat width included)', () => {
    const free = F.cells.filter((c) => c.free && inRegion(c.x, c.z));
    expect(free.length).toBeGreaterThan(15000);
    expect(free.filter((c) => !c.reached).map((c) => [c.x, c.z])).toEqual([]);
    expect(F.cells.filter((c) => c.reached && !inRegion(c.x, c.z))).toEqual([]); // and nowhere else: never down the dyke's slope
  });
  it('reaches every point of interest, both ramps and their feet, the dyke top, every bridge, the quay, the jetty and every field', () => {
    for (const p of [...P.POLDER_POIS, P.QUAY, P.NORTH_LANDING]) expect(F.reachesWithin(p.x, p.z, 0.75), `${p.x}, ${p.z}`).toBe(true);
    for (const r of P.DYKE.ramps) for (const x of [r.fromX, (r.fromX + r.toX) / 2, P.DYKE.topX]) expect(F.reachesWithin(x, r.z, 0.75), `ramp ${r.z} at ${x}`).toBe(true);
    for (const z of [-48, -20, 0, 20, 48]) expect(F.reachesWithin(P.DYKE.topX, z, 0.75), `dyke top at ${z}`).toBe(true);
    expect(F.reachesWithin(P.LIFT_BRIDGE.x, P.LIFT_BRIDGE.z, 0.75)).toBe(true);
    for (const f of P.FIELDS) expect(F.reachesWithin((f.minX + f.maxX) / 2, (f.minZ + f.maxZ) / 2, 0.75), f.id).toBe(true);
    for (const w of P.WATERS) for (const d of w.decks) expect(F.reachesWithin((d.minX + d.maxX) / 2, (d.minZ + d.maxZ) / 2, 0.75), `${w.id} deck`).toBe(true);
  });
  it('crosses the canal only on the lifting bridge, the quay and the jetty, and every field only by its four plank bridges', () => {
    // the canal's east and west banks are joined by the bridge: from the bank at (10, -15) a free walk reaches (4, -15), and no other crossing at the same z.
    expect(F.reachesWithin(4, -15, 0.75) && F.reachesWithin(10, -15, 0.75)).toBe(true);
    const nearDeck = (/** @type {number} */ x, /** @type {number} */ z) => P.WATERS.some((w) => w.decks.some((d) => Math.hypot(Math.max(d.minX - x, 0, x - d.maxX), Math.max(d.minZ - z, 0, z - d.maxZ)) <= 0.3));
    const wet = F.cells.filter((c) => c.reached && P.inWater(c.x, c.z) && !nearDeck(c.x, c.z));
    expect(wet).toEqual([]); // dry feet only: the flood never enters the water, except on a deck's own edge (a grid cell on the edge line)
    for (const f of P.FIELDS) expect(P.ditches().filter((d) => d.id.startsWith(f.id) && d.decks.length === 1)).toHaveLength(4);
  });
  it('never drops her on a ramp: every step within the ground rule, a grade of 1 in 5, rising all the way from the floor to the top path', () => {
    for (const r of P.DYKE.ramps) {
      let prev = ground.y(r.fromX, r.z);
      expect(prev).toBe(0);
      for (let x = r.fromX; x >= r.toX - 1e-9; x -= 0.05) {
        const y = ground.y(x, r.z);
        expect(y, `x ${x}`).toBeGreaterThanOrEqual(prev - 1e-9);
        expect(y - prev).toBeLessThanOrEqual(STEP_MAX);
        expect(ground.canStep(x + 0.05, r.z, x, r.z)).toBe(true);
        expect(ground.canStep(x, r.z, x + 0.05, r.z)).toBe(true);
        prev = y;
      }
      expect(prev).toBeCloseTo(r.rise, 9);
      expect(r.rise / Math.abs(r.fromX - r.toX)).toBeLessThanOrEqual(MAX_PATH_GRADE);
    }
  });
  it('has no gap in the dyke: every step from the floor, a ramp or the top path into its slope is blocked, in both directions', () => {
    let edges = 0;
    for (let x = B.minX; x <= B.maxX; x += 0.25) for (let z = B.minZ; z <= B.maxZ; z += 0.25) {
      if (!inRegion(x, z)) continue;
      for (const [dx, dz] of [[0.25, 0], [-0.25, 0], [0, 0.25], [0, -0.25]]) {
        if (inRegion(x + dx, z + dz)) continue;
        if (x + dx < B.minX || x + dx > B.maxX || z + dz < B.minZ || z + dz > B.maxZ) continue; // the bounds are the walk's own edge
        edges += 1;
        expect(ground.canStep(x, z, x + dx, z + dz), `${x}, ${z} -> ${dx}, ${dz}`).toBe(false);
        expect(ground.canStep(x + dx, z + dz, x, z)).toBe(false);
      }
    }
    expect(edges).toBeGreaterThan(1000);
  });
  it('puts nothing solid on a path, and keeps every path and tree on walkable, dry ground', () => {
    for (const c of area.colliders) {
      if (c.r > 1.5) continue; // the barn's ring and the mill, checked below
      expect(P.pathGap(c.x, c.z) - c.r, `collider ${c.x}, ${c.z}`).toBeGreaterThanOrEqual(-1e-9);
    }
    expect(P.pathGap(P.MILL.x, P.MILL.z) - (P.MILL.r + 0.3)).toBeGreaterThanOrEqual(0);
    for (const c of area.colliders.filter((q) => q.r > 1.5 || Math.abs(q.x - P.BARN.x) < P.BARN.w / 2 + 1 && Math.abs(q.z - P.BARN.z) < P.BARN.d / 2 + 1)) expect(P.pathGap(c.x, c.z) - c.r, `solid ${c.x}, ${c.z}`).toBeGreaterThanOrEqual(-1e-9);
    for (const g of P.PATHS) for (const [ax, az, bx, bz] of g.segs) for (let t = 0; t <= 1; t += 0.05) {
      const x = ax + (bx - ax) * t, z = az + (bz - az) * t;
      expect(ground.y(x, z), `path ${x}, ${z}`).toBeGreaterThan(P.WALL_BASE + 0.5);
    }
    for (const t of [...P.poplars(), ...P.willows()]) { expect(ground.y(t.x, t.z)).toBe(0); expect(P.inWater(t.x, t.z)).toBe(false); }
  });
  it('holds the places of interest apart from every collider, and keeps the stork pole and the winch post on dry ground', () => {
    for (const p of P.POLDER_POIS) for (const c of area.colliders) expect(Math.hypot(p.x - c.x, p.z - c.z), `${p.x}, ${p.z}`).toBeGreaterThan(c.r);
    for (const p of [P.STORK_POLE, P.WINCH_POST]) expect(P.inWater(p.x, p.z)).toBe(false);
  });
  it('reads no clock and draws no random number', () => {
    for (const f of ['polder.js', 'polderplan.js', 'polderland.js', 'polderparts.js', 'polderstageb.js']) expect(readSource(`src/world/${f}`)).not.toMatch(/Math\.random\(|Date\.now\(|performance\.now\(/);
  });
});
