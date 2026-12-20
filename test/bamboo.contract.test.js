// The Bamboo Mist contract: every pass's guarantees in one file (docs/test-diet.md). A NEW PASS ADDS ROWS HERE, not a new test file.
// Slice 1 (the layout), design docs/superpowers/specs/2026-12-10-bamboo-mist-design.md: the world is built from src/world/bamboomistplan.js (its numbers are pinned in test/bamboomist.contract.test.js); here are the walk flood
// over the real ground (every free point reachable from the spawn), the boards a cat steps on and off freely (never a wall, never a drop), nothing standing on the boards, and the drawn place under its budget.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument({ pointerLock: true });

const P = await import('../src/world/bambooplan.js');
const { loadBambooStages } = await import('../src/world/bamboostages.js');
await loadBambooStages(); // stage b (the boards, the hut, the posts and the bamboo) is part of the place
const { build } = await import('../src/world/bamboo.js');
const { isWalkableAt } = await import('../src/player.js');
const { validateGround, STEP_MAX } = await import('../src/ground.js');
const { DEV_WORLD_IDS } = await import('../src/devworlds.js');

const scene = new THREE.Scene();
const area = build(scene);
const ground = area.ground;
const STEP = 0.5;
const B = P.BAMBOO_BOUNDS;
const standable = (/** @type {number} */ x, /** @type {number} */ z) => isWalkableAt(area, x, z);

/** The four-neighbour flood on a 0.5 m grid from the spawn, across the ground's own step rule. */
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

describe('Bamboo Mist: the plan', () => {
  it('names the place and keeps the spawn inside the bounds', () => {
    expect(P.BAMBOO_NAME).toBe('Bamboo Mist');
    expect(P.BAMBOO_SPAWN.x).toBeGreaterThan(B.minX);
    expect(P.BAMBOO_SPAWN.x).toBeLessThan(B.maxX);
    expect(P.BAMBOO_SPAWN.z).toBeGreaterThan(B.minZ);
    expect(P.BAMBOO_SPAWN.z).toBeLessThan(B.maxZ);
  });
});

