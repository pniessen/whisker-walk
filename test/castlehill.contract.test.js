// The Castle Hill contract: every pass's guarantees in one file (docs/test-diet.md). A NEW PASS ADDS ROWS HERE, not a new test file.
// Slice 1 (the place, plan data only): the numbers, the spawn on a path, trees off paths and the hill, a dry ditch crossed by the drawbridge, and that the place can be walked.
import { describe, it, expect } from 'vitest';
import * as P from '../src/world/castlehillplan.js';

// built once: rebuilding every tree and rock for each cell of the flood timed out on CI (30 s)
let cached;
const colliders = () => (cached ??= P.castleHillColliders());

const CAT_R = 0.35; // CAT_RADIUS (src/playermove.js): the walk keeps the cat's centre this far outside every collider
const B = P.CASTLEHILL_BOUNDS;
const inside = (x, z) => x >= B.minX && x <= B.maxX && z >= B.minZ && z <= B.maxZ;
const inRect = (r, x, z) => x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ;
const onBridge = (x, z) => Math.abs(x - P.DRAWBRIDGE.x) <= P.DRAWBRIDGE.w / 2 && Math.abs(z - P.DRAWBRIDGE.z) <= P.DRAWBRIDGE.d / 2;
/** The meadow is free ground; the hill's grassy sides are not (the hill is climbed by the path, the ditch crossed by the drawbridge), the top is. */
function walkable(x, z) {
  if (!inside(x, z)) return false;
  const hillFootprint = x > P.HILL.top.minX - 4 && x < P.HILL.top.maxX + 4 && z > P.HILL.top.minZ - 4 && z < P.DITCH.maxZ + 1;
  const ground = inRect(P.HILL.top, x, z) || onBridge(x, z) || P.onPath(x, z) || !hillFootprint;
  if (!ground) return false;
  if (inRect(P.DITCH, x, z) && !onBridge(x, z)) return false;
  return !colliders().some((c) => Math.hypot(x - c.x, z - c.z) < c.r + CAT_R);
}
function flood() {
  const step = 0.5;
  const seen = new Set();
  const q = [[Math.round(P.CASTLEHILL_SPAWN.x / step), Math.round(P.CASTLEHILL_SPAWN.z / step)]];
  while (q.length) {
    const [i, j] = q.pop();
    const k = `${i},${j}`;
    if (seen.has(k) || !walkable(i * step, j * step)) continue;
    seen.add(k);
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) q.push([i + a, j + b]);
  }
  return { reach: (x, z) => seen.has(`${Math.round(x / step)},${Math.round(z / step)}`), size: seen.size };
}

describe('Castle Hill: the plan', () => {
  it('names the place and pins the numbers (an invented hilltop garden-castle, nothing warlike)', () => {
    expect(P.CASTLEHILL_NAME).toBe('Castle Hill');
    expect(B).toEqual({ minX: -48, maxX: 48, minZ: -42, maxZ: 42 });
    expect(P.CASTLEHILL_SPAWN).toEqual({ x: 0, z: 36 });
    expect(P.HOP_DOWNS).toHaveLength(3);
    expect(P.meadowTrees()).toEqual(P.meadowTrees()); // seeded: the same every time
  });
  it('puts the arrival on the winding path, 1 m inside its edge', () => {
    expect(P.pathGap(P.CASTLEHILL_SPAWN.x, P.CASTLEHILL_SPAWN.z)).toBeLessThanOrEqual(-1);
    expect(P.inWater(P.CASTLEHILL_SPAWN.x, P.CASTLEHILL_SPAWN.z)).toBe(false);
  });
  it('keeps the ditch dry and the drawbridge spanning it, flush with the courtyard', () => {
    expect(P.DRAWBRIDGE.z - P.DRAWBRIDGE.d / 2).toBeLessThanOrEqual(P.DITCH.minZ);
    expect(P.DRAWBRIDGE.z + P.DRAWBRIDGE.d / 2).toBeGreaterThanOrEqual(P.DITCH.maxZ);
    expect(P.DRAWBRIDGE.y).toBe(P.HILL.y);
  });
  it('keeps trees and points of interest inside the bounds, off the paths, the hill and the ditch', () => {
    for (const t of P.meadowTrees()) { expect(inside(t.x, t.z)).toBe(true); expect(P.onPath(t.x, t.z)).toBe(false); expect(inRect(P.HILL.top, t.x, t.z)).toBe(false); expect(inRect(P.DITCH, t.x, t.z)).toBe(false); }
    for (const p of P.CASTLEHILL_POIS) expect(inside(p.x, p.z)).toBe(true);
  });
  it('lets the cat walk up the meadow path, over the drawbridge and through the gate, to the courtyard and every point of interest', () => {
    const { reach, size } = flood();
    expect(size).toBeGreaterThan(10000);
    expect(reach(P.DRAWBRIDGE.x, P.DRAWBRIDGE.z)).toBe(true);
    expect(reach(0, 1)).toBe(true); // inside the gate, in the courtyard
    for (const p of P.CASTLEHILL_POIS) expect(reach(p.x, p.z) || colliders().some((c) => Math.hypot(p.x - c.x, p.z - c.z) < c.r + CAT_R)).toBe(true);
  });
});

