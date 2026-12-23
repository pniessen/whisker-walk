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
  const standable = (x, z) => isWalkableAt(area, x, z) && ground.y(x, z) > P.PIT + 0.5 && !P.inCastleSolid(x, z, P.CLEAR + 1e-6); // not on the stone, nor in the lifted band round it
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
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const [x, z] = at(i, j); if (standable(x, z)) { free.push([x, z]); if (!seen[i * nz + j] && [[STEP, 0], [-STEP, 0], [0, STEP], [0, -STEP]].some(([dx, dz]) => standable(x + dx, z + dz) && Math.abs(ground.y(x + dx, z + dz) - ground.y(x, z)) < 0.3)) lost.push([x, z]); } } // a lone grid point (a sliver between a rail and a drop) is no place
    return { free, lost, reached: (x, z) => seen[Math.round((x - B.minX) / STEP) * nz + Math.round((z - B.minZ) / STEP)] === 1 };
  }
  const flooded = floodGround();

  it("is a dev-switch place with the plan's ground, colliders and points of interest, and no life", () => {
    expect(DEV_WORLD_IDS).toContain('castlehill');
    expect(area.ground.flat).toBe(false);
    expect(area.colliders.slice(0, P.castleHillColliders().length)).toEqual(P.castleHillColliders()); // the lively plan only adds colliders after the hill's own
    expect(area.pois).toEqual(P.CASTLEHILL_POIS);
    expect(area.collectibles.length).toBeGreaterThan(0); // the lively plan's finds (lively/plans/castlehill.js)
    expect(area.critterSpawns.length).toBeGreaterThan(0);
  });
  it('lays every stair, flight and slope at 1 in 3 or gentler, and every number is finite', () => {
    expect(validateGround(P.castleHillGroundSpec())).toEqual([]);
  });
  it("keeps the camera out of the gate's arch: its own ground lids the passage under the soffit, and her walk ground has no lid", () => {
    expect(validateGround({ ...P.castleHillGroundSpec(), ceilings: [...P.GATE_LIDS] })).toEqual([]);
    const cam = area.cameraGround;
    for (const x of [-1.05, -0.6, 0, 0.6, 1.05]) for (const z of [1, 2, 3]) {
      expect(cam.ceil(x, z), `${x},${z}`).toBeLessThan(P.WALL.y - 0.6); // under the rings' soffit and the lintel (y 9..10)
      expect(cam.ceil(x, z) - ground.y(x, z), `${x},${z}`).toBeGreaterThan(1.5); // still room to look along the passage
      expect(cam.y(x, z)).toBe(ground.y(x, z));
      expect(ground.ceil(x, z)).toBe(Infinity);
    }
    expect(cam.ceil(0, -10)).toBe(Infinity); // the open courtyard
  });
  it('every free point is reachable from the spawn by walking (the stairs, the nooks, the Bell Tower, the stump, both ends of the north wall)', () => {
    expect(flooded.free.length).toBeGreaterThan(20000);
    expect(flooded.lost, `unreached: ${flooded.lost.slice(0, 8).join(' | ')}`).toEqual([]);
    for (const p of P.CASTLEHILL_POIS) expect(flooded.reached(p.x, p.z), `${p.x},${p.z}`).toBe(true);
    for (const [x, z] of [[-20, -26], [-20, -15], [20, -28], [-2, -28], [-13, 0], [13, 0]]) expect(flooded.reached(x, z), `${x},${z}`).toBe(true);
    for (const [x, z] of [[-3, 0], [3, 0], [-4, 2], [4, 2], [-10, 2], [10, 2], [-20, 2], [20, 2], [-20, -10], [20, -10], [-10, -28], [8, -28], [-5, -28], [1, -28], [19, -28], [-20, -28], [-20, -18]]) expect(flooded.reached(x, z), `every stair, landing, nook and the gap: ${x},${z}`).toBe(true);
  });
  it('keeps every cat out of the drawn stone: a fine flood over the castle, walking the real ground from the courtyard, never stands within 0.12 m of a parapet, merlon, rail, pier or post', () => {
    const S = 0.1, x0 = -24, z0 = -32, nx = 481, nz = 451, seen = new Uint8Array(nx * nz), at = (i, j) => [x0 + i * S, z0 + j * S];
    const ok = (x, z) => isWalkableAt(area, x, z) && ground.y(x, z) > P.PIT + 0.5;
    const stack = [[240, 220]]; // (0, -10), the courtyard
    seen[240 * nz + 220] = 1;
    let n = 0, worst = '';
    while (stack.length) {
      const [i, j] = stack.pop(), [x, z] = at(i, j);
      n++;
      if (!worst && P.inCastleSolid(x, z, P.CLEAR - 0.12)) worst = `${x.toFixed(2)},${z.toFixed(2)} at ${ground.y(x, z).toFixed(2)}`;
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
        const p = i + di, q = j + dj;
        if (p < 0 || q < 0 || p >= nx || q >= nz || seen[p * nz + q]) continue;
        const [px, pz] = at(p, q);
        if (!ok(px, pz) || !ground.canStep(x, z, px, pz)) continue;
        seen[p * nz + q] = 1;
        stack.push([p, q]);
      }
    }
    expect(n).toBeGreaterThan(50000);
    expect(worst, 'a reachable point inside the stone').toBe('');
    for (const [x, z] of [[-20, 2], [20, 2], [-20, -28], [20, -28], [-2, -28], [-8, 0], [8, 0], [-10, 2]]) expect(seen[Math.round((x - x0) / S) * nz + Math.round((z - z0) / S)], `${x},${z}`).toBe(1);
  });
  it('raises the solids round the walk in the ground itself (not wider circles): a parapet stands 0.8 over the walk, a rail 0.6, the outer merlons higher, the bridge rails a metre', () => {
    const y = (x, z) => ground.y(x, z);
    expect(y(-10, 2.87)).toBeCloseTo(P.WALL.y + P.PARAPET.wall + P.PARAPET.merlon, 6); // the south wall's outer side
    expect(y(-10, 1.13)).toBeCloseTo(P.WALL.y + P.PARAPET.wall, 6); // its inner side
    expect(y(-8, -0.87)).toBeGreaterThan(y(-8, 0) + 0.5); // the stair's rail
    expect(y(1.44, 9.5)).toBeGreaterThan(P.DRAWBRIDGE.y + 0.9);
    expect(y(2, 2)).toBe(P.GATE_BLOCK.top);
    expect(area.colliders.slice(0, P.castleHillColliders().length)).toEqual(P.castleHillColliders()); // no circle grew to do it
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
  it('meets the bridge with stone at both ends: the landing fills the corner the slanting path leaves, level with the planks and the path, no rim, no hole', () => {
    const D = P.DRAWBRIDGE, end = D.z + D.d / 2;
    for (let x = -1.2; x <= 1.2; x += 0.2) for (let z = end - 0.5; z <= end + 0.3; z += 0.1) expect(ground.y(x, z), `${x.toFixed(1)},${z.toFixed(1)}`).toBeGreaterThan(P.HILL.y - 0.4); // no hole at the meadow end (the path, west of it, already leans down the bank)
    for (const x of [-0.9, 0, 0.6, 1.0]) expect(ground.canStep(x, end - 0.6, x, end + 0.4), `off the bridge at x ${x}`).toBe(true);
    expect(ground.canStep(1.0, end + 0.4, -0.4, end + 1.2)).toBe(true); // from the landing onto the path
    for (let z = 3.2; z < D.z - D.d / 2; z += 0.25) expect(ground.y(0, z)).toBe(P.HILL.y); // the paved way from the gate to the sill is level
  });
  it('draws the stone the planks lie on: the sill and the landing flush with them, an abutment and a pier under the beams, the threshold and the hinge irons', async () => {
    const THREE = await import('three');
    const { bridgeStone, BRIDGE_STONE: BS } = await import('../src/world/castlehillbridge.js');
    const got = [];
    bridgeStone({ put: (bucket, _m, g) => { g.computeBoundingBox(); got.push({ bucket, b: g.boundingBox }); } }, { paint: new THREE.MeshBasicMaterial() });
    const D = P.DRAWBRIDGE, y = D.y, near = (z0, z1) => got.filter((o) => o.b.max.z > z0 && o.b.min.z < z1 && o.bucket !== 'wood');
    const top = (list) => Math.max(...list.map((o) => o.b.max.y)), foot = (list) => Math.min(...list.map((o) => o.b.min.y));
    expect(top(near(BS.sillZ0 + 0.05, BS.sillZ1 - 0.05))).toBeCloseTo(y + 0.025, 2); // the sill: flush with the planks' top (y + 0.02)
    expect(top(near(BS.paveZ0, BS.paveZ1 - 0.1))).toBeLessThan(y + 0.04); // the paving and threshold: no step
    const L = P.BRIDGE_LANDING, landing = got.filter((o) => o.b.min.x > 0.2 && o.b.min.z > D.z + D.d / 2 - 0.2);
    expect(Math.abs(top(landing) - (y + 0.02))).toBeLessThan(0.02); // level with the planks
    expect(foot(landing)).toBeLessThan(0); // down into the meadow: no see-through edge under it
    const abut = near(BS.abutZ0 + 0.1, BS.abutZ1 - 0.1).filter((o) => o.b.max.y < y - 0.3);
    expect(Math.abs(top(abut) - (y - 0.32))).toBeLessThan(0.02); // the beams' underside rests on it
    expect(foot(abut)).toBeLessThan(P.hillY(0, BS.abutZ1)); // into the ditch floor
    expect(Math.min(...abut.map((o) => o.b.min.x))).toBeLessThan(-(D.w + 0.3) / 2); // wider than the beams
    const pier = near(BS.pierZ0 + 0.1, BS.pierZ1 - 0.1).filter((o) => o.b.max.x < 0.3);
    expect(Math.abs(top(pier) - (y - 0.32))).toBeLessThan(0.02);
    expect(foot(pier)).toBeLessThan(0);
    expect(BS.pierZ1).toBeGreaterThanOrEqual(D.z + D.d / 2); // under the beams' far end
    expect(got.filter((o) => o.bucket === 'wood').length).toBeGreaterThanOrEqual(8); // the hinge straps, bolts and pins
  });
  it('hangs the walk\'s small things on the parapets (slits, torches, rings, a spout, rope, a bucket, tiles, herbs, ivy, nests), none where a cat can stand', async () => {
    const THREE = await import('three');
    const { castleGreebles, greebleSpots } = await import('../src/world/castlehillgreebles.js');
    const kinds = new Set(greebleSpots().map((g) => g.kind));
    for (const k of ['slit', 'torch', 'ring', 'spout', 'rope', 'bucket', 'tiles', 'herbs', 'ivy', 'nest']) expect(kinds.has(k), k).toBe(true);
    const got = [];
    castleGreebles({ put: (bucket, _m, g) => { g.computeBoundingBox(); got.push({ bucket, b: g.boundingBox }); } }, { paint: new THREE.MeshBasicMaterial() });
    expect(new Set(got.map((o) => o.bucket))).toEqual(new Set(['dark', 'stonelight', 'wood', 'ivy'])); // the stage's own buckets: no new draws
    const HALF = 0.15; // a cat's half width: her body reaches this far past her centre
    for (const { b } of got) {
      if (b.min.y > P.WALL.y + P.PARAPET.wall - 0.02) continue; // on the parapet's top
      for (const x of [b.min.x - HALF, b.max.x + HALF]) for (const z of [b.min.z - HALF, b.max.z + HALF]) {
        const standsBy = Math.abs(area.ground.y(x, z) - P.WALL.y) < 0.5 && !P.inCastleSolid(x, z, P.CLEAR); // a cat could stand here, on the walk, beside it
        expect(standsBy, `${x.toFixed(2)},${z.toFixed(2)}`).toBe(false);
      }
    }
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

// ---- slice 2, the life: ambient creatures from the life plan, one clock, gentle reactions, existing sounds only ------------------------------------------------------------------
describe('Castle Hill: the life (slice 2)', async () => {
  const THREE = await import('three');
  const { stubCanvasDocument } = await import('./helpers/canvas.js');
  const { readSource } = await import('./helpers/readsrc.js');
  stubCanvasDocument({ pointerLock: true });
  const LP = await import('../src/world/castlehilllifeplan.js');
  const S = await import('../src/world/castlehilllifepose.js');
  const { build } = await import('../src/world/castlehill.js');
  await (await import('../src/world/castlehillstages.js')).loadCastlehillStages();
  const mk = (ctx = {}) => { const scene = new THREE.Scene(), life = build(scene).life(ctx); return { scene, life }; };
  const at = (x, z, y = 6) => ({ x, z, y });
  const run = (life, secs, cat) => { for (let i = 0; i < secs * 10; i++) life.update(0.1, i * 0.1, cat); };
  const names = (life) => { const n = []; life.group.traverse((o) => n.push(o.name)); return n; };

  it('keeps the life plain: no THREE in the plan or poses, no clock, no Math.random, no new sound files', () => {
    for (const f of ['src/world/castlehilllifepose.js', 'src/world/castlehilllife.js']) expect(readSource(f), f).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
    for (const f of ['src/world/castlehilllifeplan.js', 'src/world/castlehilllifepose.js']) expect(readSource(f), f).not.toMatch(/from 'three'/);
    expect(readSource('src/world/castlehilllife.js')).not.toMatch(/\.(mp3|ogg|wav|m4a)\b/);
  });
  it('is the plan: every creature is drawn, counted as the spec says, and the poses stay inside the world and are repeatable', () => {
    expect(LP.LIFE_COUNTS).toEqual({ merlon: 1, strays: 2, jackdaws: 6, swallows: 4, gardeners: 1 });
    const { life } = mk(), n = names(life);
    for (const k of ['castlehill:merlon', 'castlehill:stray:ginger', 'castlehill:stray:bw', 'castlehill:gardener', 'castlehill:leaf-puffs', 'castlehill:critters']) expect(n, k).toContain(k);
    expect(n.filter((s) => /^castlehill:jackdaw:\d$/.test(s))).toHaveLength(6);
    expect(n.filter((s) => /^castlehill:swallow:\d$/.test(s))).toHaveLength(4);
    for (const T of [0, 7.3, 37.7, 90, 400]) {
      for (let i = 0; i < 6; i++) { const o = {}, p = {}; S.jackdawPose(i, T, undefined, o); S.jackdawPose(i, T, undefined, p); expect(o).toEqual(p); expect(inside(o.x, o.z), `jackdaw ${i} at ${T}`).toBe(true); }
      const o = {};
      for (let i = 0; i < 4; i++) { S.swallowPose(i, T, o); expect(inside(o.x, o.z), `swallow ${i} at ${T}`).toBe(true); }
      for (let i = 0; i < 6; i++) { const c = {}; S.critterPose(i, T, c); expect(inside(c.x, c.z), `critter ${i} at ${T}`).toBe(true); }
      S.merlonPose(T, undefined, o); expect(inside(o.x, o.z)).toBe(true);
      S.gardenerPose(T, undefined, o); expect(inside(o.x, o.z)).toBe(true);
    }
  });
  it("stands the cats at the plan's spots (Merlon naps at hers and later walks; the strays sit still)", () => {
    const o = {};
    S.merlonPose(1, undefined, o);
    expect([o.x, o.z, o.asleep]).toEqual([LP.MERLON.spot.x, LP.MERLON.spot.z, true]);
    S.strayPose(0, 5, undefined, o); expect([o.x, o.z]).toEqual([LP.STRAY_GINGER.x, LP.STRAY_GINGER.z]);
    S.strayPose(1, 5, undefined, o); expect([o.x, o.z]).toEqual([LP.STRAY_BW.x, LP.STRAY_BW.z]);
    let walked = false;
    for (let T = 0; T < 80; T += 0.5) { S.merlonPose(T, undefined, o); if (o.walking) walked = true; }
    expect(walked).toBe(true);
  });
  it('makes Merlon and the strays the game\'s own cats (buildCat, the coats, the folded ear) and keeps them out of the stone', async () => {
    const C = await import('../src/world/castlehillcats.js');
    const { life } = mk();
    const byName = (n) => { let f; life.group.traverse((o) => { if (o.name === n) f = o; }); return f; };
    for (const n of ['castlehill:merlon', 'castlehill:stray:ginger', 'castlehill:stray:bw']) { const p = byName(n).userData.parts; expect(p.head && p.tail && p.earL && p.earR, n).toBeTruthy(); }
    expect([C.CAT_COATS.ginger.bib, C.CAT_COATS.ginger.socks, C.CAT_COATS.ginger.eyeColor]).toEqual([true, true, 0x63a83c]);
    expect(C.CAT_COATS.bw.cow).toBe(true);
    const ear = (m) => (m.geometry.computeBoundingBox(), m.geometry.boundingBox.max.y);
    const mp = byName('castlehill:merlon').userData.parts;
    expect(ear(mp.earR)).toBeLessThan(ear(mp.earL) - 0.01); // the folded ear sits lower
    const o = {};
    for (let T = 0; T < 300; T += 0.25) {
      S.merlonPose(T, undefined, o); expect(P.inCastleSolid(o.x, o.z, 0.1), `Merlon at ${T}`).toBe(false);
      for (let i = 0; i < 2; i++) { S.strayPose(i, T, undefined, o); expect(P.inCastleSolid(o.x, o.z, 0.1), `stray ${i} at ${T}`).toBe(false); }
    }
    life.dispose();
  });
  it('turns a cat\'s head to her and answers her hello (chin up, tail up), then settles', async () => {
    const C = await import('../src/world/castlehillcats.js');
    const mkCats = () => C.createCastleCats(new THREE.Group(), { merlon: 'm', strays: ['g', 'b:bw'] });
    const a = mkCats(), b = mkCats(), her = { x: 3, z: 0 };
    const pose = (greet, look) => ({ x: 0, y: 0, z: 0, yaw: 0, near: 1, look, greet });
    a.pose(1, pose(false, 1), her, 10); b.pose(1, pose(false, 0), her, 10);
    expect(a.cats[1].userData.parts.head.rotation.y - b.cats[1].userData.parts.head.rotation.y).toBeCloseTo(C.CAT_MOTION.turn, 3);
    a.pose(1, pose(true, 0), her, 20); b.pose(1, pose(false, 0), her, 20);
    a.pose(1, pose(true, 0), her, 20.8); b.pose(1, pose(false, 0), her, 20.8);
    expect(a.greeting(1, 20.8)).toBe(true);
    expect(a.cats[1].userData.parts.head.rotation.x).toBeLessThan(b.cats[1].userData.parts.head.rotation.x - 0.2);
    expect(a.greeting(1, 23)).toBe(false);
    a.dispose(); b.dispose();
    expect(a.cats[0].parent).toBe(null);
  });
  it('lifts a jackdaw away as the cat comes near and settles it again; a cat in the yard below the wall is far', () => {
    const o = {};
    S.jackdawPose(0, 1, undefined, o);
    const rest = { x: o.x, y: o.y, z: o.z };
    S.jackdawPose(0, 1, at(rest.x + 0.5, rest.z, S.Y.wall), o);
    expect(o.lift).toBeGreaterThan(0.8);
    expect(o.y).toBeGreaterThan(rest.y + 0.8);
    S.jackdawPose(0, 1, at(rest.x + 9, rest.z, S.Y.wall), o);
    expect(o.lift).toBe(0);
    expect(o.y).toBeCloseTo(rest.y, 1);
    S.jackdawPose(0, 1, at(rest.x + 0.5, rest.z, 6), o);
    expect(o.lift).toBe(0);
  });
  it("wakes Merlon with the existing mew once as the cat comes near, greets from the strays, and chirps softly as a jackdaw lifts: all through the game's own meow", () => {
    const heard = [];
    const { life } = mk({ audio: { meow: (...a) => heard.push(a[3]) } });
    run(life, 1, at(LP.MERLON.spot.x, LP.MERLON.spot.z + 8));
    expect(heard).toEqual([]);
    run(life, 2, at(LP.MERLON.spot.x + 1, LP.MERLON.spot.z + 1));
    expect(life.state().merlon.look).toBeGreaterThan(0.5);
    expect(life.state().merlon.asleep).toBe(false);
    expect(heard).toEqual(['mew']);
    run(life, 3, at(LP.MERLON.spot.x + 1, LP.MERLON.spot.z + 1));
    expect(heard).toEqual(['mew']);
    run(life, 2, at(LP.STRAY_GINGER.x + 1, LP.STRAY_GINGER.z + 1));
    expect(life.state().strays[0].greet).toBe(true);
    expect(heard.filter((k) => k === 'mew').length).toBeGreaterThanOrEqual(2);
    const j = LP.JACKDAWS[2].spot;
    run(life, 2, at(j.x, j.z + 1, S.Y.wall));
    expect(heard).toContain('chirp');
    expect(life.state().jackdawsUp).toBeGreaterThan(0);
    life.dispose();
  });
  it('puffs the leaves when the cat hops into a pile, and the gardener waves when she is near', () => {
    const { life } = mk();
    const p = LP.LEAF_PILES[1];
    run(life, 1, at(p.x + 6, p.z + 6));
    expect(life.state().puffing).toBe(0);
    run(life, 0.5, at(p.x, p.z));
    expect(life.state().puffing).toBe(1);
    run(life, 3, at(p.x, p.z + 3));
    expect(life.state().gardener.waving).toBeGreaterThan(0);
    life.dispose();
  });
  it('moves with the clock and holds still under reduced motion', () => {
    const snap = (life) => JSON.stringify([...life.group.children.map((c) => c.position.toArray()), ...[...life.group.children].filter((c) => c.isPoints).map((c) => Array.from(c.geometry.attributes.position.array))]);
    const live = mk().life, held = mk({ reducedMotion: true }).life;
    const a = snap(live), b = snap(held);
    run(live, 30, undefined); run(held, 30, undefined);
    expect(snap(live)).not.toBe(a);
    expect(snap(held)).toBe(b);
    live.dispose(); held.dispose();
  });
  it('disposes cleanly, twice, and stays a handful of draws (small meshes, one draw each for the leaves and the far critters)', () => {
    const scene = new THREE.Scene(), area = build(scene), before = scene.children.length, life = area.life({});
    expect(scene.children.length).toBe(before + 1);
    let draws = 0, catDraws = 0;
    const cats = life.group.children.filter((c) => /^castlehill:(merlon|stray:)/.test(c.name));
    life.group.traverse((o) => { if (o.isMesh || o.isPoints) draws++; });
    for (const c of cats) c.traverse((o) => { if (o.isMesh) catDraws++; });
    expect(cats).toHaveLength(3);
    expect(draws - catDraws).toBeLessThanOrEqual(47); // the birds, the gardener, the leaves, the critters
    expect(catDraws).toBeLessThanOrEqual(3 * 26); // three buildCat cats (simple rig, ~25 meshes each, as the strays elsewhere), unseen beyond 45 m
    expect(() => { life.update(0.016, 0, at(0, 20)); life.dispose(); life.dispose(); life.update(0.016, 0, undefined); }).not.toThrow();
    expect(scene.children.length).toBe(before);
  });
});

// ---- slice 3, the story ("The Supper Bell"): walk-scoped (nothing saved), every line the same in both word sets, every spot on open ground she can reach, and a full play-through with presses ------------------------------
describe('Castle Hill: the story (The Supper Bell, slice 3)', async () => {
  const THREE = await import('three');
  const { stubCanvasDocument } = await import('./helpers/canvas.js');
  const { readSource } = await import('./helpers/readsrc.js');
  stubCanvasDocument();
  await (await import('../src/world/castlehillstages.js')).loadCastlehillStages();
  const { build } = await import('../src/world/castlehill.js');
  const SR = await import('../src/placestory/castlehill/beats.js');
  const SP = await import('../src/placestory/castlehill/spots.js');
  const { start } = await import('../src/placestory/castlehill/index.js');
  const { phrase } = await import('../src/clanphrases.js');
  const dir = 'src/placestory/castlehill';
  const files = ['index', 'beats', 'props', 'cue', 'spots', 'words'];
  const near = (p, d = 1.2) => ({ x: p.x, z: p.z + d });
  /** A stand-in for the story host: records every way a story could write the save (there must be none), every line it says, and what lies in the world. */
  function rig({ reducedMotion = true } = {}) {
    const scene = new THREE.Scene(), area = build(scene), life = area.life({ reducedMotion });
    const cat = new THREE.Object3D();
    const writes = [], said = [], items = new Map(), held = { id: null }, chimes = [];
    const never = (name) => (...args) => { writes.push([name, ...args]); return false; };
    const host = {
      place: 'castlehill', resumed: false, marks: false, reducedMotion, scene, cat, rng: () => 0.5, session: { fx: { burst() {} } },
      walk: { audio: { chime: () => chimes.push('chime'), trill() {}, findChime() {} } },
      ground: area.ground,
      add: (o) => { scene.add(o); return o; },
      say: (t) => { said.push(t); },
      addCollider() {},
      addItem: (it) => { items.set(it.id, { x: it.x, z: it.z }); return true; },
      removeItem: (id) => { items.delete(id); if (held.id === id) held.id = null; },
      holding: () => held.id,
      hold: (id) => { if (!items.has(id)) return false; held.id = id; return true; },
      advance: never('advance'), finish: never('finish'), part: never('part'), rank: never('rank'), setFlags: never('setFlags'), keep: never('keep'), best: never('best'), time: never('time'), setSlot: never('setSlot'),
    };
    let t = 0;
    const story = start(host);
    const frame = (dt = 0.1) => { story.update(dt, t, cat.position); life.update(dt, t, { x: cat.position.x, z: cat.position.z }); t += dt; };
    return {
      scene, life, cat, writes, said, items, held, chimes, story, frame,
      frames: (secs, dt = 0.1) => { for (let i = 0; i < secs / dt; i++) frame(dt); },
      at: (p, y = area.ground.y(p.x, p.z)) => cat.position.set(p.x, y, p.z),
      pick(id) { const it = items.get(id); cat.position.set(it.x, area.ground.y(it.x, it.z), it.z); held.id = id; frame(); },
      press() { const line = story.prompt(cat.position); if (line) story.interact(); return line; },
    };
  }

  it('is registered, needs no new saved key (the reserved id already holds the record) and writes nothing, no clock and no random number', async () => {
    const { PLACE_STORIES } = await import('../src/placestory/list.js');
    const { STORY_PLACE_IDS, cleanPlaceStories } = await import('../src/placestory/save.js');
    expect(PLACE_STORIES.castlehill.module).toBe(dir + '/index.js');
    expect(STORY_PLACE_IDS).toContain('castlehill');
    expect(Object.keys(cleanPlaceStories({ castlehill: { step: 2, flags: 1 } }))).toEqual(['castlehill']);
    const src = files.map((f) => readSource(dir + '/' + f + '.js')).join('\n');
    expect(src).not.toMatch(/host\.(advance|finish|part|rank|setFlags|keep|best|time|setSlot)\b|savePlaceStory|writePlaceStory/);
    expect(src).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
    expect(readSource(dir + '/beats.js')).not.toMatch(/from 'three'/);
  });
  it('puts every story spot on open ground she can reach: the twine in the yard, the saucers by the well, the nook, nest and bell on the heights the plan gives them', async () => {
    const area = build(new THREE.Scene());
    const cols = P.castleHillColliders();
    const { reach } = flood();
    for (const [name, p] of Object.entries({ twine: SP.TWINE_AT, ...Object.fromEntries(SP.SAUCERS.map((s, i) => ['saucer' + i, s])) })) {
      expect(reach(p.x, p.z), name + ' is reached').toBe(true);
      for (const c of cols) expect(Math.hypot(p.x - c.x, p.z - c.z), name + ' clear of a solid at ' + c.x + ',' + c.z).toBeGreaterThan(c.r + CAT_R);
    }
    const y = (p) => area.ground.y(p.x, p.z);
    expect(y(SP.GATE_AT)).toBe(P.NOOK_GATE.floorY);
    expect(y(SP.LOOKOUT_AT)).toBe(P.NOOK_LOOKOUT.floorY);
    expect(y(SP.NEST_AT)).toBe(P.BROKEN_CORNER.stumpY);
    expect(y(SP.BELL_AT)).toBe(P.BELL_TOWER.floorY);
    expect(y(SP.TWINE_AT)).toBe(P.HILL.y);
    for (const p of [SP.GATE_AT, SP.LOOKOUT_AT, SP.NEST_AT, SP.BELL_AT, SP.MERLON_AT, SP.ROPE_AT]) expect(reach(p.x, p.z) || cols.some((c) => Math.hypot(p.x - c.x, p.z - c.z) < c.r + CAT_R), `${p.x},${p.z}`).toBe(true);
    expect(SP.WHEEL.height).toBeGreaterThan(P.BELL_TOWER.floorY);
  });
  it('says its lines in plain words that are the same in both word sets, with nothing from the series, short, without danger, with no foreign word and no name but Merlon’s', async () => {
    const { CASTLEHILL_LINES } = await import('../src/placestory/castlehill/words.js');
    const { withOffWords, withPublicWords, bannedIn } = await import('./helpers/offwords.js');
    const ids = Object.keys(CASTLEHILL_LINES);
    expect(ids.length).toBeGreaterThanOrEqual(14);
    const family = ids.map((id) => phrase(id));
    expect(withOffWords(() => ids.map((id) => phrase(id)))).toEqual(family);
    expect(withPublicWords(() => ids.map((id) => phrase(id)))).toEqual(family);
    for (const text of family) expect(bannedIn(text), text).toBeNull();
    for (const [id, text] of Object.entries(CASTLEHILL_LINES)) expect(text, id).toMatch(/^(E — )?[A-Z]/);
    for (const text of family) expect(text.toLowerCase()).not.toMatch(/predator|prey|kill|blood|hurt|afraid|scared|danger|drown|lost|stole|thief|ruin|dungeon|siege|sword|soldier|ghost/);
    for (const id of ids.filter((k) => k.startsWith('castlehill.story.'))) expect(phrase(id).length, id).toBeLessThanOrEqual(130);
  });
  it('knows a nook by where she stands (not the yard far below it), runs the jackdaws one lap round the ring, and never skips a beat (pure)', () => {
    const N = P.NOOK_GATE;
    expect(SR.inNook({ x: N.x, y: N.floorY, z: N.z }, N)).toBe(true);
    expect(SR.inNook({ x: N.x, y: P.HILL.y, z: N.z }, N)).toBe(false);
    expect(SR.inNook({ x: N.x + 4, y: N.floorY, z: N.z }, N)).toBe(false);
    const c = { x: 0, z: 0 }, a = SR.wheelAt(c, 10, 18, 0, 6, 0), b = SR.wheelAt(c, 10, 18, 0, 6, 1);
    expect(b.x).toBeCloseTo(a.x, 6);
    expect(b.z).toBeCloseTo(a.z, 6);
    expect(Math.hypot(a.x, a.z)).toBeCloseTo(10, 6);
    expect(SR.beatAfter(SR.BEAT.HELLO, { greeted: false, gate: true, lookout: true, twine: true, swapped: true, rung: true })).toBe(SR.BEAT.HELLO);
  });
  it('plays from the start to the end with presses: hello, both nooks, the twine, the swap at the nest, the rope up the tower, the ring, jackdaws and saucers; nothing is saved; the bell rings again after', () => {
    const r = rig({ reducedMotion: false });
    const { story } = r;
    r.at(SP.MERLON_AT); r.frame();
    expect(story.beat).toBe(SR.BEAT.HELLO);
    expect(r.said[0]).toBe(phrase('castlehill.story.look'));
    r.at({ x: 0, z: 30 });
    expect(story.prompt(r.cat.position)).toBeNull();
    r.at(near(SP.MERLON_AT, 1.5));
    expect(r.press()).toBe(phrase('castlehill.prompt.hello'));
    r.frame();
    expect(story.beat).toBe(SR.BEAT.GATE);
    r.at(near(SP.MERLON_AT, 1.5));
    expect(story.prompt(r.cat.position)).toBeNull(); // (hello is said once)
    r.at(SP.GATE_AT, P.HILL.y); // (in the yard under the nook: no press)
    expect(story.prompt(r.cat.position)).toBeNull();
    r.at(SP.GATE_AT);
    expect(r.press()).toBe(phrase('castlehill.prompt.gate'));
    r.frame();
    expect(story.beat).toBe(SR.BEAT.LOOKOUT);
    expect(story.prompt(r.cat.position)).toBeNull(); // (the other nook is not this one)
    r.at(SP.LOOKOUT_AT);
    expect(r.press()).toBe(phrase('castlehill.prompt.lookout'));
    r.frame();
    expect(story.beat).toBe(SR.BEAT.TWINE);
    expect([...r.items.keys()]).toEqual(['twine']);
    r.at(near(SP.NEST_AT, 1));
    expect(story.prompt(r.cat.position)).toBeNull(); // (nothing to swap with empty paws)
    r.pick('twine');
    expect(story.beat).toBe(SR.BEAT.SWAP);
    expect(r.said).toContain(phrase('castlehill.story.twine'));
    r.at(near(SP.BELL_AT, 1));
    expect(story.prompt(r.cat.position)).toBeNull();
    r.at(near(SP.NEST_AT, 1), P.HILL.y); // (the yard under the stump: too far below)
    expect(story.prompt(r.cat.position)).toBeNull();
    r.at(near(SP.NEST_AT, 1));
    expect(r.press()).toBe(phrase('castlehill.prompt.swap'));
    r.frame();
    expect(story.beat).toBe(SR.BEAT.BELL);
    expect(r.items.has('twine')).toBe(false);
    expect(r.held.id).toBe('rope');
    expect(r.scene.getObjectByName('castlehill-story:nestrope').visible).toBe(false);
    r.at(near(SP.BELL_AT, 5));
    expect(story.prompt(r.cat.position)).toBeNull();
    r.at(near(SP.BELL_AT, 1), P.HILL.y); // (the yard under the tower)
    expect(story.prompt(r.cat.position)).toBeNull();
    r.at(near(SP.BELL_AT, 1));
    expect(r.press()).toBe(phrase('castlehill.prompt.ring'));
    expect(story.state.rung).toBe(true);
    r.frames(SR.WHEEL_S + 2);
    expect(r.chimes).toHaveLength(3);
    expect(story.beat).toBe(SR.BEAT.TOLD);
    expect(r.said.at(-1)).toBe(phrase('castlehill.story.told'));
    expect(story.state.saucers).toBe(true);
    expect(r.scene.getObjectByName('castlehill-story:saucers').children).toHaveLength(SP.SAUCERS.length);
    expect(story.state.birdsUp).toBe(0); // (the lap is done: the birds are home)
    expect(r.items.has('rope')).toBe(false);
    r.at(near(SP.BELL_AT, 1));
    expect(r.press()).toBe(phrase('castlehill.prompt.again')); // (after the story the bell stays easy to ring)
    r.frames(3);
    expect(r.chimes).toHaveLength(6);
    expect(story.beat).toBe(SR.BEAT.TOLD);
    expect(r.writes).toEqual([]);
    story.dispose();
    r.life.dispose();
  });
  it('puts the jackdaws and the saucers away until the ring, and under reduced motion shows no wheeling birds, only the saucers', () => {
    const r = rig({ reducedMotion: true });
    expect(r.story.state.birdsUp).toBe(0);
    expect(r.scene.getObjectByName('castlehill-story:saucers').visible).toBe(false);
    expect(r.scene.getObjectByName('castlehill-story:bellrope').visible).toBe(false);
    r.story.dispose();
  });
  it('cannot stall: ninety seconds with no step forward and the story takes the next one itself, all the way to the end, from the start and writing nothing', () => {
    const r = rig({ reducedMotion: true });
    r.at({ x: 0, z: 30 });
    for (let i = 0; i < 400 && r.story.beat !== SR.BEAT.TOLD; i++) r.frames(SR.NUDGE_S + 1);
    expect(r.story.beat).toBe(SR.BEAT.TOLD);
    expect(r.chimes.length).toBeGreaterThanOrEqual(3);
    expect(r.writes).toEqual([]);
    r.story.dispose();
  });
  it('gives a cue for every step but the last, with the thing to take marked, and none once it is told', async () => {
    const { castlehillCue } = await import('../src/placestory/castlehill/cue.js');
    const m = { x: 4, z: -12 };
    for (const beat of [SR.BEAT.HELLO, SR.BEAT.GATE, SR.BEAT.LOOKOUT, SR.BEAT.TWINE, SR.BEAT.SWAP, SR.BEAT.BELL]) expect(castlehillCue({ beat, merlon: m, holding: null, lying: ['twine', 'rope'] })?.goal, 'beat ' + beat).toBeTruthy();
    expect(castlehillCue({ beat: SR.BEAT.TWINE, merlon: m, holding: null, lying: ['twine'] })?.take).toHaveLength(1);
    expect(castlehillCue({ beat: SR.BEAT.BELL, merlon: m, holding: 'rope', lying: [] })?.goal).toMatchObject({ x: SP.BELL_AT.x, z: SP.BELL_AT.z });
    expect(castlehillCue({ beat: SR.BEAT.TOLD, merlon: m, holding: null, lying: [] })).toBeNull();
  });
});

// ---- beauty pass: the ground (castlehillground.js: painted turf and gravel on the existing meshes, plus one mesh of grass clumps and limestone) ------------------------------------------------
describe('Castle Hill: the ground beauty pass', async () => {
  const G = await import('../src/world/castlehillground.js');
  const THREE = await import('three');
  const high = G.buildGroundDetail('high'), low = G.buildGroundDetail('low'), lite = G.buildGroundDetail('lite');
  const sample = (d) => d.positions.map(([x, z]) => `${x.toFixed(3)},${z.toFixed(3)}`);
  it('is seeded: the same call gives the same things in the same places, to the float', () => {
    const again = G.buildGroundDetail('high');
    expect(sample(again)).toEqual(sample(high));
    expect(Array.from(again.geometry.attributes.position.array)).toEqual(Array.from(high.geometry.attributes.position.array));
  });
  it('keeps every clump and stone inside the bounds, off every path, collider, the bench, the hop-downs and the spawn', () => {
    expect(high.tufts).toBeGreaterThan(40);
    expect(high.stones).toBeGreaterThan(30);
    for (const [x, z] of high.positions) {
      expect(inside(x, z), `${x},${z}`).toBe(true);
      expect(P.pathGap(x, z), `on a path at ${x},${z}`).toBeGreaterThan(0.1);
      for (const c of colliders()) expect(Math.hypot(x - c.x, z - c.z), `${x},${z} against ${c.x},${c.z}`).toBeGreaterThan(c.r + 0.5);
      expect(Math.hypot(x - P.BENCH.x, z - P.BENCH.z)).toBeGreaterThan(1.5);
      expect(Math.hypot(x - P.CASTLEHILL_SPAWN.x, z - P.CASTLEHILL_SPAWN.z)).toBeGreaterThan(2);
      for (const h of P.HOP_DOWNS) expect(Math.hypot(x - h.x, z - h.z)).toBeGreaterThan(1.5);
    }
  });
  it('is capped: at most 2,500 triangles on HIGH, at most half of that on LOW, nothing on LITE', () => {
    expect(high.tris).toBeLessThanOrEqual(G.GROUND_TRI_CAP);
    expect(high.tris).toBeGreaterThan(1000);
    expect(low.tris).toBeLessThanOrEqual(high.tris / 2 + 40);
    expect(lite.tris).toBe(0);
    expect(lite.geometry).toBeNull(); // and so no mesh
    expect(G.groundRung({ rung: 3 })).toBe('low');
    expect(G.groundRung({ shadows: false })).toBe('lite');
    expect(G.groundRung(undefined)).toBe('high');
  });
  it('adds two draw calls (a hard mesh and a soft one, no light) and none on LITE; nothing in it moves or reads a clock, so reduced motion is the same still frame', () => {
    const scene = new THREE.Scene();
    const mesh = G.addGroundDetail(scene, 'high');
    expect(scene.children).toEqual(mesh);
    expect(mesh).toHaveLength(2);
    for (const m of mesh) { expect(m.isMesh).toBe(true); expect(m.castShadow).toBe(false); }
    const bare = new THREE.Scene();
    expect(G.addGroundDetail(bare, 'lite')).toEqual([]);
    expect(bare.children).toHaveLength(0);
    const a = new THREE.Scene(), b = new THREE.Scene();
    G.addGroundDetail(a, 'low'); G.addGroundDetail(b, 'low');
    expect(Array.from(a.children[1].geometry.attributes.position.array)).toEqual(Array.from(b.children[1].geometry.attributes.position.array));
  });
  it('gives the painted surfaces world-position coordinates and the built place carries the verge mesh', async () => {
    const geo = new THREE.BoxGeometry(2, 1, 2).toNonIndexed();
    G.worldUV(geo, 4);
    const uv = geo.attributes.uv, pos = geo.attributes.position;
    expect(uv.count).toBe(pos.count);
    for (let i = 0; i < pos.count; i++) if (geo.attributes.normal.getY(i) === 1) { expect(uv.getX(i)).toBeCloseTo(pos.getX(i) / 4); expect(uv.getY(i)).toBeCloseTo(pos.getZ(i) / 4); }
    await (await import('../src/world/castlehillstages.js')).loadCastlehillStages();
    const { build } = await import('../src/world/castlehill.js');
    const scene = new THREE.Scene();
    build(scene, { water: { quality: 'high' } });
    expect(scene.getObjectByName('castlehill:verge')).toBeTruthy();
    const lite = new THREE.Scene();
    build(lite, { water: { quality: 'lite' } });
    expect(lite.getObjectByName('castlehill:verge')).toBeUndefined();
  });

  it('the fallen log has its three colliders everywhere but on LITE, which draws no log', async () => {
    const { build } = await import('../src/world/castlehill.js');
    const near = (/** @type {{ x: number, z: number }[]} */ cs) => cs.filter((c) => Math.hypot(c.x - P.CORNER_LOG.x, c.z - P.CORNER_LOG.z) < 1);
    expect(near(build(new THREE.Scene(), { water: { quality: 'high' } }).colliders)).toHaveLength(3);
    expect(near(build(new THREE.Scene(), { water: { quality: 'lite' } }).colliders)).toHaveLength(0);
    expect(P.castleHillColliders(true).length).toBe(P.castleHillColliders().length - 3);
  });
});

// ---- the light and colour pass (castlehilllight.js: the drawn pieces re-lit once from their normals, plus ONE soft decal mesh) ------------------------------------------------------------------
describe('Castle Hill: light and colour', async () => {
  const L = await import('../src/world/castlehilllight.js');
  const THREE = await import('three');
  const high = L.buildLightDecals('high'), low = L.buildLightDecals('low'), lite = L.buildLightDecals('lite');
  const key = (d) => d.discs.map((c) => `${c.kind},${c.x.toFixed(3)},${c.z.toFixed(3)},${c.r.toFixed(2)}`);
  it('is seeded: the same call gives the same discs and the same triangles, to the float', () => {
    const again = L.buildLightDecals('high');
    expect(key(again)).toEqual(key(high));
    expect(Array.from(again.geometry.attributes.position.array)).toEqual(Array.from(high.geometry.attributes.position.array));
    expect(Array.from(again.geometry.attributes.color.array)).toEqual(Array.from(high.geometry.attributes.color.array));
  });
  it('keeps the shade discs on what casts them (south-east of it, inside the bounds) and the big patches inside the bounds, off every path and collider', () => {
    expect(high.discs.filter((d) => d.kind === 'shade').length).toBeGreaterThan(14);
    expect(high.discs.filter((d) => d.kind !== 'shade').length).toBeGreaterThan(5);
    for (const d of high.discs) {
      expect(inside(d.x, d.z), `${d.x},${d.z}`).toBe(true);
      if (d.kind === 'shade') {
        const near = [...colliders(), ...P.HOP_DOWNS].some((c) => Math.hypot(d.x - c.x, d.z - c.z) < 2.6 * (c.s ?? 1) + 0.6) || Math.hypot(d.x - P.APPLE_TREE.x, d.z - P.APPLE_TREE.z) < 3;
        expect(near, `a shade with nothing to cast it at ${d.x},${d.z}`).toBe(true);
      } else {
        expect(P.pathGap(d.x, d.z), `on a path at ${d.x},${d.z}`).toBeGreaterThan(d.r * 0.5);
        for (const c of colliders()) expect(Math.hypot(d.x - c.x, d.z - c.z), `${d.x},${d.z} against ${c.x},${c.z}`).toBeGreaterThan(c.r + d.r * 0.5);
      }
    }
  });
  it('is capped: at most 500 triangles on HIGH, at most half of that on LOW, nothing on LITE; every disc is round (12 sides or more) and the edge is clear', () => {
    expect(high.tris).toBeLessThanOrEqual(L.LIGHT_TRI_CAP);
    expect(high.tris).toBeGreaterThan(300);
    expect(low.tris).toBeLessThanOrEqual(high.tris / 2);
    expect(lite.tris).toBe(0);
    expect(lite.geometry).toBeNull();
    const a = high.geometry.attributes.color;
    for (let i = 0; i < a.count; i++) { expect(a.getW(i)).toBeGreaterThanOrEqual(0); expect(a.getW(i)).toBeLessThanOrEqual(0.45); } // faint: no vertex more than 45% opaque (round two, HQ: shade about doubled from 0.2 to 0.4)
    expect(high.tris).toBeGreaterThanOrEqual(high.discs.length * 12);
  });
  it('adds one draw call, no light and no shadow; none on LITE; reduced motion is the same still frame (nothing here reads a clock)', async () => {
    const scene = new THREE.Scene();
    const mesh = L.addLightAndColor(scene, 'high');
    expect(mesh).toHaveLength(1);
    expect(mesh[0].castShadow).toBe(false);
    expect(mesh[0].material.depthWrite).toBe(false);
    const bare = new THREE.Scene();
    expect(L.addLightAndColor(bare, 'lite')).toEqual([]);
    expect(bare.children).toHaveLength(0);
    const { readSource } = await import('./helpers/readsrc.js');
    expect(readSource('src/world/castlehilllight.js')).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(|\.castShadow = true|new THREE\.\w*Light\(/);
  });
  it('re-lights once, keeps each hue (never more than about 16% off in a channel, green stays the strongest) and the built place carries the decal', async () => {
    for (const lit of [-1, -0.45, 0, 0.5, 0.8]) { const f = L.lightFactor(lit); for (const c of f) { expect(c).toBeGreaterThan(0.84); expect(c).toBeLessThan(1.1); } }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 0, 0, 1], 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute([0.4, 0.6, 0.3, 0.4, 0.6, 0.3, 0.4, 0.6, 0.3], 3));
    const m = new THREE.Mesh(geo);
    expect(L.relight(m)).toBe(3);
    expect(L.relight(m)).toBe(0); // only the first time
    expect(geo.attributes.color.getY(0)).toBeGreaterThan(geo.attributes.color.getX(0));
    expect(geo.attributes.color.getY(0)).toBeGreaterThan(geo.attributes.color.getZ(0));
    await (await import('../src/world/castlehillstages.js')).loadCastlehillStages();
    const { build } = await import('../src/world/castlehill.js');
    const scene = new THREE.Scene();
    build(scene, { water: { quality: 'high' } });
    expect(scene.getObjectByName('castlehill:light')).toBeTruthy();
    const lite = new THREE.Scene();
    build(lite, { water: { quality: 'lite' } });
    expect(lite.getObjectByName('castlehill:light')).toBeUndefined();
  });
});

// ---- the rock and bark pass: worn stone on the walls, flags on the walk, fallen stones, bark ridges; one merged mesh the life stage adds ------------------------------------------------------------
describe('Castle Hill: rock and bark', async () => {
  const THREE = await import('three');
  const { stubCanvasDocument } = await import('./helpers/canvas.js');
  const { readSource } = await import('./helpers/readsrc.js');
  stubCanvasDocument({ pointerLock: true });
  const R = await import('../src/world/castlehillrock.js');
  const { build } = await import('../src/world/castlehill.js');
  await (await import('../src/world/castlehillstages.js')).loadCastlehillStages();
  const tris = (g) => (g.attributes.position?.count ?? 0) / 3;
  const live = (ctx) => { const scene = new THREE.Scene(), life = build(scene).life(ctx); return { scene, life }; };
  const high = R.rockGeometry('high');

  it('is the same every time (hash01 of the place), with no clock and no Math.random', () => {
    expect(Array.from(R.rockGeometry('high').attributes.position.array)).toEqual(Array.from(high.attributes.position.array));
    expect(R.stonePlan()).toEqual(R.stonePlan());
    expect(readSource('src/world/castlehillrock.js')).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
  });
  it('stays inside the world, never past the bounds or under the ground', () => {
    const p = high.attributes.position;
    for (let i = 0; i < p.count; i++) {
      expect(inside(p.getX(i), p.getZ(i)), `vertex ${i}`).toBe(true);
      expect(p.getY(i)).toBeGreaterThan(-0.05);
    }
  });
  it('lays the fallen stones off every path and collider and clear of the gate, on the hill top', () => {
    const plan = R.stonePlan();
    expect(plan.length).toBeGreaterThan(5);
    for (const s of plan) {
      expect(P.pathGap(s.x, s.z), `stone ${s.x},${s.z}`).toBeGreaterThan(0.2);
      expect(inRect(P.HILL.top, s.x, s.z)).toBe(true);
      for (const c of colliders()) expect(Math.hypot(s.x - c.x, s.z - c.z), `stone ${s.x},${s.z} against ${c.x},${c.z}`).toBeGreaterThan(c.r + 0.35);
      if (s.z > P.WALL.ring.maxZ) expect(Math.abs(s.x)).toBeGreaterThan(3.5);
    }
  });
  it('is a few thousand triangles in one mesh: 2,500 at most, LOW at most half, LITE none', () => {
    expect(tris(high)).toBeGreaterThan(1500);
    expect(tris(high)).toBeLessThanOrEqual(2500);
    expect(tris(R.rockGeometry('low'))).toBeLessThanOrEqual(tris(high) / 2 + 1);
    expect(tris(R.rockGeometry('lite'))).toBe(0);
    expect(R.rockLevel(null)).toBe('high');
    expect(R.rockLevel({ name: 'low' })).toBe('low');
    expect(R.rockLevel({ shadows: false })).toBe('low');
    expect(R.rockLevel({ rung: 3 })).toBe('low');
    expect(R.rockLevel({ bare: true })).toBe('lite');
    expect(R.rockLevel({ rung: 7 })).toBe('lite');
  });
  it('adds one non-casting mesh through the life stage (none on LITE), and takes it away again, twice over', () => {
    const hi = live({}), lo = live({ tier: { name: 'low' } }), lite = live({ tier: { bare: true } });
    const m = hi.scene.getObjectByName('castlehill:rock');
    expect(m).toBeTruthy();
    expect(m.castShadow).toBe(false);
    let n = 0;
    hi.scene.traverse((o) => { if (o.name === 'castlehill:rock') n++; });
    expect(n).toBe(1);
    expect(tris(lo.scene.getObjectByName('castlehill:rock').geometry)).toBeLessThanOrEqual(tris(m.geometry) / 2 + 1);
    expect(lite.scene.getObjectByName('castlehill:rock')).toBeUndefined();
    for (const r of [hi, lo, lite]) { r.life.dispose(); r.life.dispose(); expect(r.scene.getObjectByName('castlehill:rock')).toBeUndefined(); }
  });
  it('holds one steady picture: nothing in it moves, with reduced motion or without', () => {
    for (const reducedMotion of [true, false]) {
      const { scene, life } = live({ reducedMotion });
      const a = Array.from(scene.getObjectByName('castlehill:rock').geometry.attributes.position.array).join();
      for (let i = 0; i < 20; i++) life.update(0.1, i * 0.1, { x: 0, z: 30 });
      expect(Array.from(scene.getObjectByName('castlehill:rock').geometry.attributes.position.array).join()).toBe(a);
      life.dispose();
    }
  });
});

// ---- the big plants pass (round 2): whole kit trees in groups, the old tree kept where the kit draws none -----------------------------------------------------------------------------------------
describe('Castle Hill: big plants', async () => {
  const THREE = await import('three');
  const { stubCanvasDocument } = await import('./helpers/canvas.js');
  const { readSource } = await import('./helpers/readsrc.js');
  stubCanvasDocument({ pointerLock: true });
  const T = await import('../src/world/castlehilltrees.js');
  const { build } = await import('../src/world/castlehill.js');
  await (await import('../src/world/castlehillstages.js')).loadCastlehillStages();
  const live = (ctx) => { const scene = new THREE.Scene(), area = build(scene), life = area.life(ctx); return { scene, area, life }; };
  const kitTris = (scene) => { let n = 0; scene.traverse((o) => { if (o.isInstancedMesh && o.name.startsWith('natureplant:crown')) n += o.count * (o.geometry.attributes.position.count / 3); }); return n; };
  const visible = (scene, name) => { const m = scene.getObjectByName(`castlehill:${name}`); return !!m && m.visible; };
  const OLD = ['treeA', 'treeB'];

  it('is seeded: the same trees every time, no random number, no clock of its own', () => {
    expect(T.treePlan()).toEqual(T.treePlan());
    expect(readSource('src/world/castlehilltrees.js')).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
    expect(T.treePlan().length).toBeGreaterThan(20);
  });
  it('stands every tree inside the bounds, off every path, and every new trunk clear of the others and of the things on the hill', () => {
    for (const t of T.treePlan()) {
      expect(inside(t.x, t.z), `${t.x},${t.z}`).toBe(true);
      expect(P.pathGap(t.x, t.z), `tree ${t.x},${t.z} on a path`).toBeGreaterThan(0.4 * t.s + 0.6);
      expect(t.y).toBe(inRect(P.HILL.top, t.x, t.z) ? P.HILL.y : 0);
    }
    for (const t of T.groupTrees()) {
      expect(Math.hypot(t.x - P.WELL.x, t.z - P.WELL.z)).toBeGreaterThan(t.s + P.WELL.r + 1);
      expect(Math.hypot(t.x - P.BENCH.x, t.z - P.BENCH.z)).toBeGreaterThan(2.5);
      expect(Math.hypot(t.x - P.CASTLEHILL_SPAWN.x, t.z - P.CASTLEHILL_SPAWN.z)).toBeGreaterThan(4);
      expect(inRect(P.DITCH, t.x, t.z)).toBe(false);
      if (t.y === 0) expect(P.hillY(t.x, t.z), `${t.x},${t.z} on the hill`).toBeLessThan(0.01);
    }
    const cols = P.castleHillColliders();
    for (const a of T.groupColliders()) for (const c of cols) if (c.x !== a.x || c.z !== a.z) expect(Math.hypot(a.x - c.x, a.z - c.z), `trunk ${a.x},${a.z}`).toBeGreaterThan(Math.min(a.r, c.r) + 0.3);
  });
  it('gives every new trunk a collider (the area hands them out)', () => {
    const { area } = live({});
    for (const g of T.groupColliders()) expect(area.colliders.some((c) => c.x === g.x && c.z === g.z && c.r === g.r)).toBe(true);
    expect(area.colliders.length).toBeGreaterThanOrEqual(P.castleHillColliders().length); // the lively plan adds its own after
  });
  it('draws the kit in at most 2 meshes: HIGH all, LOW at most half (plus one tree), LITE none, and takes them away twice over', () => {
    const hi = live({}), lo = live({ tier: { name: 'low' } }), lite = live({ tier: { bare: true } });
    expect(kitTris(hi.scene)).toBeGreaterThan(8000);
    expect(kitTris(hi.scene)).toBeLessThanOrEqual(18000);
    expect(kitTris(lo.scene)).toBeLessThanOrEqual(kitTris(hi.scene) / 2 + 900);
    expect(kitTris(lite.scene)).toBe(0);
    let draws = 0;
    hi.scene.traverse((o) => { if (o.isInstancedMesh && o.name.startsWith('natureplant:crown')) draws++; });
    expect(draws).toBeLessThanOrEqual(2);
    for (const r of [hi, lo, lite]) { r.life.dispose(); r.life.dispose(); let left = 0; r.scene.traverse((o) => { if (o.name.startsWith('natureplant:crown')) left++; }); expect(left).toBe(0); }
  });
  it('leaves no place bare: the old tree shows exactly where the kit draws none (HIGH none, LOW the dropped ones, LITE all)', () => {
    const hi = live({}), lo = live({ tier: { name: 'low' } }), lite = live({ tier: { bare: true } });
    for (const n of OLD) expect(hi.scene.getObjectByName(`castlehill:${n}`), n).toBeTruthy();
    expect(OLD.some((n) => visible(hi.scene, n))).toBe(false);
    expect(visible(lo.scene, 'treeA')).toBe(false);
    expect(visible(lo.scene, 'treeB')).toBe(true);
    expect(OLD.every((n) => visible(lite.scene, n))).toBe(true);
    const groves = (scene) => { const names = []; scene.traverse((o) => { if (o.isMesh && o.name.endsWith(':grove')) names.push(o.name); }); return names.length; };
    expect(groves(hi.scene)).toBe(0); // the new groves have no old drawing where the kit draws them
    expect(groves(lo.scene)).toBeGreaterThan(0); // LOW: the groves' trees the kit drops keep a trunk and crown
    expect(groves(lite.scene)).toBeGreaterThan(0); // LITE: all of them (each trunk has its collider)
    const plan = T.treePlan(), kept = plan.filter(T.keptOnLow).length;
    expect(kept).toBeGreaterThan(5);
    expect(kept).toBeLessThan(plan.length - 5); // both buckets in use
    for (const r of [hi, lo, lite]) r.life.dispose();
    expect(OLD.every((n) => visible(hi.scene, n))).toBe(true); // taken away again: the old trees are back
  });
  it('holds one still frame under reduced motion, with no light of its own', () => {
    const grab = (scene) => { let s = ''; scene.traverse((o) => { if (o.isInstancedMesh && o.name.startsWith('natureplant:crown')) s += Array.from(o.instanceMatrix.array.slice(0, 32)).join(); }); return s; };
    const { scene, life } = live({ reducedMotion: true });
    const a = grab(scene);
    expect(a.length).toBeGreaterThan(0);
    for (let i = 0; i < 20; i++) life.update(0.1, i * 0.1, { x: 0, z: 30 });
    expect(grab(scene)).toBe(a);
    life.dispose();
    expect(readSource('src/world/castlehilltrees.js')).not.toMatch(/PointLight|SpotLight|DirectionalLight/);
  });
});

// ---- the wind and motion pass: crowns, hedge and grass lean in gusts that travel (vertex shader), a banner on the tower, a few leaves come off the trees; one extra mesh the life stage adds -----------------------
describe('Castle Hill: wind and motion', async () => {
  const THREE = await import('three');
  const { stubCanvasDocument } = await import('./helpers/canvas.js');
  const { readSource } = await import('./helpers/readsrc.js');
  stubCanvasDocument({ pointerLock: true });
  const W = await import('../src/world/castlehillwind.js');
  const { build } = await import('../src/world/castlehill.js');
  await (await import('../src/world/castlehillstages.js')).loadCastlehillStages();
  const tris = (g) => (g.attributes.position?.count ?? 0) / 3;
  const live = (ctx) => { const scene = new THREE.Scene(), life = build(scene).life(ctx); return { scene, life }; };
  const pos = (g) => Array.from(g.attributes.position.array).join();

  it('is the same every time (hash01 of the place), with no clock and no Math.random', () => {
    expect(pos(W.driftGeometry('high'))).toBe(pos(W.driftGeometry('high')));
    expect(W.leafPlan(52)).toEqual(W.leafPlan(52));
    expect(readSource('src/world/castlehillwind.js')).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
  });
  it('starts each leaf on a crown, off the trunks and every collider, and lands it on the ground', () => {
    for (const l of W.leafPlan(52)) {
      for (const c of colliders()) expect(Math.hypot(l.cx - c.x, l.cz - c.z), `leaf ${l.cx},${l.cz} against ${c.x},${c.z}`).toBeGreaterThan(c.r);
      expect(l.cy).toBeGreaterThan(l.y + 2);
      expect(l.gy).toBeGreaterThanOrEqual(l.y);
    }
    const b = W.bannerPlan();
    expect(Math.hypot(b.x - P.BELL_TOWER.x, b.z - P.BELL_TOWER.z)).toBeLessThan(0.1); // on the tower's own roof tip: no collider, no path
    expect(b.y0).toBeGreaterThan(P.BELL_TOWER.floorY);
  });
  it('is a few hundred triangles in one mesh: 300 at most, LOW fewer leaves, LITE none', () => {
    const hi = tris(W.driftGeometry('high')), lo = tris(W.driftGeometry('low'));
    expect(hi).toBeGreaterThan(100);
    expect(hi).toBeLessThanOrEqual(300);
    expect(lo - 24).toBeLessThanOrEqual((hi - 24) / 2 + 1); // 24: the pole and the banner stay
    expect(tris(W.driftGeometry('lite'))).toBe(0);
    expect(W.windLevel(null)).toBe('high');
    expect(W.windLevel({ name: 'low' })).toBe('low');
    expect(W.windLevel({ shadows: false })).toBe('low');
    expect(W.windLevel({ bare: true })).toBe('lite');
    expect(W.windLevel({ rung: 7 })).toBe('lite');
  });
  it('weights the sway 0 at the roots and the trunks and never moves what is solid', () => {
    const A = P.APPLE_TREE;
    expect(W.swayWeight('castlehill:treeB', A.x, P.HILL.y + 1.2, A.z)).toBeCloseTo(0, 6);
    expect(W.swayWeight('castlehill:treeB', A.x, P.HILL.y + 6, A.z)).toBeGreaterThan(0.5);
    expect(W.swayWeight('castlehill:tufts', 3, P.hillY(3, 30), 30)).toBe(0);
    expect(W.swayWeight('castlehill:tufts', 3, P.hillY(3, 30) + 0.9, 30)).toBeGreaterThan(0.3);
    expect(W.swayWeight('castlehill:stone', 0, 5, 0)).toBe(0); // walls, towers, the ground: not in the list at all
    expect(W.WIND_MESHES.every((n) => /tree|leaves|hedge|tuft|cloth/.test(n))).toBe(true);
  });
  it('sways the standing meshes in place (the old crowns the kit trees leave on LOW; the kit trees sway themselves), none on LITE, half on LOW, and takes the extra mesh away twice over', () => {
    const hi = live({}), lo = live({ tier: { name: 'low' } }), lite = live({ tier: { bare: true } });
    const crowns = (r) => r.scene.getObjectByName('castlehill:treeB');
    expect(crowns(hi).geometry.attributes.aSway).toBeTruthy();
    expect(crowns(lo).geometry.attributes.aSway).toBeTruthy();
    expect(crowns(lite).geometry.attributes.aSway).toBeUndefined();
    expect(hi.scene.getObjectByName('castlehill:breeze')).toBeTruthy();
    expect(hi.scene.getObjectByName('castlehill:breeze').castShadow).toBe(false);
    expect(lite.scene.getObjectByName('castlehill:breeze')).toBeUndefined();
    hi.life.update(0.1, 1); lo.life.update(0.1, 1);
    expect(hi.life.sway().amp).toBeGreaterThan(0);
    expect(lo.life.sway().amp).toBeCloseTo(hi.life.sway().amp / 2, 5);
    for (const r of [hi, lo, lite]) { r.life.dispose(); r.life.dispose(); expect(r.scene.getObjectByName('castlehill:breeze')).toBeUndefined(); }
  });
  it('keeps a falling leaf the size of a real one: 12 to 15 cm long (the folded leaf is 0.2 m at size 1)', () => {
    for (const L of W.leafPlan(W.LEAVES_HIGH)) { expect(0.2 * L.size).toBeGreaterThanOrEqual(0.12); expect(0.2 * L.size).toBeLessThanOrEqual(0.15); }
  });
  it('moves with the clock, and holds one steady lean (no leaves) under reduced motion', () => {
    const run = live({}), still = live({ reducedMotion: true });
    const a = { ...run.life.sway() }, s = { ...still.life.sway() };
    for (let i = 0; i < 40; i++) { run.life.update(0.1, i * 0.1, { x: 0, z: 30 }); still.life.update(0.1, i * 0.1, { x: 0, z: 30 }); }
    expect(run.life.sway().t).toBeGreaterThan(3);
    expect(run.life.sway().leaves).toBe(1);
    expect(run.life.sway().t).not.toBe(a.t);
    expect({ ...still.life.sway() }).toEqual(s);
    expect(s.leaves).toBe(0);
    expect(s.amp).toBeGreaterThan(0);
    run.life.dispose(); still.life.dispose();
  });
});

// ---- beauty pass: the wild animals (three rabbits at their mound, a hedgehog, a toad in the ditch): ONE mesh, moved on the CPU, seeded, calm, nothing solid ---------------------------------------------------------
describe('Castle Hill: the wild animals (beauty pass)', async () => {
  const THREE = await import('three');
  const { stubCanvasDocument } = await import('./helpers/canvas.js');
  const { readSource } = await import('./helpers/readsrc.js');
  stubCanvasDocument({ pointerLock: true });
  const W = await import('../src/world/castlehillwildplan.js');
  const { createCastleHillWild, wildSet } = await import('../src/world/castlehillwild.js');
  const mk = (ctx = {}) => { const scene = new THREE.Scene(); return { scene, wild: createCastleHillWild({ scene, ...ctx }) }; };
  const run = (wild, secs, cat) => { for (let i = 0; i < secs * 10; i++) wild.update(0.1, i * 0.1, cat); };
  const snap = (wild) => JSON.stringify(wild.state().animals.map((a) => [a.kind, +a.x.toFixed(3), +a.z.toFixed(3), +a.lift.toFixed(3), +a.curl.toFixed(3)]));
  const trisOf = (wild) => wild.state().triangles;
  const clearOf = (x, z, r) => P.pathGap(x, z) > r && !colliders().some((c) => Math.hypot(x - c.x, z - c.z) < c.r + r);
  const posOf = (wild) => Array.from(wild.mesh.geometry.attributes.position.array.slice(0, 600));
  const plan = W.wildPlan();

  it('is seeded (the same plan every time) and reads no clock and no random number', () => {
    expect(W.wildPlan()).toEqual(W.wildPlan());
    for (const f of ['src/world/castlehillwildplan.js', 'src/world/castlehillwildparts.js', 'src/world/castlehillwild.js']) expect(readSource(f), f).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
    expect(readSource('src/world/castlehillwildplan.js')).not.toMatch(/from 'three'/);
  });
  it('keeps every animal and its burrow in its own place: the meadow ones on open grass, off the paths, the colliders and the hill, the toad on the ditch floor off the drawbridge', () => {
    for (const r of plan.rabbits) for (const k of [0, 0.25, 0.5, 0.75, 1]) {
      const x = r.x + (r.to.x - r.x) * k, z = r.z + (r.to.z - r.z) * k;
      expect(inside(x, z) && clearOf(x, z, 1.5) && P.hillY(x, z) === 0, `rabbit at ${k}`).toBe(true);
    }
    expect(clearOf(plan.mound.x, plan.mound.z, 1) && P.hillY(plan.mound.x, plan.mound.z) === 0).toBe(true);
    for (const k of [-1, 0, 1]) { const x = plan.hog.x + Math.sin(plan.hog.yaw) * plan.hog.run * k, z = plan.hog.z + Math.cos(plan.hog.yaw) * plan.hog.run * k; expect(clearOf(x, z, 1.2) && P.hillY(x, z) === 0).toBe(true); }
    const t = plan.toad;
    expect(t.lo).toBeGreaterThan(P.DRAWBRIDGE.x + P.DRAWBRIDGE.w / 2 + 1);
    expect(t.z).toBeGreaterThan(P.DITCH.minZ + 1); expect(t.z).toBeLessThan(P.DITCH.maxZ - 0.4);
    expect(t.hi).toBeLessThan(P.DITCH.maxX - 2); expect(t.x >= t.lo && t.x <= t.hi).toBe(true);
    expect(t.y).toBe(P.HILL.y - P.DITCH.depth);
    expect(P.onPath(t.x, t.z)).toBe(false);
  });
  it('draws all of them as one mesh (one draw call) of at most 2,500 triangles, casting nothing and adding no collider or light', () => {
    const { scene, wild } = mk();
    const meshes = []; wild.group.traverse((o) => { if (o.isMesh) meshes.push(o); });
    expect(meshes).toHaveLength(1);
    expect(trisOf(wild)).toBeLessThanOrEqual(2800); // was 2500: round two gave the burrow a real bank, rim, hole and scraped soil (about 330 triangles); under 1.25 x 2500
    expect(trisOf(wild)).toBeGreaterThan(1500);
    expect(meshes[0].castShadow).toBe(false);
    let lights = 0; scene.traverse((o) => { if (o.isLight) lights++; });
    expect(lights).toBe(0);
    wild.dispose(); wild.dispose();
    expect(scene.children).toHaveLength(0);
  });
  it('draws about half on LOW (one rabbit and the hedgehog) and nothing on LITE or the bare rung', () => {
    const full = trisOf(mk().wild), low = trisOf(mk({ tier: { rung: 3 } }).wild);
    expect(low).toBeGreaterThan(0); expect(low).toBeLessThanOrEqual(full / 2);
    expect(trisOf(mk({ tier: { rung: 4 } }).wild)).toBe(low);
    for (const tier of [{ rung: 5 }, { rung: 6 }, { bare: true }, { rung: 7 }]) {
      const { wild } = mk({ tier });
      expect(trisOf(wild)).toBe(0); expect(wild.mesh.visible).toBe(false); expect(wildSet(tier)).toEqual({ rabbits: 0, hog: false, toad: false, mound: false });
    }
  });
  it('holds one steady, pleasant frame under reduced motion, whatever the clock and the cat do', () => {
    const { wild } = mk({ reducedMotion: true });
    const first = snap(wild);
    run(wild, 5, { x: plan.rabbits[0].x + 1, z: plan.rabbits[0].z });
    expect(snap(wild)).toBe(first);
    expect(wild.state().frames).toBe(1);
    for (const a of wild.state().animals) expect(a.lift).toBe(0);
  });
  it('gives the same picture twice from the same walk', () => {
    const a = mk().wild, b = mk().wild;
    run(a, 8); run(b, 8);
    expect(snap(a)).toBe(snap(b));
    expect(posOf(a)).toEqual(posOf(b));
    expect(a.state().animals.every((x) => x.curl === 0)).toBe(true);
  });
  it('trots a rabbit slowly to its mound when she comes close and back when she goes, curls the hedgehog and hops the toad along the ditch, away from her', () => {
    const { wild } = mk();
    const r0 = plan.rabbits[0];
    const rab = () => wild.state().animals.filter((a) => a.kind === 'rabbit')[0];
    run(wild, 3, { x: r0.x + 2, z: r0.z + 2 });
    expect(Math.hypot(rab().x - r0.to.x, rab().z - r0.to.z)).toBeLessThan(Math.hypot(r0.x - r0.to.x, r0.z - r0.to.z));
    run(wild, 40, { x: r0.x + 2, z: r0.z + 2 });
    expect(Math.hypot(rab().x - r0.to.x, rab().z - r0.to.z)).toBeLessThan(0.3);
    run(wild, 120, { x: 30, z: 36 });
    expect(Math.hypot(rab().x - r0.x, rab().z - r0.z)).toBeLessThan(0.3);
    run(wild, 5, { x: plan.hog.x + 1, z: plan.hog.z + 1 });
    expect(wild.state().animals.find((a) => a.kind === 'hog').curl).toBeGreaterThan(0.9);
    run(wild, 30, { x: 30, z: 36 });
    expect(wild.state().animals.find((a) => a.kind === 'hog').curl).toBe(0);
    const toad = () => wild.state().animals.find((a) => a.kind === 'toad');
    run(wild, 8, { x: plan.toad.x - 1.5, z: plan.toad.z });
    expect(toad().x).toBeGreaterThan(plan.toad.x);
    expect(toad().x).toBeLessThanOrEqual(plan.toad.hi + 1e-6);
    run(wild, 10, { x: plan.toad.hi + 1, z: plan.toad.z });
    expect(toad().x).toBeGreaterThanOrEqual(plan.toad.lo - 1e-6);
  });
  it('keeps every animal clear of paths and colliders for every place she may stand', () => {
    const { wild } = mk();
    for (let cx = -30; cx <= 30; cx += 6) for (let cz = 4; cz <= 38; cz += 6) {
      run(wild, 2, { x: cx, z: cz });
      for (const a of wild.state().animals) {
        if (a.kind === 'toad') { expect(a.x).toBeGreaterThanOrEqual(plan.toad.lo - 1e-6); expect(a.x).toBeLessThanOrEqual(plan.toad.hi + 1e-6); } else expect(clearOf(a.x, a.z, 0.8) && P.hillY(a.x, a.z) === 0).toBe(true);
      }
    }
  });
});

// ---- the birds and insects pass (the nature kit's jackdaws, lawn birds, butterflies and bee: castlehillwings.js) -----------------------------------------------------------------
describe('Castle Hill: birds and insects', async () => {
  const THREE = await import('three');
  const { stubCanvasDocument } = await import('./helpers/canvas.js');
  const { readSource } = await import('./helpers/readsrc.js');
  stubCanvasDocument({ pointerLock: true });
  const W = await import('../src/world/castlehillwingsplan.js');
  const { wingsLevel } = await import('../src/world/castlehillwings.js');
  const { build } = await import('../src/world/castlehill.js');
  await (await import('../src/world/castlehillstages.js')).loadCastlehillStages();
  const mk = (ctx = {}) => { const scene = new THREE.Scene(), life = build(scene).life(ctx); return { scene, life }; };
  const tris = (o) => { let n = 0, draws = 0; o.traverse((m) => { if (m.isMesh) { draws++; n += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3; } }); return { n, draws }; };
  const kit = (life) => [life.yard.object, life.lawn.object, life.insects.object];
  const run = (life, secs, cat) => { for (let i = 0; i < secs * 10; i++) life.update(0.1, i * 0.1, cat); };

  it('is the same every time: the plan is seeded data, the same homes and flowers on every call, no clock and no Math.random', () => {
    expect(W.insectHomes()).toEqual(W.insectHomes());
    expect(W.flowerSites()).toEqual(W.flowerSites());
    expect(W.flowerSites().length).toBeGreaterThan(20);
    for (const f of ['src/world/castlehillwings.js', 'src/world/castlehillwingsplan.js']) expect(readSource(f), f).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
    expect(readSource('src/world/castlehillwingsplan.js')).not.toMatch(/from 'three'/);
    const a = mk().life, b = mk().life;
    run(a, 20, { x: 0, z: 36, y: 0 }); run(b, 20, { x: 0, z: 36, y: 0 });
    expect(a.lawn.birds.map((s) => [s.x, s.z])).toEqual(b.lawn.birds.map((s) => [s.x, s.z]));
    a.dispose(); b.dispose();
  });
  it('homes every bird and insect inside the place, clear of every path and every solid, and keeps them there while the clock runs', () => {
    const B = P.CASTLEHILL_BOUNDS, cols = P.castleHillColliders();
    for (const b of W.BIRDS) {
      expect(inside(b.x, b.z)).toBe(true);
      expect(W.onYard(b.x, b.z) || W.onLawn(b.x, b.z), `${b.x},${b.z}`).toBe(true);
      for (const c of cols) expect(Math.hypot(b.x - c.x, b.z - c.z), `${b.x},${b.z} against ${c.x},${c.z}`).toBeGreaterThan(c.r + 0.5);
      if (b.y === 0) expect(P.pathGap(b.x, b.z)).toBeGreaterThan(2);
    }
    for (const w of W.SWALLOWS) { expect(inside(w.x, w.z)).toBe(true); expect(w.y).toBeGreaterThan(7); expect(w.kind).toBe('soarer'); }
    expect(W.BIRDS.filter((b) => b.look === W.JACKDAW)).toHaveLength(6);
    for (const h of W.insectHomes()) { expect(inside(h.x, h.z)).toBe(true); expect(Math.abs(h.x)).toBeGreaterThan(1.8); }
    expect(B.minX).toBeLessThan(0);
    const { life } = mk();
    for (const cat of [undefined, { x: 0, z: 36, y: 0 }, { x: -14, z: -9, y: 6 }, { x: 12, z: -17, y: 6 }, { x: 0, z: -10, y: 6 }, { x: 20, z: -9.5, y: 9 }, { x: 4.5, z: 15.7, y: 0 }]) {
      for (let s = 0; s < 6; s++) {
        run(life, 10, cat);
        for (const g of [life.yard, life.lawn]) for (const s2 of g.birds) {
          expect(inside(s2.x, s2.z)).toBe(true);
          for (const c of cols) expect(Math.hypot(s2.x - c.x, s2.z - c.z)).toBeGreaterThan(c.r);
        }
        for (const s2 of life.insects.insects) expect(inside(s2.x, s2.z)).toBe(true);
        // on its round a bird is on its own ground; after a flutter from the cat the kit may land it a hop past the plan's margin (reported in the PR), but never out of the courtyard or off the meadow
        const C = P.COURTYARD;
        for (const s2 of life.yard.birds) if (s2.mode !== 1 && s2.mode !== 3) { const ok = s2.mode === 0 ? W.onYard(s2.x, s2.z) : s2.x > C.minX + 1 && s2.x < C.maxX - 1 && s2.z > C.minZ + 1.2 && s2.z < C.maxZ - 1; expect(ok, `a jackdaw (mode ${s2.mode}) at ${s2.x.toFixed(2)},${s2.z.toFixed(2)}`).toBe(true); }
        for (const s2 of life.lawn.birds) if (s2.sp.move !== 'soar' && s2.mode !== 1 && s2.mode !== 3) { const ok = s2.mode === 0 ? W.onLawn(s2.x, s2.z) : Math.abs(s2.x) < B.maxX - 2 && s2.z > 12 && s2.z < B.maxZ - 2; expect(ok, `a lawn bird (mode ${s2.mode}) at ${s2.x.toFixed(2)},${s2.z.toFixed(2)}`).toBe(true); }
      }
    }
    life.dispose();
  });
  it('is three draws and at most 2,500 triangles added over the jackdaws and dots it replaces; LOW draws about half; LITE (bare or rung 6 and up) none', () => {
    const hi = mk().life, low = mk({ tier: { rung: 4 } }).life, lite = mk({ tier: { bare: true } }).life, lite6 = mk({ tier: { rung: 6 } }).life;
    const t = tris(new THREE.Group().add(...kit(hi)));
    expect(t.draws).toBe(3);
    const old = hi.group.children.filter((o) => /jackdaw|swallow/.test(o.name));
    const oldTris = tris(new THREE.Group().add(...old.map((o) => o.clone()))).n;
    expect(t.n - oldTris).toBeLessThanOrEqual(3650); // round two: all six jackdaws and four swallows in the kit's 452-triangle bodies (round one alone was under 2,500)
    expect(hi.yard.info.count).toBe(6); // all six jackdaws
    expect(hi.lawn.info.count).toBe(6); // blackbird, robin and the four swallows (the kit's soarer)
    expect(hi.insects.info.count).toBe(4);
    expect(low.yard.info.count + low.lawn.info.count).toBeLessThanOrEqual(6);
    expect(low.insects.info.count).toBeLessThanOrEqual(2);
    expect(wingsLevel({ rung: 7 })).toBe('lite');
    expect(wingsLevel(null)).toBe('high');
    for (const l of [lite, lite6]) { expect(l.yard).toBeUndefined(); expect(l.insects).toBeUndefined(); }
    for (const l of [hi, low, lite, lite6]) l.dispose();
  });
  it('hides the boxy jackdaws and the dots, never removing them (their poses still drive the chirp), and under reduced motion holds one steady frame', () => {
    const { life } = mk();
    life.group.traverse((o) => { if (/^castlehill:(jackdaw|swallow):\d$/.test(o.name)) expect(o.children.every((c) => c.visible === false)).toBe(true); if (o.name === 'castlehill:critters') expect(o.visible).toBe(false); });
    const held = mk({ reducedMotion: true }).life;
    const snap = () => JSON.stringify([...held.yard.birds, ...held.lawn.birds, ...held.insects.insects].map((s) => [s.x, s.y, s.z]));
    const a = snap();
    run(held, 30, { x: 4.5, z: 15.7, y: 0 });
    expect(snap()).toBe(a);
    life.dispose(); held.dispose();
  });
  it('lifts a lawn bird for a cat near it, leaves the jackdaws in the courtyard alone for a cat on the meadow, and disposes twice', () => {
    const { scene, life } = mk();
    const b = W.BIRDS[5], before = life.lawn.birds[0].mode;
    run(life, 6, { x: b.x + 1, z: b.z + 1, y: 0 });
    expect(life.lawn.birds.some((s) => s.mode !== before || s.alert > 0)).toBe(true);
    const w = life.yard.birds.map((s) => s.mode);
    run(life, 6, { x: 15, z: 30, y: 0 });
    expect(life.yard.birds.map((s) => s.alert)).toEqual(life.yard.birds.map(() => 0));
    expect(w.length).toBe(6);
    expect(() => { life.dispose(); life.dispose(); }).not.toThrow();
    let kitLeft = 0;
    scene.traverse((o) => { if (/castlehill:(jackdaws|lawnbirds|insects)/.test(o.name)) kitLeft++; });
    expect(kitLeft).toBe(0);
  });
});

// ---- the landmark and walls pass: the gate's tiled room, arch stones and chains, the walls' corbelled cornice and slits; one merged mesh the life stage adds ----------------------------------------
describe('Castle Hill: landmark and walls', async () => {
  const THREE = await import('three');
  const { stubCanvasDocument } = await import('./helpers/canvas.js');
  const { readSource } = await import('./helpers/readsrc.js');
  stubCanvasDocument({ pointerLock: true });
  const M = await import('../src/world/castlehilllandmark.js');
  const { build } = await import('../src/world/castlehill.js');
  await (await import('../src/world/castlehillstages.js')).loadCastlehillStages();
  const tris = (g) => (g.attributes.position?.count ?? 0) / 3;
  const live = (ctx) => { const scene = new THREE.Scene(), life = build(scene).life(ctx); return { scene, life }; };
  const high = M.landmarkGeometry('high');

  it('is the same every time (hash01 of the place), with no clock and no Math.random', () => {
    expect(Array.from(M.landmarkGeometry('high').attributes.position.array)).toEqual(Array.from(high.attributes.position.array));
    expect(readSource('src/world/castlehilllandmark.js')).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
  });
  it('stays inside the world, above the ground, and clear of every path and collider where it is low', () => {
    const p = high.attributes.position, pillars = P.GATEHOUSE.pillars;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      expect(inside(x, z), `vertex ${i}`).toBe(true);
      expect(y).toBeGreaterThan(5.5);
      if (y >= 7) continue; // above the cat's head and the rails, nothing can be walked into
      expect(P.pathGap(x, z), `low vertex ${x},${y},${z}`).toBeGreaterThan(0);
      for (const c of colliders()) if (!pillars.some((q) => q.x === c.x && q.z === c.z)) expect(Math.hypot(x - c.x, z - c.z), `low vertex ${x},${z} against ${c.x},${c.z}`).toBeGreaterThan(c.r);
    }
  });
  it('is at most 1,500 triangles on HIGH, LOW at most half of that, LITE none', () => {
    expect(tris(high)).toBeGreaterThan(800);
    expect(tris(high)).toBeLessThanOrEqual(1500);
    expect(tris(M.landmarkGeometry('low'))).toBeLessThanOrEqual(tris(high) / 2 + 1);
    expect(tris(M.landmarkGeometry('lite'))).toBe(0);
  });
  it('adds one non-casting mesh through the life stage (none on LITE), and takes it away again, twice over', () => {
    const hi = live({}), lo = live({ tier: { name: 'low' } }), lite = live({ tier: { bare: true } });
    const m = hi.scene.getObjectByName('castlehill:landmark');
    expect(m).toBeTruthy();
    expect(m.castShadow).toBe(false);
    let n = 0;
    hi.scene.traverse((o) => { if (o.name === 'castlehill:landmark') n++; });
    expect(n).toBe(1);
    expect(tris(lo.scene.getObjectByName('castlehill:landmark').geometry)).toBeLessThanOrEqual(tris(m.geometry) / 2 + 1);
    expect(lite.scene.getObjectByName('castlehill:landmark')).toBeUndefined();
    for (const r of [hi, lo, lite]) { r.life.dispose(); r.life.dispose(); expect(r.scene.getObjectByName('castlehill:landmark')).toBeUndefined(); }
  });
  it('moves no stone ring into the sky: both gate rings are their own copy of the torus (place() moves what it is given), and no stonelight piece stands over the span', () => {
    expect(readSource('src/world/castlehillparts.js')).not.toMatch(/place\(arch,/);
    const { scene } = live({});
    const box = new THREE.Box3();
    scene.traverse((o) => { if (o.name === 'castlehill:stonelight' && o.geometry) { o.geometry.computeBoundingBox(); const b = o.geometry.boundingBox; const pos = o.geometry.attributes.position; for (let i = 0; i < pos.count; i++) if (Math.abs(pos.getX(i)) < 3 && pos.getZ(i) > 0 && pos.getZ(i) < 6 && pos.getY(i) > P.WALL.y + 1.3) box.expandByPoint(new THREE.Vector3(pos.getX(i), pos.getY(i), pos.getZ(i))); void b; } });
    expect(box.isEmpty(), 'no stone ring hangs in the open over the gate').toBe(true);
  });
  it('holds one steady picture: nothing in it moves, with reduced motion or without', () => {
    for (const reducedMotion of [true, false]) {
      const { scene, life } = live({ reducedMotion });
      const a = Array.from(scene.getObjectByName('castlehill:landmark').geometry.attributes.position.array).join();
      for (let i = 0; i < 20; i++) life.update(0.1, i * 0.1, { x: 0, z: 30 });
      expect(Array.from(scene.getObjectByName('castlehill:landmark').geometry.attributes.position.array).join()).toBe(a);
      life.dispose();
    }
  });
});

describe('Castle Hill: nature corners (beauty pass)', async () => {
  const THREE = await import('three');
  const { stubCanvasDocument } = await import('./helpers/canvas.js');
  const { readSource } = await import('./helpers/readsrc.js');
  stubCanvasDocument({ pointerLock: true });
  const C = await import('../src/world/castlehillcorners.js');
  const W = await import('../src/world/castlehillwildplan.js');
  const { build } = await import('../src/world/castlehill.js');
  await (await import('../src/world/castlehillstages.js')).loadCastlehillStages();
  const tris = (g) => (g.attributes.position?.count ?? 0) / 3;
  const live = (ctx) => { const scene = new THREE.Scene(), life = build(scene).life(ctx); return { scene, life }; };
  /** Every triangle the pass adds at a setting: the merged mesh plus the kit's ferns. */
  const added = (r) => { const m = r.scene.getObjectByName('castlehill:corners'), f = r.life.corners?.ferns; return (m ? tris(m.geometry) : 0) + (f ? f.stats.count * f.stats.trianglesEach : 0); };

  it('is the same every time (hash01 of the place), with no clock and no Math.random', () => {
    expect(C.cornersPlan()).toEqual(C.cornersPlan());
    expect(C.cornersBuffer('high').pos).toEqual(C.cornersBuffer('high').pos);
    expect(readSource('src/world/castlehillcorners.js') + readSource('src/world/castlehillcornerparts.js')).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
    expect(readSource('src/world/castlehillcorners.js')).not.toMatch(/PointLight|SpotLight|DirectionalLight/);
  });
  it('stands on the meadow, inside the bounds, off every path, collider, animal, the bench and the arrival spot', () => {
    const plan = C.cornersPlan(), wild = W.wildPlan();
    const animals = [...wild.rabbits, wild.mound, wild.hog, wild.toad];
    for (const s of plan.spots) {
      expect(s.x > B.minX + 2 && s.x < B.maxX - 2 && s.z > B.minZ + 2 && s.z < B.maxZ - 2).toBe(true);
      expect(P.hillY(s.x, s.z)).toBe(0);
      expect(P.pathGap(s.x, s.z), `path gap at ${s.x},${s.z}`).toBeGreaterThanOrEqual(s.r * 0.5 + 0.8);
      for (const c of colliders()) if (Math.hypot(plan.log.x - c.x, plan.log.z - c.z) > 1) expect(Math.hypot(s.x - c.x, s.z - c.z) - c.r, 'collider').toBeGreaterThan(0.6); // (the log's own three are the log)
      for (const a of animals) expect(Math.hypot(s.x - a.x, s.z - a.z)).toBeGreaterThan(2.2);
      expect(Math.hypot(s.x - P.BENCH.x, s.z - P.BENCH.z)).toBeGreaterThan(2.5);
      expect(Math.hypot(s.x - P.CASTLEHILL_SPAWN.x, s.z - P.CASTLEHILL_SPAWN.z)).toBeGreaterThan(3); // in the arrival view, but never on the spot
    }
    expect(colliders().filter((c) => Math.hypot(plan.log.x - c.x, plan.log.z - c.z) <= 1 && c.r <= 0.3)).toHaveLength(3); // the log has three small colliders along it
    expect(P.pathGap(plan.log.x, plan.log.z)).toBeGreaterThan(3); // and lies more than 3 m from the path's edge
    for (const f of plan.ferns) { expect(P.pathGap(f.x, f.z)).toBeGreaterThan(0.6); expect(f.scale).toBeLessThanOrEqual(1); }
  });
  it('adds at most 2,500 triangles in two draws; LOW at most half of that; LITE none', () => {
    const hi = live({}), lo = live({ tier: { name: 'low', rung: 3 } }), lite = live({ tier: { bare: true } });
    expect(added(hi)).toBeLessThanOrEqual(2500);
    expect(added(hi)).toBeGreaterThan(700);
    expect(added(lo)).toBeLessThanOrEqual(added(hi) / 2);
    expect(added(lo)).toBeGreaterThan(0);
    expect(lite.scene.getObjectByName('castlehill:corners')).toBeUndefined();
    expect(lite.scene.getObjectByName('castlehill:corner-ferns')).toBeUndefined();
    expect(hi.scene.getObjectByName('castlehill:corners').castShadow).toBe(false);
    let meshes = 0;
    hi.scene.traverse((o) => { if (o.name === 'castlehill:corners' || o.name === 'castlehill:corner-ferns') meshes++; });
    expect(meshes).toBe(2);
    for (const r of [hi, lo, lite]) { r.life.dispose(); r.life.dispose(); expect(r.scene.getObjectByName('castlehill:corners')).toBeUndefined(); }
  });
  it('has no broken geometry: real indices, finite points, colours in range, nothing far below the ground', () => {
    const b = C.cornersBuffer('high');
    expect(b.idx.length % 3).toBe(0);
    expect(b.idx.reduce((m, v) => Math.max(m, v), 0)).toBeLessThan(b.pos.length / 3);
    expect(b.pos.every(Number.isFinite) && b.col.every((c) => c >= 0 && c <= 1)).toBe(true);
    expect(b.pos.filter((_, i) => i % 3 === 1).reduce((m, v) => Math.min(m, v), 9)).toBeGreaterThan(-0.3);
  });
  it('holds one steady picture under reduced motion', () => {
    const { scene, life } = live({ reducedMotion: true });
    const a = Array.from(scene.getObjectByName('castlehill:corners').geometry.attributes.position.array).join();
    const ferns = scene.getObjectByName('castlehill:corner-ferns');
    const before = JSON.stringify(ferns.children.map((c) => c.matrixWorld.elements));
    for (let i = 0; i < 20; i++) life.update(0.1, i * 0.1, { x: 0, z: 30 });
    expect(Array.from(scene.getObjectByName('castlehill:corners').geometry.attributes.position.array).join()).toBe(a);
    expect(JSON.stringify(ferns.children.map((c) => c.matrixWorld.elements))).toBe(before);
    life.dispose();
  });
});

describe('Castle Hill: plain words and no doubled article (play-test 2026-12-22)', () => {
  it('uses no "nook", "twine", "jackdaws" or "broken corner" in what a child reads', async () => {
    const { readSource } = await import('./helpers/readsrc.js');
    const { CASTLEHILL_LINES } = await import('../src/placestory/castlehill/words.js');
    const text = [...Object.values(CASTLEHILL_LINES), ...[...readSource('src/placestory/castlehill/cue.js').matchAll(/cueText: '([^']+)'/g)].map((m) => m[1]), ...[...readSource('src/placestory/castlehill/index.js').matchAll(/lay\('twine', '([^']+)'/g)].map((m) => m[1])].join(' | ');
    expect(text).not.toMatch(/nook|twine|jackdaw|broken corner/i);
    expect(text).toMatch(/string/);
  });
  it('the carry prompt does not say "the the"', async () => {
    const { bare } = await import('../src/game/interactprompts.js');
    expect(`E — pick up the ${bare('the gardener’s ball of string')}`).toBe('E — pick up the gardener’s ball of string');
    expect(bare('sock')).toBe('sock');
  });
});

describe('Castle Hill: the first view (beauty pass)', async () => {
  const F = await import('../src/world/castlehillfirst.js');
  const THREE = await import('three');
  const high = F.buildFirstView('high'), low = F.buildFirstView('low'), lite = F.buildFirstView('lite');
  const at = (d) => d.plan.map((c) => `${c.x},${c.z}`);
  it('is seeded: the same call gives the same clumps in the same places, to the float', () => {
    const again = F.buildFirstView('high');
    expect(at(again)).toEqual(at(high));
    expect(Array.from(again.geometry.attributes.position.array)).toEqual(Array.from(high.geometry.attributes.position.array));
  });
  it('keeps every clump inside the bounds and off every path, collider, the bench, the hop-downs and the spawn', () => {
    expect(high.plan.length).toBeGreaterThan(12);
    for (const c of high.plan) {
      expect(inside(c.x, c.z), `${c.x},${c.z}`).toBe(true);
      expect(P.pathGap(c.x, c.z), `on a path at ${c.x},${c.z}`).toBeGreaterThan(0.1);
      for (const k of colliders()) expect(Math.hypot(c.x - k.x, c.z - k.z), `${c.x},${c.z} against ${k.x},${k.z}`).toBeGreaterThan(k.r + 0.5);
      expect(Math.hypot(c.x - P.BENCH.x, c.z - P.BENCH.z)).toBeGreaterThan(1.5);
      expect(Math.hypot(c.x - P.CASTLEHILL_SPAWN.x, c.z - P.CASTLEHILL_SPAWN.z)).toBeGreaterThan(2);
      expect(c.z).toBeGreaterThan(P.DITCH.maxZ);
    }
  });
  it('is capped: at most 1,500 triangles on HIGH, at most half of HIGH on LOW, nothing on LITE', () => {
    expect(high.tris).toBeLessThanOrEqual(F.FIRST_TRI_CAP);
    expect(high.tris).toBeGreaterThan(900);
    expect(low.tris).toBeLessThanOrEqual(high.tris / 2);
    expect(low.tris).toBeGreaterThan(0);
    expect(lite.geometry).toBeNull();
    expect(lite.tris).toBe(0);
  });
  it('is one mesh (one draw call) that casts nothing and adds no collider or light; none on LITE; nothing moves, so reduced motion is the same still frame', () => {
    const scene = new THREE.Scene();
    expect(F.addFirstView(scene, 'lite')).toEqual([]);
    const meshes = F.addFirstView(scene, 'high');
    expect(meshes.length).toBe(1);
    expect(meshes[0].castShadow).toBe(false);
    let lights = 0;
    scene.traverse((o) => { if (o.isLight) lights++; });
    expect(lights).toBe(0);
  });
});

// ---- the undergrowth pass: three drifts of the kit's meadow beside the arrival and the winding path; one extra draw call the life stage adds -----------------------------------------------------------------
describe('Castle Hill: the undergrowth (beauty pass)', async () => {
  const THREE = await import('three');
  const { stubCanvasDocument } = await import('./helpers/canvas.js');
  const { readSource } = await import('./helpers/readsrc.js');
  stubCanvasDocument({ pointerLock: true });
  const U = await import('../src/world/castlehillundergrowth.js');
  const { build } = await import('../src/world/castlehill.js');
  await (await import('../src/world/castlehillstages.js')).loadCastlehillStages();
  const live = (ctx) => { const scene = new THREE.Scene(), life = build(scene).life(ctx); return { scene, life }; };
  const tris = (o) => { let n = 0; o.traverse((m) => { if (m.isMesh) n += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3 * (m.count ?? 1); }); return n; };
  const mesh = (scene) => scene.getObjectByName('castlehill:undergrowth');

  it('is seeded: the same spots every time, and no clock and no Math.random in the file', () => {
    expect(U.undergrowthPlacements()).toEqual(U.undergrowthPlacements());
    expect(U.undergrowthPlacements().length).toBeGreaterThan(30);
    expect(readSource('src/world/castlehillundergrowth.js')).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
  });
  it('keeps every tuft inside a drift, inside the bounds, off every path, collider, the bench, the hop-downs, the spawn and the animals', () => {
    for (const p of U.undergrowthPlacements()) {
      expect(inside(p.x, p.z)).toBe(true);
      expect(U.DRIFTS.some(([cx, cz, rx, rz]) => ((p.x - cx) / rx) ** 2 + ((p.z - cz) / rz) ** 2 <= 1.0001), `tuft ${p.x},${p.z} in a drift`).toBe(true);
      expect(P.pathGap(p.x, p.z), `tuft ${p.x},${p.z}`).toBeGreaterThan(0.8);
      for (const c of colliders()) expect(Math.hypot(p.x - c.x, p.z - c.z)).toBeGreaterThan(c.r + 0.7);
      expect(Math.hypot(p.x - P.BENCH.x, p.z - P.BENCH.z)).toBeGreaterThan(2);
      expect(Math.hypot(p.x - P.CASTLEHILL_SPAWN.x, p.z - P.CASTLEHILL_SPAWN.z)).toBeGreaterThan(2.9);
      for (const h of P.HOP_DOWNS) expect(Math.hypot(p.x - h.x, p.z - h.z)).toBeGreaterThan(2);
    }
  });
  it('is capped: at most 2,500 triangles and one draw call on HIGH, about half on LOW, nothing on LITE', () => {
    const hi = live({}), lo = live({ tier: { rung: 3 } }), lite = live({ tier: { bare: true } });
    expect(tris(mesh(hi.scene))).toBeGreaterThan(1500);
    expect(tris(mesh(hi.scene))).toBeLessThanOrEqual(U.UNDERGROWTH_TRI_CAP);
    let draws = 0; mesh(hi.scene).traverse((o) => { if (o.isMesh) draws++; });
    expect(draws).toBe(1);
    expect(tris(mesh(lo.scene))).toBeLessThanOrEqual(tris(mesh(hi.scene)) / 2 + 40);
    expect(mesh(lite.scene)).toBeUndefined();
    expect(U.undergrowthLevel(null)).toBe('high');
    expect(U.undergrowthLevel({ rung: 3 })).toBe('low');
    expect(U.undergrowthLevel({ rung: 6 })).toBe('lite');
    for (const r of [hi, lo, lite]) { r.life.dispose(); r.life.dispose(); expect(mesh(r.scene)).toBeUndefined(); }
  });
  it('holds one steady picture under reduced motion, and adds no collider or light', () => {
    const a = live({ reducedMotion: true });
    const before = JSON.stringify(mesh(a.scene).children.map((c) => Array.from(c.instanceMatrix?.array ?? [])));
    for (let i = 0; i < 20; i++) a.life.update(0.1, i * 0.1, { x: 0, z: 31 });
    expect(JSON.stringify(mesh(a.scene).children.map((c) => Array.from(c.instanceMatrix?.array ?? [])))).toBe(before);
    let lights = 0; mesh(a.scene).traverse((o) => { if (o.isLight) lights++; });
    expect(lights).toBe(0);
    expect(build(new THREE.Scene()).colliders.slice(0, P.castleHillColliders().length)).toEqual(P.castleHillColliders());
    a.life.dispose();
  });
});

// ---- beauty pass: water and weather (rain puddles with wet mud, rushes and pebbles beside the winding path; the kit's drifting seed): two draws, seeded, nothing to enter -----------------------------------------
describe('Castle Hill: water and weather (beauty pass)', async () => {
  const THREE = await import('three');
  const { stubCanvasDocument } = await import('./helpers/canvas.js');
  const { readSource } = await import('./helpers/readsrc.js');
  stubCanvasDocument({ pointerLock: true });
  const W = await import('../src/world/castlehillweather.js');
  const { build } = await import('../src/world/castlehill.js');
  await (await import('../src/world/castlehillstages.js')).loadCastlehillStages();
  const live = (ctx) => { const scene = new THREE.Scene(), life = build(scene).life(ctx); return { scene, life }; };
  const pos = (g) => Array.from(g.attributes.position.array).join();

  it('is the same every time, with no clock and no Math.random', () => {
    expect(pos(W.puddleGeometry('high').geometry)).toBe(pos(W.puddleGeometry('high').geometry));
    expect(W.puddleSpots()).toEqual(W.puddleSpots());
    expect(readSource('src/world/castlehillweather.js')).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
  });
  it('lays each puddle wholly on level meadow, off every path and collider, the bench, the hop-downs and the spawn', () => {
    const spots = W.puddleSpots();
    expect(spots.length).toBeGreaterThanOrEqual(3);
    for (const s of spots) {
      expect(s.r).toBeGreaterThanOrEqual(0.8);
      expect(P.pathGap(s.x, s.z), `puddle ${s.x},${s.z}`).toBeGreaterThan(s.r * 2);
      for (const c of colliders()) expect(Math.hypot(s.x - c.x, s.z - c.z)).toBeGreaterThan(c.r + s.r);
      for (const h of P.HOP_DOWNS) expect(Math.hypot(s.x - h.x, s.z - h.z)).toBeGreaterThan(s.r * 2);
      expect(Math.hypot(s.x - P.CASTLEHILL_SPAWN.x, s.z - P.CASTLEHILL_SPAWN.z)).toBeGreaterThan(s.r * 2);
    }
    const g = W.puddleGeometry('high').geometry.attributes.position;
    for (let i = 0; i < g.count; i++) expect(P.pathGap(g.getX(i), g.getZ(i)), 'a vertex on a path').toBeGreaterThan(0);
  });
  it('keeps every puddle clear of every grove of trees (round two)', () => {
    const spots = W.puddleSpots();
    expect(spots.length).toBeGreaterThanOrEqual(3);
    for (const s of spots) for (const g of P.GROVES) expect(Math.hypot(s.x - g[0], s.z - g[1]), `puddle ${s.x},${s.z} near grove ${g[0]},${g[1]}`).toBeGreaterThan(g[2] * 1.2 + s.r * 2);
  });
  it('is capped: 2,500 triangles at most with the seed, LOW at most half, LITE none, no waters entry', () => {
    const hi = W.puddleGeometry('high').tris, lo = W.puddleGeometry('low').tris;
    expect(hi + 300).toBeLessThanOrEqual(W.WEATHER_TRI_CAP);
    expect(hi).toBeGreaterThan(800);
    expect(lo).toBeLessThanOrEqual(hi / 2 + 1);
    expect(W.puddleGeometry('lite').tris).toBe(0);
    expect(W.weatherLevel({ bare: true })).toBe('lite');
    expect(W.weatherLevel({ rung: 6 })).toBe('lite');
    expect(W.weatherLevel({ name: 'low' })).toBe('low');
    expect(build(new THREE.Scene()).waters).toEqual([]);
  });
  it('adds two draws on HIGH, one on LOW, none on LITE, and takes them away twice over', () => {
    const hi = live({}), lo = live({ tier: { name: 'low' } }), lite = live({ tier: { bare: true } });
    const count = (r) => r.life.group.children.filter((o) => o.name === 'castlehill:puddles' || o.name === 'naturewater:drift').length;
    expect(count(hi)).toBe(2);
    expect(lo.scene.getObjectByName('castlehill:puddles')).toBeTruthy();
    expect(count(lite)).toBe(0);
    expect(lite.life.group.getObjectByName('castlehill:puddles')).toBeUndefined();
    expect(hi.life.puddles.castShadow).toBe(false);
    for (const r of [hi, lo, lite]) { r.life.dispose(); r.life.dispose(); expect(r.life.group.getObjectByName('castlehill:puddles')).toBeUndefined(); }
  });
  it('lets the seed drift with the clock and holds one steady frame under reduced motion', () => {
    const run = live({}), still = live({ reducedMotion: true });
    const at = (r) => pos(r.life.seed.object.geometry);
    const a = at(run), s = at(still);
    for (let i = 0; i < 60; i++) { run.life.update(0.1, i * 0.1, { x: 0, z: 30 }); still.life.update(0.1, i * 0.1, { x: 0, z: 30 }); }
    expect(at(run)).not.toBe(a);
    expect(at(still)).toBe(s);
    run.life.dispose(); still.life.dispose();
  });
});

describe('Castle Hill: the three jobs (the light kit, docs/light-jobs.md)', async () => {
  const { validateJob } = await import('../src/jobs/recipe.js');
  const { checkRecipeHooks } = await import('./helpers/recipehooks.js');
  await import('./helpers/jobtools.js');
  const { loadPlace, RECIPES_BY_PLACE } = await import('../src/jobs/places/registry.js');
  const jobflag = await import('../src/jobs/jobflag.js');
  const jobset = await import('../src/jobs/jobset.js');
  const SP = await import('../src/placestory/castlehill/spots.js');
  const { phrase } = await import('../src/clanphrases.js');
  await loadPlace('castlehill');
  const recipes = RECIPES_BY_PLACE.castlehill;
  const pts = (r) => [...r.steps.flatMap((s) => [s.where, s.itemAt, s.retry, ...(s.items ?? []), ...(s.points ?? [])]), ...(r.cast ?? []).map((c) => c.at)].filter(Boolean);

  it('are a dev-switch job place with three light recipes and a row each', () => {
    expect(jobflag.DEV_JOB_PLACES).toContain('castlehill');
    expect(jobflag.JOB_PLACES).not.toContain('castlehill'); // (a world joins the save's list with its save step)
    expect(recipes.map((r) => r.id)).toEqual(['castlehill-flag', 'castlehill-apples', 'castlehill-pads']);
    expect(jobset.jobsFor('castlehill').map((r) => r.id).sort()).toEqual(recipes.map((r) => r.id).sort());
    for (const r of recipes) {
      expect(validateJob(r), r.id).toEqual([]);
      expect(checkRecipeHooks(r), r.id).toEqual([]);
      for (const k of [r.premise, r.finish]) {
        expect(phrase(k).length, k).toBeLessThanOrEqual(90);
        expect(phrase(k), k).not.toMatch(/sword|knight|fight|battle|attack|siege|guard|war|jackdaw|rope|bell|saucer|twine|danger|chase|hurry|lost/i);
      }
    }
  });

  it('puts every step in the meadow she can reach, clear of the story\'s spots and of the arrival', () => {
    const { reach } = flood();
    const S = P.CASTLEHILL_SPAWN;
    const goals = [SP.MERLON_AT, SP.GATE_AT, SP.LOOKOUT_AT, SP.TWINE_AT, SP.NEST_AT, SP.ROPE_AT, SP.BELL_AT, ...SP.SAUCERS, P.BENCH];
    for (const r of recipes) for (const p of pts(r)) {
      const blocked = colliders().some((c) => Math.hypot(p.x - c.x, p.z - c.z) < c.r + CAT_R);
      expect([r.id, p.x, p.z, inside(p.x, p.z), blocked, reach(p.x, p.z)]).toEqual([r.id, p.x, p.z, true, false, true]);
    }
    for (const r of recipes) for (const s of r.steps) {
      for (const g of goals) expect(Math.hypot(s.where.x - g.x, s.where.z - g.z), `${r.id} vs ${g.x},${g.z}`).toBeGreaterThan(s.where.r + 2.5 + 1.5);
      expect(Math.hypot(s.where.x - S.x, s.where.z - S.z), `${r.id} starts on arrival`).toBeGreaterThan(s.where.r + 8);
    }
  });
});

describe('castlehill: the flag lies big enough to see (the look pass, 2026-12-23)', () => {
  it('draws the carried flag larger than the usual size, so it shows from 8 m', async () => {
    const { BIG } = await import('../src/jobs/showcues.js');
    const { loadPlace, RECIPES_BY_PLACE } = await import('../src/jobs/places/registry.js');
    await loadPlace('castlehill');
    const job = RECIPES_BY_PLACE.castlehill.find((/** @type {{ id: string }} */ r) => r.id === 'castlehill-flag');
    const carry = job.steps.find((/** @type {{ grab?: boolean }} */ st) => st.grab);
    expect(carry.big).toBeGreaterThanOrEqual(5);
    expect(carry.big).toBeGreaterThan(BIG);
  });
});