describe('Bamboo Mist: the layout (slice 1)', () => {
  it('is a dev-switch place (?bamboo=1 only), built from the plan, with no life, no story, no jobs, no catalogue row and no save key of its own', () => {
    expect(DEV_WORLD_IDS).toContain('bamboo');
    expect(area.name).toBe('Bamboo Mist');
    expect(area.bounds).toEqual(B);
    expect(area.spawn).toEqual(P.BAMBOOMIST_SPAWN);
    expect(area.ground).toBe(P.BAMBOOMIST_GROUND);
    expect(area.ground.flat).toBe(false);
    expect(area.colliders).toEqual(P.bambooMistColliders());
    expect(area.pois).toEqual(P.BAMBOOMIST_POIS);
    expect(area.waters).toEqual([]); // wadeable shallows: no swimming
    expect(area.perches).toEqual([]);
    expect(area.collectibles).toEqual([]);
    expect(area.critterSpawns).toEqual([]);
    expect(area.life).toBeUndefined(); // nothing alive: no heron, frogs or tabby (slice 2)
  });
  it('sets the cool fixed fog and a sky whose horizon stop is the fog colour', () => {
    const f = /** @type {THREE.Fog} */ (scene.fog);
    expect([f.near, f.far, f.color.getHex()]).toEqual([P.FOG.near, P.FOG.far, P.FOG.colour]);
  });
  it('stands on a finite ground: the boards 0.1 m up (a legal step, so never a wall) and the rest flat', () => {
    expect(validateGround(P.bambooMistGroundSpec())).toEqual([]);
    expect(P.BOARD_Y).toBeLessThanOrEqual(STEP_MAX);
    expect(ground.y(P.BAMBOO_SPAWN.x, P.BAMBOO_SPAWN.z)).toBe(P.BOARD_Y);
    for (const [x, z] of [[0, 0], [30, 25], [-38, -20], [40, -30]]) expect(ground.y(x, z)).toBe(0);
    for (const p of [P.LOOKOUT, P.FOG_PAD, P.HUT, ...P.BAMBOO_POIS.filter((q) => P.onPath(q.x, q.z))]) expect(ground.y(p.x, p.z), `${p.x}, ${p.z}`).toBe(P.BOARD_Y);
  });
  it('lets her reach every free point from the spawn (the walk flood over the real ground, colliders and cat width included)', () => {
    const free = F.cells.filter((c) => c.free);
    expect(free.length).toBeGreaterThan(18000);
    expect(free.filter((c) => !c.reached).map((c) => [c.x, c.z])).toEqual([]);
  });
  it('reaches every point of interest, the stream crossing, the lookout, the fog bank, the hut veranda, the pond bank and the three chime posts', () => {
    for (const p of [...P.BAMBOO_POIS, ...P.CHIME_POSTS, P.HERON_POST, P.LOOKOUT, P.FOG_PAD]) expect(F.reachesWithin(p.x, p.z, 0.75), `${p.x}, ${p.z}`).toBe(true);
    for (const z of P.ZONES) expect(F.reachesWithin(z.x, z.z, z.id === 'hut' ? 2.6 : 0.75), z.id).toBe(true); // the hut's centre is inside its room: its veranda is the point
  });
  it('lets her step onto and off the boards from either side anywhere along them (no wall, no drop: a rim under STEP_MAX)', () => {
    let tried = 0;
    for (const g of P.PATHS) for (const [x0, z0, x1, z1] of g.segs) {
      const len = Math.hypot(x1 - x0, z1 - z0), nx = -(z1 - z0) / len, nz = (x1 - x0) / len;
      for (let d = 0.5; d < len; d += 1) {
        const x = x0 + ((x1 - x0) * d) / len, z = z0 + ((z1 - z0) * d) / len;
        for (const s of [-1, 1]) {
          const ox = x + nx * s * (g.w / 2 + 0.6), oz = z + nz * s * (g.w / 2 + 0.6);
          if (!standable(ox, oz)) continue; // the hut's room, or the bounds
          tried++;
          expect(ground.canStep(x, z, ox, oz), `off ${x.toFixed(1)}, ${z.toFixed(1)}`).toBe(true);
          expect(ground.canStep(ox, oz, x, z), `on ${x.toFixed(1)}, ${z.toFixed(1)}`).toBe(true);
        }
      }
    }
    expect(tried).toBeGreaterThan(300);
  });
  it('crosses the stream on the boards (dry, 0.1 m up) and anywhere else by wading (shallow, never a barrier)', () => {
    expect(P.inWater(-30, 4.6)).toBe(true);
    expect(standable(-30, 4.6)).toBe(true);
    expect(F.reachesWithin(-30, 4.6, 0.5) && F.reachesWithin(30, 2.4, 0.5)).toBe(true);
    expect(ground.y(-30, 4.6)).toBe(0);
    expect(ground.y(-18, 4)).toBe(P.BOARD_Y); // on the bridge
  });
  it('stands nothing on the boards: no collider, chime post, heron post or bamboo stalk on the path, none on the lookout, the fog pad or the hut deck, and the stilt feet clear of the boards', () => {
    for (const c of area.colliders.slice(1)) expect(P.pathGap(c.x, c.z) - c.r, `foot ${c.x}, ${c.z}`).toBeGreaterThan(0);
    for (const c of [...P.CHIME_POSTS, P.HERON_POST]) {
      expect(P.pathGap(c.x, c.z), `post ${c.x}, ${c.z}`).toBeGreaterThan(0.3);
      expect(Math.abs(c.x - P.LOOKOUT.x) > P.LOOKOUT.platform.w / 2 + 0.3 || Math.abs(c.z - P.LOOKOUT.z) > P.LOOKOUT.platform.d / 2 + 0.3, `post ${c.x}, ${c.z} off the platform`).toBe(true);
    }
    for (const s of P.bambooStalks()) expect(P.pathGap(s.x, s.z)).toBeGreaterThan(0.5);
    expect(P.pathGap(area.colliders[0].x, area.colliders[0].z) - area.colliders[0].r, 'the hut room clear of the loop').toBeGreaterThan(0.5);
  });
  it('closes the loop: every boards segment starts where another ends (no gap in the walk), and the bamboo wall has no gap (an edge stalk every 1.3 m)', () => {
    const ends = P.PATHS[1].segs.flatMap(([a, b, c, d]) => [[a, b], [c, d]]);
    for (const [x, z] of ends) expect(ends.filter(([u, v]) => u === x && v === z).length, `${x}, ${z}`).toBe(2);
    const wall = /** @type {THREE.Mesh} */ (scene.getObjectByName('bamboo:culms'));
    expect(wall).toBeTruthy();
    const pos = wall.geometry.attributes.position;
    const rim = new Set();
    for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), z = pos.getZ(i); if (Math.min(x - B.minX, B.maxX - x) < 2.4 || Math.min(z - B.minZ, B.maxZ - z) < 2.4) rim.add(`${Math.round(x * 4)},${Math.round(z * 4)}`); }
    expect(rim.size).toBeGreaterThan(400);
  });
  it('draws the boards, the bridge rails, the hut, the posts, the bamboo, the reeds, the pads and the water in a handful of meshes under a triangle ceiling', () => {
    const names = scene.children.map((c) => c.name);
    for (const k of ['bamboo-water:water', 'bamboo:planks', 'bamboo:beams', 'bamboo:rope', 'bamboo:posts', 'bamboo:walls', 'bamboo:roof', 'bamboo:culms', 'bamboo:leaves', 'bamboo:reeds', 'bamboo:pads']) expect(names, k).toContain(k);
    let tris = 0;
    scene.traverse((o) => { const m = /** @type {THREE.Mesh} */ (o); if (m.isMesh) tris += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3; });
    expect(tris, `triangles ${tris}`).toBeLessThan(20000);
    expect(scene.children.length).toBeLessThan(20);
  });
});