// ---- slice 1, the layout: the walk's own ground (strips and discs, src/ground.js), not the flat flood above ------------------------------------------------------------------------
describe("Castle Hill: the layout, on the walk's ground", async () => {
  const THREE = await import('three');
  const { stubCanvasDocument } = await import('./helpers/canvas.js');
  stubCanvasDocument({ pointerLock: true });
  const { build } = await import('../src/world/castlehill.js');
  await (await import('../src/world/castlehillstages.js')).loadCastlehillStages();
  const { validateGround } = await import('../src/ground.js');
  const { isWalkableAt } = await import('../src/player.js');
  const { DEV_WORLD_IDS } = await import('../src/devworlds.js');
  const area = build(new THREE.Scene());
  const ground = area.ground;
  const STEP = 0.5;
  const standable = (x, z) => isWalkableAt(area, x, z) && ground.y(x, z) > P.PIT + 0.5;
  /** The four-neighbour flood from the spawn across the ground's own step rule (a rim of 0.3 m or more is a wall both ways). */
  function floodGround() {
    const nx = Math.round((B.maxX - B.minX) / STEP) + 1, nz = Math.round((B.maxZ - B.minZ) / STEP) + 1, seen = new Uint8Array(nx * nz);
    const at = (i, j) => [B.minX + i * STEP, B.minZ + j * STEP];
    const si = Math.round((area.spawn.x - B.minX) / STEP), sj = Math.round((area.spawn.z - B.minZ) / STEP);
    const stack = [[si, sj]];
    seen[si * nz + sj] = 1;
    while (stack.length) {
      const [i, j] = stack.pop();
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
    const free = [], lost = [];
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const [x, z] = at(i, j); if (standable(x, z)) { free.push([x, z]); if (!seen[i * nz + j]) lost.push([x, z]); } }
    return { free, lost, reached: (x, z) => seen[Math.round((x - B.minX) / STEP) * nz + Math.round((z - B.minZ) / STEP)] === 1 };
  }
  const flooded = floodGround();

  it("is a dev-switch place with the plan's ground, colliders and points of interest, and no life", () => {
    expect(DEV_WORLD_IDS).toContain('castlehill');
    expect(area.ground.flat).toBe(false);
    expect(area.colliders).toEqual(P.castleHillColliders());
    expect(area.pois).toEqual(P.CASTLEHILL_POIS);
    expect(area.collectibles).toEqual([]);
    expect(area.critterSpawns).toEqual([]);
  });
  it('lays every stair, flight and slope at 1 in 3 or gentler, and every number is finite', () => {
    expect(validateGround(P.castleHillGroundSpec())).toEqual([]);
  });
  it('every free point is reachable from the spawn by walking (the stairs, the nooks, the Bell Tower, the stump, both ends of the north wall)', () => {
    expect(flooded.free.length).toBeGreaterThan(20000);
    expect(flooded.lost, `unreached: ${flooded.lost.slice(0, 8).join(' | ')}`).toEqual([]);
    for (const p of P.CASTLEHILL_POIS) expect(flooded.reached(p.x, p.z), `${p.x},${p.z}`).toBe(true);
    for (const [x, z] of [[-20, -26], [-20, -15], [20, -28], [-2, -28], [-13, 0], [13, 0]]) expect(flooded.reached(x, z), `${x},${z}`).toBe(true);
  });
  it("stands her at the plan's heights: the spawn on the meadow, the courtyard and bridge at 6, the walk at 9, the nooks, the tower, the stump, the ledge", () => {
    const y = (x, z) => ground.y(x, z);
    expect(y(P.CASTLEHILL_SPAWN.x, P.CASTLEHILL_SPAWN.z)).toBe(0);
    expect(y(P.DRAWBRIDGE.x, P.DRAWBRIDGE.z)).toBe(P.HILL.y);
    expect(y(0, -10)).toBe(P.HILL.y);
    expect(y(0, 12)).toBeCloseTo(P.HILL.y, 6); // the path arrives level with the bridge
    expect(y(10, 2)).toBe(P.WALL.y);
    expect(y(P.NOOK_GATE.x, P.NOOK_GATE.z)).toBe(P.NOOK_GATE.floorY);
    expect(y(P.NOOK_LOOKOUT.x, P.NOOK_LOOKOUT.z)).toBe(P.NOOK_LOOKOUT.floorY);
    expect(y(P.BELL_TOWER.x, P.BELL_TOWER.z)).toBe(P.BELL_TOWER.floorY);
    expect(y(P.BELL_TOWER.x, -15)).toBe(P.BELL_TOWER.landingY);
    expect(y(P.BROKEN_CORNER.x, P.BROKEN_CORNER.z)).toBe(P.BROKEN_CORNER.stumpY);
    expect(y(-2, -28)).toBeCloseTo(P.CRUMBLED_GAP.ledgeY, 6);
  });
  it('never drops her: every edge off the walk, the stairs, the bridge and the flights is a rim she cannot step over, and no step the ground allows is more than 0.3 m', () => {
    const blocked = (x0, z0, x1, z1) => !ground.canStep(x0, z0, x1, z1);
    const climb = P.winding();
    for (let i = 0; i + 1 < climb.length; i++) expect(ground.canStep(climb[i][0], climb[i][1], climb[i + 1][0], climb[i + 1][1]), `the path's leg ${i}`).toBe(true); // the causeway climbs without a step
    expect(blocked(-7, 21.75, -7, 25.5)).toBe(true); // off the bank's edge
    expect(blocked(-5, 2, -5, 4)).toBe(true); // off the south wall's outer edge
    expect(blocked(-10, 2, -10, 0.5)).toBe(true); // off its inner edge, onto the courtyard
    expect(blocked(1, 9.5, 2.5, 9.5)).toBe(true); // off the bridge into the ditch
    expect(blocked(-8, 0, -8, -2)).toBe(true); // off a wall stair
    expect(blocked(-20, -20, -22, -20)).toBe(true); // off the Bell Tower's flight
    let bad = 0;
    for (const [x, z] of flooded.free) for (const [dx, dz] of [[STEP, 0], [0, STEP]]) {
      const nx = x + dx, nz = z + dz;
      if (standable(nx, nz) && Math.abs(ground.y(nx, nz) - ground.y(x, z)) > 0.3 && ground.canStep(x, z, nx, nz)) bad++;
    }
    expect(bad).toBe(0);
  });
  it("puts nothing solid on the path, the bridge or the gate's passage", () => {
    for (const c of area.colliders) {
      const isPillar = P.GATEHOUSE.pillars.some((p) => p.x === c.x && p.z === c.z);
      if (!isPillar && P.pathGap(c.x, c.z) < -0.5 - c.r + 1 && P.pathGap(c.x, c.z) < 0) expect.fail(`a collider at ${c.x},${c.z} stands on a path`);
    }
    for (const p of [[0, 36], [0, 12], [0, 9.5], [0, 3], [0, 0], [-8, 0], [8, 0]]) for (const c of area.colliders) expect(Math.hypot(p[0] - c.x, p[1] - c.z), `${p} against ${c.x},${c.z}`).toBeGreaterThan(c.r + CAT_R);
  });
  it("draws the place from the plan: the hill follows the ground where she stands, and the stage adds the castle in a handful of meshes", () => {
    for (const [x, z] of flooded.free) { // the drawn hill is under her feet on the meadow and the hilltop, and never over them
      const gy = ground.y(x, z);
      if (gy === 0) expect(P.hillY(x, z), `meadow ${x},${z}`).toBe(0);
      if (gy === P.HILL.y && z < P.HILL.top.maxZ) expect(P.hillY(x, z), `hilltop ${x},${z}`).toBeGreaterThan(5.99);
    }
    const scene = new THREE.Scene();
    build(scene);
    let meshes = 0, tris = 0;
    scene.traverse((o) => { if (o.isMesh) { meshes++; tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; } });
    expect(meshes).toBeGreaterThan(8);
    expect(meshes).toBeLessThan(40);
    expect(tris).toBeLessThan(60000);
  });
});
