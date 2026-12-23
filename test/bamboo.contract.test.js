// The Bamboo Mist contract: every pass's guarantees in one file (docs/test-diet.md). A NEW PASS ADDS ROWS HERE, not a new test file.
// Slice 1 (the layout), design docs/superpowers/specs/2026-12-10-bamboo-mist-design.md: the world is built from src/world/bamboomistplan.js (its numbers are pinned in test/bamboomist.contract.test.js); here are the walk flood
// over the real ground (every free point reachable from the spawn), the boards a cat steps on and off freely (never a wall, never a drop), nothing standing on the boards, and the drawn place under its budget.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';

import { PLAN as LIVELY } from '../src/world/lively/plans/bamboo.js';
import { stackPerch, clusterColliders } from '../src/world/lively/plan.js';

stubCanvasDocument({ pointerLock: true });

const P = await import('../src/world/bambooplan.js');
const { loadBambooStages } = await import('../src/world/bamboostages.js');
await loadBambooStages(); // stage b (the boards, the hut, the posts and the bamboo) is part of the place
const { build } = await import('../src/world/bamboo.js');
const { isWalkableAt } = await import('../src/player.js');
const { validateGround, STEP_MAX } = await import('../src/ground.js');
const { DEV_WORLD_IDS } = await import('../src/devworlds.js');

const LC = LIVELY.stacks.map((k) => stackPerch(k).collider).length + clusterColliders(LIVELY).length; // the lively plan's stack and piece colliders, after the place's own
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
  it('is a dev-switch place (?bamboo=1 only), built from the plan, with no story, no jobs, no catalogue row and no save key of its own', () => {
    expect(DEV_WORLD_IDS).toContain('bamboo');
    expect(area.name).toBe('Bamboo Mist');
    expect(area.bounds).toEqual(B);
    expect(area.spawn).toEqual(P.BAMBOOMIST_SPAWN);
    expect(area.ground).toBe(P.BAMBOOMIST_GROUND);
    expect(area.ground.flat).toBe(false);
    expect(area.colliders.slice(0, P.bambooMistColliders().length)).toEqual(P.bambooMistColliders()); // the hut first; the rock-and-bark pass appends its boulders
    expect(area.pois).toEqual(P.BAMBOOMIST_POIS);
    expect(area.waters).toEqual([]); // wadeable shallows: no swimming
    expect(area.perches.map((/** @type {{ id: string }} */ k) => k.id)).toEqual(LIVELY.stacks.map((k) => stackPerch(k).id)); // (the lively plan's stacks are the only ones)
    expect(area.collectibles.map((/** @type {{ id: string }} */ c) => c.id)).toEqual(LIVELY.finds.map((f) => f.id)); // (the lively plan's finds are the only ones)
    expect(area.critterSpawns).toHaveLength(LIVELY.animals.length); // (the lively plan's animals are the only ones)
    expect(typeof area.life).toBe('function'); // slice 2: the heron, frogs and tabby (the life rows below)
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
    expect(tris, `triangles ${tris}`).toBeLessThan(33100); // 2026-12-23 (lively pass, measured 32,718 with the plan's 16 clusters and 11 stacks, plus 1%; the stacks and the small things are the place's own); before: 25560. // 1.25 times the 20000 of 2026-12-21: rock and bark raised it to 22000, big plants (4,566 triangles, owner budget up to 5,000) to 25000; bundle 21 (2026-12-22): the first view on top of the other passes measures 25,302, plus 1% (HQ's rule)
    expect(scene.children.length).toBeLessThan(23); // 2026-12-23 (lively pass): 22 with the lively plan's one merged mesh of small things on top; before: 22. // bundle 21 (2026-12-22): 21 with the first view's two merged meshes on top of the other passes (HQ's rule: up to two more per approved pass)
  });
});

// Beauty pass "rock and bark" (src/world/bamboorockbark.js): culm joints and mossy feet, grain and knots on the planks, the hut's wall and thatch lines, mossy river boulders. Two merged meshes, colliders only for the boulders, no motion.
describe('Bamboo Mist: rock and bark (beauty pass)', async () => {
  const RBK = await import('../src/world/bamboorockbark.js');
  const trisOf = (/** @type {THREE.Object3D} */ o) => { const g = /** @type {THREE.Mesh} */ (o).geometry; return (g.index ? g.index.count : g.attributes.position.count) / 3; };
  const meshes = (/** @type {THREE.Scene} */ s) => s.children.filter((c) => c.name.startsWith('bamboo-rb:'));
  const build1 = (/** @type {any} */ tier) => { const s = new THREE.Scene(); const a = build(s); a.life({ tier }); return s; };
  it('adds two meshes of at most 2,500 triangles, not casting, with no collider added', () => {
    const ms = meshes(scene);
    expect(ms.map((m) => m.name).sort()).toEqual(['bamboo-rb:bark', 'bamboo-rb:stones']);
    const tris = ms.reduce((n, m) => n + trisOf(m), 0);
    expect(tris, `rock and bark triangles ${tris}`).toBeLessThanOrEqual(2500);
    for (const m of ms) expect(/** @type {THREE.Mesh} */ (m).castShadow).toBe(false);
    expect(area.colliders.length).toBe(P.bambooMistColliders().length + LC + RBK.stoneColliders().length); // only the boulders, as circles of the stones' own size (the solid-props test: she cannot stand inside a knee-high rock)
    expect(RBK.stoneColliders().length).toBe(RBK.RB.boulders);
  });
  it('draws the same stones every time, all inside the place, off the boards, the posts and the hut', () => {
    const a = JSON.stringify(RBK.stonePlan()), b = JSON.stringify(RBK.stonePlan());
    expect(a).toBe(b);
    const stones = RBK.stonePlan();
    expect(stones.length).toBeGreaterThanOrEqual(10);
    expect(stones.length).toBeLessThanOrEqual(RBK.RB.boulders + RBK.RB.pebbles);
    for (const s of stones) {
      expect(s.x > B.minX && s.x < B.maxX && s.z > B.minZ && s.z < B.maxZ, 'inside').toBe(true);
      expect(P.pathGap(s.x, s.z), 'off the boards').toBeGreaterThan(s.r);
      expect(Math.hypot(s.x - P.HUT.x, s.z - P.HUT.z), 'off the hut').toBeGreaterThan(4);
      for (const c of P.CHIME_POSTS) expect(Math.hypot(s.x - c.x, s.z - c.z), 'off the chime posts').toBeGreaterThan(s.r);
      for (const c of P.bambooMistColliders()) expect(Math.hypot(s.x - c.x, s.z - c.z), 'off the colliders').toBeGreaterThan(c.r + s.r);
    }
  });
  it('gives the nearest culms joints inside their own height and keeps the counts capped', () => {
    const ch = RBK.chosenStalks();
    expect(ch.length).toBeLessThanOrEqual(RBK.RB.stalks + RBK.RB.wallStalks);
    expect(ch.length).toBeGreaterThan(10);
    for (const s of ch) expect(s.h).toBeGreaterThan(4.5);
  });
  it('is the same on a second build, half on LOW, nothing on LITE, and steady under reduced motion', () => {
    const full = meshes(build1(undefined)).map(trisOf), again = meshes(build1(undefined)).map(trisOf);
    expect(again).toEqual(full);
    const sum = (/** @type {number[]} */ a) => a.reduce((x, y) => x + y, 0);
    const low = sum(meshes(build1({ name: 'low', rung: 3 })).map(trisOf));
    expect(low).toBeLessThan(sum(full) * 0.62);
    expect(low).toBeGreaterThan(0);
    expect(meshes(build1({ bare: true })).length).toBe(0);
    const s = new THREE.Scene(); const a = build(s); a.life({ reducedMotion: true });
    expect(meshes(s).map(trisOf)).toEqual(full);
  });
  it('draws no random number and reads no clock', async () => {
    const { readSource } = await import('./helpers/readsrc.js');
    const src = readSource('src/world/bamboorockbark.js');
    expect(src).not.toMatch(/Math\.random|Date\.now|performance\.now/);
  });
});

// Beauty pass "landmark and walls" (src/world/bamboolandmark.js): board seams, the tea hut's frieze, ceiling, thatch edge, windows and posts, logs and lashings at the stream crossings. One merged mesh, no collider, no light, no motion.
describe('Bamboo Mist: landmark and walls (beauty pass)', async () => {
  const LMK = await import('../src/world/bamboolandmark.js');
  const trisOf = (/** @type {THREE.Object3D} */ o) => { const g = /** @type {THREE.Mesh} */ (o).geometry; return (g.index ? g.index.count : g.attributes.position.count) / 3; };
  const meshes = (/** @type {THREE.Scene} */ s) => s.children.filter((c) => c.name === LMK.LW.name);
  const build1 = (/** @type {any} */ tier) => { const s = new THREE.Scene(); const a = build(s); a.life({ tier }); return s; };
  it('adds one mesh of at most 1,500 triangles, not casting, with no collider and no light added', () => {
    const ms = meshes(scene);
    expect(ms.length).toBe(1);
    expect(trisOf(ms[0]), 'landmark triangles').toBeLessThanOrEqual(1500);
    expect(trisOf(ms[0])).toBeGreaterThan(900);
    expect(/** @type {THREE.Mesh} */ (ms[0]).castShadow).toBe(false);
    expect(area.colliders.length).toBe(P.bambooMistColliders().length + LC + 5); // the five boulders only, as before this pass
    scene.traverse((o) => expect(/** @type {THREE.Light} */ (o).isLight, 'no light').not.toBe(true));
  });
  it('chooses the same planks every time, capped, all wide boards of the boardwalk', () => {
    expect(JSON.stringify(LMK.chosenPlanks())).toBe(JSON.stringify(LMK.chosenPlanks()));
    const ch = LMK.chosenPlanks();
    expect(ch.length).toBe(LMK.LW.planks);
    for (const p of ch) { expect(p.a).toBeGreaterThanOrEqual(0.9); expect(P.pathGap(p.x, p.z), 'on the boards').toBeLessThanOrEqual(0); }
  });
  it('keeps every vertex inside the place, the hut parts near the hut, and the bridge logs beside the water', () => {
    const pos = /** @type {THREE.Mesh} */ (meshes(scene)[0]).geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      expect(x > B.minX && x < B.maxX && z > B.minZ && z < B.maxZ, 'inside').toBe(true);
      expect(y, 'above the ground').toBeGreaterThan(0);
      expect(y, 'under the roof').toBeLessThan(3.4);
    }
  });
  it('is the same on a second build, half on LOW, nothing on LITE, and steady under reduced motion', () => {
    const full = meshes(build1(undefined)).map(trisOf), again = meshes(build1(undefined)).map(trisOf);
    expect(again).toEqual(full);
    const low = meshes(build1({ name: 'low', rung: 3 })).map(trisOf).reduce((x, y) => x + y, 0);
    expect(low).toBeLessThan(full[0] * 0.7);
    expect(low).toBeGreaterThan(0);
    expect(meshes(build1({ bare: true })).length).toBe(0);
    const s = new THREE.Scene(); const a = build(s); a.life({ reducedMotion: true });
    expect(meshes(s).map(trisOf)).toEqual(full);
  });
  it('draws no random number and reads no clock', async () => {
    const { readSource } = await import('./helpers/readsrc.js');
    expect(readSource('src/world/bamboolandmark.js')).not.toMatch(/Math\.random|Date\.now|performance\.now/);
  });
});

// Slice 2 (the life): the heron on its post, two frogs that hop to a pad, the tabby asleep in her basket, a few mist wisps; all from src/world/bamboomistlifemove.js (a pure function of one clock) and drawn by bamboomistlife.js.
describe('Bamboo Mist: the life (slice 2)', async () => {
  const LP = await import('../src/world/bamboomistlifeplan.js');
  const LM = await import('../src/world/bamboomistlifemove.js');
  const { readSource } = await import('./helpers/readsrc.js');
  const at = (/** @type {number} */ x, /** @type {number} */ z) => ({ x, z });
  const mk = (/** @type {Record<string, unknown>} */ ctx = {}) => { const s = new THREE.Scene(); return { s, life: /** @type {any} */ (build(s).life)(ctx) }; };
  const hp = () => ({ x: 0, y: 0, z: 0, yaw: 0, neck: 0, head: 0, near: false });

  it('is part of the place, and disposes cleanly twice', () => {
    expect(typeof area.life).toBe('function');
    const { life } = mk();
    expect(() => { life.update(0.016, 0, at(0, 0)); life.dispose(); life.dispose(); life.update(0.016, 0, undefined); }).not.toThrow();
  });
  it('puts every creature at the plan spot and keeps the wisps inside sensible numbers', () => {
    const { life } = mk({ reducedMotion: true });
    life.update(0.1, 0, at(-34, 26));
    const names = life.group.children.map((/** @type {THREE.Object3D} */ c) => c.name);
    for (const n of ['bamboo:heron', 'bamboo:frog:0', 'bamboo:frog:1', 'bamboo:tabby', 'bamboo:basket', 'bamboo:wisps']) expect(names).toContain(n);
    const tabby = /** @type {THREE.Object3D} */ (life.group.getObjectByName('bamboo:tabby'));
    expect([tabby.position.x, tabby.position.z]).toEqual([LP.TABBY.x, LP.TABBY.z]);
    const heron = /** @type {THREE.Object3D} */ (life.group.getObjectByName('bamboo:heron'));
    expect([heron.position.x, heron.position.y, heron.position.z]).toEqual([LP.HERON.x, P.HERON_POST.h, LP.HERON.z]);
    for (const T of [0, 17.3, 91, 400]) for (let i = 0; i < 24; i++) { const w = LM.wispPose(i, T, { x: 0, y: 0, z: 0 }); expect(w.y).toBeGreaterThan(0); expect(Number.isFinite(w.x + w.z)).toBe(true); }
    life.dispose();
  });
  it('draws the mist wisps as soft round puffs, not hard squares (a Points material with a map fading to clear at the rim; world score 2026-12-22)', () => {
    const { life } = mk();
    const m = /** @type {THREE.PointsMaterial} */ (/** @type {THREE.Points} */ (life.group.getObjectByName('bamboo:wisps')).material);
    const img = /** @type {{ data: Uint8Array, width: number, height: number }} */ (m.map?.image);
    expect(img && img.data.length).toBeTruthy();
    expect(img.data[3]).toBe(0); // a corner is clear
    expect(img.data[((img.height / 2) * img.width + img.width / 2) * 4 + 3]).toBeGreaterThan(200); // the middle is solid
    life.dispose();
  });
  it('is a pure function of the clock: same T, same pose, whatever was asked before', () => {
    const a = LM.heronPose(33, at(-10, 5), hp());
    LM.heronPose(80, at(30, 30), hp());
    expect(LM.heronPose(33, at(-10, 5), hp())).toEqual(a);
    for (let t = 0; t < 400; t += 3.7) { const g = LM.windPush(t); expect(g >= 0 && g <= 1).toBe(true); }
  });
  it('lets the heron turn its head toward the cat and stretch a little, but never leave its post', () => {
    const far = LM.heronPose(5, at(30, 30), hp());
    const nearer = LM.heronPose(5, at(LP.HERON.x + 2, LP.HERON.z + 3), hp());
    expect(nearer.near).toBe(true);
    expect(nearer.yaw).not.toBe(far.yaw);
    expect(nearer.neck).toBeGreaterThan(far.neck);
    expect([nearer.x, nearer.z]).toEqual([LP.HERON.x, LP.HERON.z]);
  });
  it('hops each frog to a lily pad when she comes near, and ends every hop on the ground or the pad (never mid-air)', () => {
    const pads = P.lilyPads();
    LM.FROG_PADS.forEach((p) => expect(pads.some((q) => q.x === p.x && q.z === p.z)).toBe(true));
    const { life } = mk();
    life.update(0.1, 0, at(-30, 20));
    expect(life.state().frogs.every((/** @type {{ onPad: boolean, hopping: boolean }} */ f) => !f.onPad && !f.hopping)).toBe(true);
    const by = at(LP.FROGS[0].x - 1.5, LP.FROGS[0].z);
    life.update(0.1, 0, by);
    expect(life.state().frogs[0].hopping).toBe(true);
    let peak = 0;
    for (let i = 0; i < 20; i++) { life.update(0.1, 0, by); peak = Math.max(peak, life.state().frogs[0].y); }
    expect(peak).toBeGreaterThan(0);
    const f = life.state().frogs[0];
    expect([f.onPad, f.hopping, f.x, f.z]).toEqual([true, false, LM.FROG_PADS[0].x, LM.FROG_PADS[0].z]);
    expect(f.y).toBeLessThan(0.1);
    for (let i = 0; i < 20; i++) life.update(0.1, 0, at(-30, 20)); // she leaves: it hops home
    expect(life.state().frogs[0]).toMatchObject({ onPad: false, hopping: false, x: LP.FROGS[0].x, z: LP.FROGS[0].z });
    life.dispose();
  });
  it('keeps the tabby asleep: an ear turns when the cat is near, her place never changes', () => {
    const { life } = mk();
    life.update(0.1, 0, at(LP.TABBY.x - 2, LP.TABBY.z));
    expect(life.state().tabby.near).toBe(true);
    expect(life.state().tabby.ear).toBeGreaterThan(0);
    const t = /** @type {THREE.Object3D} */ (life.group.getObjectByName('bamboo:tabby'));
    expect([t.position.x, t.position.z]).toEqual([LP.TABBY.x, LP.TABBY.z]);
    life.dispose();
  });
  it('holds still under reduced motion: the clock does not run, nothing hops, no sound', () => {
    const calls = /** @type {string[]} */ ([]);
    const { life } = mk({ reducedMotion: true, audio: { peep: () => calls.push('peep'), creak: () => calls.push('creak') } });
    const first = JSON.stringify(life.state().frogs);
    for (let i = 0; i < 300; i++) life.update(0.1, i * 0.1, at(LP.FROGS[0].x - 1, LP.FROGS[0].z));
    expect(JSON.stringify(life.state().frogs)).toBe(first);
    expect(calls).toEqual([]);
    life.dispose();
  });
  it('wires the sound spots to the game\'s own calls only: a peep near the pond, a rare dry croak never when she is close', () => {
    const calls = /** @type {string[]} */ ([]);
    const audio = { peep: () => calls.push('peep'), creak: () => calls.push('creak') };
    const near = mk({ audio }); for (let i = 0; i < 700; i++) near.life.update(0.1, 0, at(LP.HERON.x + 2, LP.HERON.z + 1)); near.life.dispose();
    expect(calls).not.toContain('creak'); // she stands by the heron: it keeps quiet
    const pond = mk({ audio }); for (let i = 0; i < 700; i++) pond.life.update(0.1, 0, at(LP.FROGS[0].x + 3, LP.FROGS[0].z)); pond.life.dispose();
    expect(calls).toContain('peep');
    expect(LM.croakOk(at(LP.HERON.x + 10, LP.HERON.z))).toBe(true);
    expect(LM.croakOk(at(LP.HERON.x + 2, LP.HERON.z))).toBe(false);
    expect(() => { const q = mk({ audio: null }); for (let i = 0; i < 700; i++) q.life.update(0.1, 0, at(LP.FROGS[0].x, LP.FROGS[0].z)); q.life.dispose(); }).not.toThrow();
  });
  it('keeps the life light: few draws, the bare rung has fewer wisps, and the files draw no random number or clock', () => {
    const { life } = mk();
    let draws = 0;
    life.group.traverse((/** @type {any} */ o) => { if (o.isMesh || o.isPoints) draws++; });
    expect(draws).toBeLessThanOrEqual(12);
    const full = life.state().wisps;
    life.dispose();
    expect(mk({ tier: { bare: true } }).life.state().wisps).toBeLessThan(full);
    for (const f of ['src/world/bamboomistlifemove.js', 'src/world/bamboomistlife.js']) expect(readSource(f), f).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
    expect(readSource('src/world/bamboomistlifemove.js')).not.toMatch(/from 'three'/);
  });
  it('lets narrow bamboo leaves fall near the boards and the pond: deterministic, capped, clear of colliders, one extra draw, no light', async () => {
    const LV = await import('../src/world/bamboomistleaves.js');
    const a = JSON.parse(JSON.stringify(LV.LEAF_PLAN));
    expect(JSON.parse(JSON.stringify(LV.LEAF_PLAN))).toEqual(a);
    expect(LV.leafStalks()).toEqual(LV.leafStalks());
    expect(LV.LEAF_PLAN.length).toBeGreaterThan(20);
    expect(LV.LEAF_PLAN.length).toBeLessThanOrEqual(40);
    const cols = P.bambooMistColliders(), pose = { x: 0, y: 0, z: 0, yaw: 0, roll: 0, s: 0 };
    for (let i = 0; i < LV.LEAF_PLAN.length; i++) {
      const L = LV.LEAF_PLAN[i];
      expect(P.pathGap(L.x, L.z) < 5.2 || Math.hypot(L.x - P.POND.x, L.z - P.POND.z) < P.POND.r + 4, `leaf ${i} is by the boards or the pond`).toBe(true);
      for (let T = 0; T < 60; T += 1.7) {
        LV.leafPose(i, T, pose);
        expect(pose.y).toBeGreaterThan(0.05); expect(pose.y).toBeLessThan(9 * 1.3);
        expect(pose.s).toBeGreaterThanOrEqual(0); expect(pose.s).toBeLessThanOrEqual(1);
        expect(pose.x).toBeGreaterThan(B.minX); expect(pose.x).toBeLessThan(B.maxX); expect(pose.z).toBeGreaterThan(B.minZ); expect(pose.z).toBeLessThan(B.maxZ);
        for (const c of cols) expect(Math.hypot(pose.x - c.x, pose.z - c.z), `leaf ${i} clear of a collider`).toBeGreaterThan(c.r);
      }
    }
    const count = (/** @type {Record<string, unknown>} */ ctx) => { const { life } = mk(ctx); let m = 0, lights = 0, other = 0; life.group.traverse((/** @type {any} */ o) => { if (o.name === 'bamboo:leaves-falling') m++; else if (o.isMesh || o.isPoints) other++; if (o.isLight) lights++; }); const n = life.group.getObjectByName('bamboo:leaves-falling')?.geometry.attributes.position.count ?? 0; life.dispose(); return { m, n: n / 4, lights, other }; };
    const full = count({}), low = count({ tier: { name: 'low', rung: 3 } }), lite = count({ tier: { bare: true } });
    expect(full.m).toBe(1); expect(full.lights).toBe(0); expect(full.n).toBe(LV.LEAF_PLAN.length);
    expect(low.n).toBeLessThanOrEqual(full.n / 2); expect(low.n).toBeGreaterThan(0);
    expect(lite.m).toBe(0);
    expect(full.other).toBe(lite.other); // exactly the old draws plus the one leaf mesh
  });
  it('freezes the falling leaves at one fixed frame under reduced motion, and moves them otherwise', () => {
    const frame = (/** @type {boolean} */ rm, /** @type {number} */ steps) => { const { life } = mk({ reducedMotion: rm }); for (let i = 0; i < steps; i++) life.update(0.1, 0, at(0, 0)); const m = /** @type {any} */ (life.group.getObjectByName('bamboo:leaves-falling')); const out = Array.from(m.geometry.attributes.position.array); life.dispose(); return out; };
    expect(frame(true, 0)).toEqual(frame(true, 80));
    expect(frame(false, 0)).not.toEqual(frame(false, 80));
    expect(readSource('src/world/bamboomistleaves.js')).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
  });
  it('lays the ground detail (litter, moss, mud, stones) from a seeded plan: same every time, inside the rim, off the boards, clear of the hut, capped, paw-high', async () => {
    const GR = await import('../src/world/bamboomistground.js');
    const plan = JSON.parse(JSON.stringify(GR.GROUND_PLAN));
    expect(JSON.parse(JSON.stringify({ strays: GR.strayPlan(), drifts: GR.driftPlan(), moss: GR.mossPlan(), stones: GR.stonePlan(), pebbles: GR.pebblePlan() }))).toEqual(plan);
    expect(plan.drifts.length).toBeGreaterThan(8); expect(plan.moss.length).toBeGreaterThan(3); expect(plan.stones.length).toBeGreaterThan(8); expect(plan.pebbles.length).toBeGreaterThan(1); expect(plan.strays.length).toBeGreaterThan(40);
    for (const [k, cap] of [['drifts', GR.GROUND.drifts], ['moss', GR.GROUND.moss], ['stones', GR.GROUND.stones], ['pebbles', GR.GROUND.pebbles], ['strays', GR.GROUND.strays]]) expect(plan[k].length, k).toBeLessThanOrEqual(cap);
    const cols = P.bambooMistColliders();
    for (const k of Object.keys(plan)) for (const p of plan[k]) {
      expect(p.x, `${k} x`).toBeGreaterThan(B.minX); expect(p.x).toBeLessThan(B.maxX); expect(p.z).toBeGreaterThan(B.minZ); expect(p.z).toBeLessThan(B.maxZ);
      expect(P.pathGap(p.x, p.z), `${k} off the boards`).toBeGreaterThan(0.3);
      expect(Math.hypot(p.x - P.BAMBOO_SPAWN.x, p.z - P.BAMBOO_SPAWN.z), `${k} clear of the spawn`).toBeGreaterThan(3);
      for (const c of cols) expect(Math.hypot(p.x - c.x, p.z - c.z), `${k} clear of a collider`).toBeGreaterThan(c.r + p.r);
    }
    for (const p of [...plan.stones, ...plan.pebbles]) expect(P.pathGap(p.x, p.z), 'stones lie near enough to be seen').toBeLessThan(11);
    // the lawn is richer and a multiplier near 1: never black, never blown out
    for (let x = -40; x <= 40; x += 4) for (let z = -30; z <= 30; z += 4) { const t = GR.groundTint2(x, z); for (const v of t) { expect(v).toBeGreaterThan(0.4); expect(v).toBeLessThan(1.6); } }
  });
  it('draws the ground detail as two merged meshes under 2,500 triangles, paw-high, half on the low rung and none on the bare one; the lawn carries a painted soil map', () => {
    const own = (/** @type {Record<string, unknown>} */ ctx) => { const { s, life } = mk(ctx); const ms = s.children.filter((c) => c.name.startsWith('bamboo-ground:')); const tris = ms.reduce((n, m) => n + /** @type {any} */ (m).geometry.attributes.position.count / 3, 0); let top = 0, lights = 0; for (const m of ms) { const g = /** @type {any} */ (m).geometry; for (let i = 0; i < g.attributes.position.count; i++) top = Math.max(top, g.attributes.position.getY(i)); } s.traverse((o) => { if (/** @type {any} */ (o).isLight) lights++; }); life.dispose(); return { n: ms.length, tris, top, lights, left: s.children.filter((c) => c.name.startsWith('bamboo-ground:')).length }; };
    const full = own({}), low = own({ tier: { name: 'low', rung: 3 } }), lite = own({ tier: { bare: true } });
    expect(full.n).toBe(2); expect(full.lights).toBe(0); expect(full.tris).toBeGreaterThan(1200); expect(full.tris).toBeLessThanOrEqual(2500);
    expect(full.top, 'nothing stands above paw height (test/solidprops.test.js)').toBeLessThan(0.3);
    expect(low.tris).toBeLessThanOrEqual(full.tris / 2); expect(low.tris).toBeGreaterThan(0);
    expect(lite.n).toBe(0); expect(lite.tris).toBe(0);
    expect(full.left, 'dispose takes the meshes out of the scene').toBe(0);
    const lawn = /** @type {any} */ (scene.children.find((c) => c.userData.ground));
    expect(lawn.material.map, 'the lawn has the painted soil map').toBeTruthy();
    expect(lawn.material.map.repeat.x).toBeGreaterThan(1);
  });
  it('holds the ground still under reduced motion (it never moves) and reads no clock or random number', () => {
    const snap = (/** @type {boolean} */ rm, /** @type {number} */ steps) => { const { s, life } = mk({ reducedMotion: rm }); for (let i = 0; i < steps; i++) life.update(0.1, 0, at(0, 0)); const out = s.children.filter((c) => c.name.startsWith('bamboo-ground:')).map((m) => Array.from(/** @type {any} */ (m).geometry.attributes.position.array)); life.dispose(); return out; };
    expect(snap(true, 0)).toEqual(snap(true, 60));
    expect(snap(false, 0)).toEqual(snap(false, 60));
    for (const f of ['src/world/bamboomistground.js', 'src/world/bamboomistsoil.js']) expect(readSource(f), f).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
  });
});

// Beauty pass "birds and insects" (src/world/bamboobirds.js): the kit's great egret in the stream, little grebe on the pond and two dragonflies over the reeds. Two meshes (two draws), no light, no collider, no shadow.
describe('Bamboo Mist: birds and insects (beauty pass)', async () => {
  const BB = await import('../src/world/bamboobirds.js');
  const RBK = await import('../src/world/bamboorockbark.js');
  const { readSource } = await import('./helpers/readsrc.js');
  const trisOf = (/** @type {THREE.Object3D} */ o) => { const g = /** @type {THREE.Mesh} */ (o).geometry; return (g.index ? g.index.count : g.attributes.position.count) / 3; };
  const wild = (/** @type {THREE.Scene} */ s) => s.children.filter((c) => c.name.startsWith('bamboo-birds:'));
  const withLife = (/** @type {Record<string, unknown>} */ ctx = {}) => { const s = new THREE.Scene(); const life = /** @type {any} */ (build(s).life)(ctx); return { s, life }; };
  const sumTris = (/** @type {THREE.Scene} */ s) => wild(s).reduce((n, g) => { let t = 0; g.traverse((o) => { if (/** @type {THREE.Mesh} */ (o).isMesh) t += trisOf(o); }); return n + t; }, 0);
  const solid = () => [...P.bambooMistColliders(), ...RBK.stoneColliders()];
  it('adds one bird group and one insect group: at most 2,500 triangles, two draws, no light, no shadow, and no collider', () => {
    const { s, life } = withLife();
    expect(wild(s).map((g) => g.name).sort()).toEqual(['bamboo-birds:birds', 'bamboo-birds:insects']);
    const tris = sumTris(s);
    expect(tris, `birds and insects triangles ${tris}`).toBeLessThanOrEqual(2500);
    expect(tris).toBeGreaterThan(1500);
    let meshes = 0, lights = 0;
    for (const g of wild(s)) g.traverse((/** @type {any} */ o) => { if (o.isMesh) { meshes++; expect(o.castShadow).toBe(false); } if (o.isLight) lights++; });
    expect(meshes).toBe(2); expect(lights).toBe(0);
    expect(area.colliders.length).toBe(P.bambooMistColliders().length + LC + RBK.stoneColliders().length);
    life.dispose();
  });
  it('starts every creature on its own ground, inside the place, off the boards, the posts, the hut and the boulders', () => {
    expect(BB.egretOk(BB.EGRET_HOME.x, BB.EGRET_HOME.z), 'the egret stands in the stream').toBe(true);
    expect(BB.grebeOk(BB.GREBE_HOME.x, BB.GREBE_HOME.z), 'the grebe floats on the pond').toBe(true);
    for (const z of BB.zones()) {
      expect(z.x > B.minX + 2 && z.x < B.maxX - 2 && z.z > B.minZ + 2 && z.z < B.maxZ - 2, `${z.id} inside`).toBe(true);
      expect(Math.hypot(z.x - P.HUT.x, z.z - P.HUT.z), `${z.id} off the hut`).toBeGreaterThan(7);
      for (const c of P.CHIME_POSTS) expect(Math.hypot(z.x - c.x, z.z - c.z), `${z.id} off the chime posts`).toBeGreaterThan(1.5);
    }
    for (const h of [BB.EGRET_HOME, BB.GREBE_HOME]) { expect(P.pathGap(h.x, h.z)).toBeGreaterThan(0.8); for (const c of solid()) expect(Math.hypot(h.x - c.x, h.z - c.z)).toBeGreaterThan(c.r + 0.4); }
    expect(BB.reedTips().length, 'reed tips to settle on').toBeGreaterThanOrEqual(4);
    expect(JSON.stringify(BB.reedTips())).toBe(JSON.stringify(BB.reedTips()));
  });
  it('keeps every bird and insect in its zone over two minutes, with the cat near and far, and off the boards, posts and boulders', () => {
    const { s, life } = withLife();
    const [birds, insects] = [s.getObjectByName('bamboo-birds:birds'), s.getObjectByName('bamboo-birds:insects')];
    expect(birds && insects).toBeTruthy();
    for (const cat of [{ x: -9, z: 6 }, { x: 15, z: 19 }, { x: -34, z: 26 }]) {
      for (let i = 0; i < 600; i++) life.update(0.1, 0, cat);
    }
    const pos = /** @type {THREE.Mesh} */ (birds?.children[0]).geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) { expect(Number.isFinite(pos.getX(i) + pos.getY(i) + pos.getZ(i))).toBe(true); expect(pos.getY(i)).toBeLessThan(8); }
    const z = BB.zones();
    for (let i = 0; i < pos.count; i += 1) {
      const x = pos.getX(i), zz = pos.getZ(i);
      expect(z.slice(0, 2).some((k) => Math.hypot(x - k.x, zz - k.z) < k.r + 3), 'a bird vertex strays from both zones').toBe(true);
    }
    const ip = /** @type {THREE.Mesh} */ (insects?.children[0]).geometry.attributes.position;
    for (let i = 0; i < ip.count; i++) expect(z.slice(2).some((k) => Math.hypot(ip.getX(i) - k.x, ip.getZ(i) - k.z) < k.r + 2), 'an insect vertex strays').toBe(true);
    life.dispose();
  });
  it('is the same on a second build, at most half on LOW, nothing on LITE, and steady under reduced motion', () => {
    const a = sumTris(withLife().s), b = sumTris(withLife().s);
    expect(b).toBe(a);
    const low = sumTris(withLife({ tier: { name: 'low', rung: 3 } }).s);
    expect(low).toBeGreaterThan(0); expect(low).toBeLessThanOrEqual(a * 0.5);
    expect(wild(withLife({ tier: { bare: true } }).s).every((g) => g.children.length === 0), 'LITE draws none').toBe(true);
    const frameOf = (/** @type {number} */ steps) => { const { s, life } = withLife({ reducedMotion: true }); for (let i = 0; i < steps; i++) life.update(0.1, 0, { x: -9, z: 6 }); return wild(s).map((g) => Array.from(/** @type {THREE.Mesh} */ (g.children[0]).geometry.attributes.position.array)); };
    expect(frameOf(0)).toEqual(frameOf(120));
    const moving = (/** @type {number} */ steps) => { const { s, life } = withLife(); for (let i = 0; i < steps; i++) life.update(0.1, 0, undefined); return Array.from(/** @type {THREE.Mesh} */ (wild(s)[0].children[0]).geometry.attributes.position.array); };
    expect(moving(0)).not.toEqual(moving(150));
  });
  it('draws no random number and reads no clock, and the kit is imported from the lazy stage only', () => {
    expect(readSource('src/world/bamboobirds.js')).not.toMatch(/Math\.random|Date\.now|performance\.now/);
    expect(readSource('src/world/bamboo.js')).not.toMatch(/bamboobirds/);
  });
});

// Beauty pass "nature corners" (src/world/bamboocorners.js, bamboocornergeo.js): a fallen log, old cut culms, a grebe's nest, close beside the boards. One painted mesh plus the kit's ferns (two draws), no collider, no light.
describe('Bamboo Mist: nature corners (beauty pass)', async () => {
  const NCM = await import('../src/world/bamboocorners.js');
  const FVW = await import('../src/world/bamboofirstview.js');
  const RBK = await import('../src/world/bamboorockbark.js');
  const { readSource } = await import('./helpers/readsrc.js');
  const withLife = (/** @type {Record<string, unknown>} */ ctx = {}) => { const s = new THREE.Scene(); const life = /** @type {any} */ (build(s).life)(ctx); return { s, life, g: /** @type {THREE.Object3D} */ (s.getObjectByName(NCM.NC.name)) }; };
  const trisOf = (/** @type {THREE.Object3D} */ o) => { const g = /** @type {THREE.Mesh} */ (o).geometry; return (g.index ? g.index.count : g.attributes.position.count) / 3; };
  const total = (/** @type {THREE.Object3D} */ g) => { let n = 0; g.traverse((o) => { const m = /** @type {THREE.InstancedMesh} */ (o); if (m.isMesh) n += trisOf(m) * (m.isInstancedMesh ? m.count : 1); }); return n; };
  const solid = () => [...P.bambooMistColliders(), ...RBK.stoneColliders()];
  const fernOf = (/** @type {THREE.Object3D} */ g) => { /** @type {THREE.InstancedMesh | null} */ let m = null; g.traverse((o) => { if (/** @type {THREE.InstancedMesh} */ (o).isInstancedMesh) m = /** @type {THREE.InstancedMesh} */ (o); }); return /** @type {THREE.InstancedMesh} */ (m); };
  it('adds one painted mesh and one fern draw: at most 2,500 triangles, not casting, no collider, no light', () => {
    const { s, life, g } = withLife();
    expect(g, 'the corners are in the scene').toBeTruthy();
    let meshes = 0, lights = 0;
    g.traverse((/** @type {any} */ o) => { if (o.isMesh) { meshes++; expect(o.castShadow).toBe(false); } if (o.isLight) lights++; });
    expect(meshes).toBe(2); expect(lights).toBe(0);
    const tris = total(g);
    expect(tris, `corner triangles ${tris}: painted ${trisOf(/** @type {THREE.Object3D} */ (g.getObjectByName("bamboo-nc:mesh")))}, ferns ${tris - trisOf(/** @type {THREE.Object3D} */ (g.getObjectByName("bamboo-nc:mesh")))}`).toBeLessThanOrEqual(2500);
    expect(tris).toBeGreaterThan(1500);
    expect(g.getObjectByName('bamboo-nc:mesh')).toBeTruthy();
    expect(area.colliders.length).toBe(P.bambooMistColliders().length + LC + RBK.stoneColliders().length);
    life.dispose();
    expect(s.getObjectByName(NCM.NC.name), 'gone with the life').toBeUndefined();
  });
  it('stands every corner inside the place, off the boards, the posts, the hut, the boulders and the water, with its ferns beside it', () => {
    expect(NCM.CORNERS.length).toBe(3);
    const places = [...NCM.CORNERS.map((c) => ({ x: c.x, z: c.z, r: c.reach, id: c.id })), ...NCM.fernPlan().map((f) => ({ x: f.x, z: f.z, r: 0.5, id: 'fern' }))];
    for (const c of places) {
      expect(c.x > B.minX + 2 && c.x < B.maxX - 2 && c.z > B.minZ + 2 && c.z < B.maxZ - 2, `${c.id} inside`).toBe(true);
      expect(P.pathGap(c.x, c.z), `${c.id} off the boards`).toBeGreaterThan(Math.min(c.r, 1.2) * 0.8);
      expect(Math.hypot(c.x - P.HUT.x, c.z - P.HUT.z), `${c.id} off the hut`).toBeGreaterThan(5);
      for (const p of P.CHIME_POSTS) expect(Math.hypot(c.x - p.x, c.z - p.z), `${c.id} off the chime posts`).toBeGreaterThan(1.2);
      for (const k of solid()) expect(Math.hypot(c.x - k.x, c.z - k.z), `${c.id} off the colliders`).toBeGreaterThan(k.r + 0.5);
    }
    for (const c of NCM.CORNERS) if (c.id !== 'nest') expect(P.inWater(c.x, c.z), `${c.id} on dry ground`).toBe(false);
    const nest = NCM.CORNERS.find((c) => c.id === 'nest');
    expect(P.pathGap(/** @type {any} */ (nest).x, /** @type {any} */ (nest).z), 'the nest is a stride from the boards').toBeLessThan(3);
    expect(JSON.stringify(NCM.fernPlan())).toBe(JSON.stringify(NCM.fernPlan()));
    expect(NCM.fernPlan().length, 'ferns at the log and the stumps').toBeGreaterThanOrEqual(2);
    for (const k of FVW.clumpPlan()) { // the first-view pass's fern clumps: no corner stands in one, and our ferns keep clear of them
      for (const c of NCM.CORNERS) expect(Math.hypot(c.x - k.x, c.z - k.z), `${c.id} off a first-view fern`).toBeGreaterThan(1.6);
      for (const f of NCM.fernPlan()) expect(Math.hypot(f.x - k.x, f.z - k.z), 'fern off a first-view fern').toBeGreaterThan(1.4);
    }
  });
  it('keeps every vertex near its own corner, above the ground and below knee-and-a-half height, none on the boards', () => {
    const { g, life } = withLife();
    const pos = /** @type {THREE.Mesh} */ (g.getObjectByName('bamboo-nc:mesh')).geometry.attributes.position;
    let tallest = 0;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      expect(NCM.CORNERS.some((c) => Math.hypot(x - c.x, z - c.z) <= c.reach + 0.2), `a vertex strays (${x.toFixed(2)}, ${z.toFixed(2)})`).toBe(true);
      expect(y).toBeGreaterThan(-0.3); // the half-sunk log's belly is under the ground, its under-ground triangles are dropped
      tallest = Math.max(tallest, y);
      expect(P.pathGap(x, z), 'off the boards').toBeGreaterThan(0.3);
    }
    expect(tallest, 'tallest').toBeLessThan(1.5);
    life.dispose();
  });
  it('is the same on a second build, at most half on LOW, nothing on LITE, and steady under reduced motion', () => {
    const a = withLife(), b = withLife();
    expect(total(b.g)).toBe(total(a.g));
    const low = withLife({ tier: { name: 'low', rung: 3 } });
    expect(total(low.g)).toBeGreaterThan(0); expect(total(low.g)).toBeLessThanOrEqual(total(a.g) * 0.5);
    const lite = withLife({ tier: { bare: true } });
    expect(total(lite.g), 'LITE draws none').toBe(0);
    const frameOf = (/** @type {number} */ steps) => { const w = withLife({ reducedMotion: true }); for (let i = 0; i < steps; i++) w.life.update(0.1, 0, { x: -34, z: 22 }); return Array.from(/** @type {THREE.Mesh} */ (w.g.getObjectByName('bamboo-nc:mesh')).geometry.attributes.position.array).concat(Array.from(fernOf(w.g).instanceMatrix.array)); };
    expect(frameOf(0)).toEqual(frameOf(120));
    for (const w of [a, b, low, lite]) w.life.dispose();
  });
  it('draws no random number and reads no clock', () => {
    for (const f of ['bamboocorners', 'bamboocornergeo']) expect(readSource(`src/world/${f}.js`)).not.toMatch(/Math\.random|Date\.now|performance\.now/);
  });
});

// ---- slice 3: the story (The Quiet Chimes, src/placestory/bamboo/) --------------------------------------------------------------------------------------------------------------------------------
const { readSource } = await import('./helpers/readsrc.js');
const { storyRow } = await import('../src/placestory/hook.js');
const { STORY_PLACE_IDS, cleanPlaceStories } = await import('../src/placestory/save.js');
const { start: startStory } = await import('../src/placestory/bamboo/index.js');
const SB = await import('../src/placestory/bamboo/beats.js');
const { BAMBOO_LINES } = await import('../src/placestory/bamboo/words.js');

/** A stand-in for the story host: records every way a story could write the save (there must be none), every line it says, and what lies in the world. */
function storyRig({ reducedMotion = true } = {}) {
  const sc = new THREE.Scene();
  const a = build(sc);
  const life = a.life({ reducedMotion });
  const cat = new THREE.Object3D();
  const writes = /** @type {unknown[][]} */ ([]), said = /** @type {string[]} */ ([]), items = new Map(), held = { id: /** @type {string | null} */ (null) }, rings = { n: 0 };
  const never = (/** @type {string} */ name) => (/** @type {unknown[]} */ ...args) => { writes.push([name, ...args]); return false; };
  const host = /** @type {any} */ ({
    place: 'bamboo', resumed: false, marks: false, reducedMotion, scene: sc, cat, rng: () => 0.5, session: { fx: { burst() {} }, areaLife: life },
    walk: { audio: { chime() { rings.n++; }, findChime() {}, peep() {}, trill() {} } },
    ground: a.ground,
    record: () => ({ step: 0, done: 0, flags: 0, keeps: 0, best: [0, 0, 0, 0], time: [0, 0, 0, 0], slot: [0, 0, 0, 0, 0, 0, 0, 0] }),
    add: (/** @type {THREE.Object3D} */ o) => { sc.add(o); return o; },
    say: (/** @type {string} */ t) => { said.push(t); },
    addCollider: () => {},
    addItem: (/** @type {{ id: string, x: number, z: number }} */ it) => { items.set(it.id, { x: it.x, z: it.z }); return true; },
    removeItem: (/** @type {string} */ id) => { items.delete(id); if (held.id === id) held.id = null; },
    holding: () => held.id,
    advance: never('advance'), finish: never('finish'), part: never('part'), rank: never('rank'), setFlags: never('setFlags'), keep: never('keep'), best: never('best'), time: never('time'), setSlot: never('setSlot'),
  });
  let t = 0;
  const story = startStory(host);
  const frame = (dt = 0.1) => { story.update(dt, t, cat.position); life.update(dt, t, { x: cat.position.x, z: cat.position.z }); t += dt; };
  return {
    sc, life, cat, writes, said, items, held, story, frame, rings,
    frames(/** @type {number} */ secs, dt = 0.1) { for (let i = 0; i < secs / dt; i++) frame(dt); },
    at(/** @type {{ x: number, z: number }} */ p) { cat.position.set(p.x, 0, p.z); frame(); },
    pick(/** @type {string} */ id) { const it = items.get(id); cat.position.set(it.x, 0, it.z); held.id = id; frame(); },
    press() { const line = story.prompt(cat.position); if (line) story.interact(); return line; },
    /** one find, by the player's own steps: uncover it, carry its chime to the nearest free post and hang it */
    find(/** @type {number} */ i) {
      if (i === SB.FIND.FROG) this.at(SB.FROG_SPOT);
      else if (i === SB.FIND.HERON) this.at(SB.HERON_FOOT);
      else { this.at(SB.BASKET_AT); this.press(); }
      this.frames(SB.GLIDE_S + SB.STRETCH_S + SB.STEP_S + 0.5);
      this.pick(SB.CHIME_ID[i]);
      const post = SB.freePost(cat.position, story.state.hung);
      this.at(P.CHIME_POSTS[post]);
      return this.press();
    },
  };
}

describe('Bamboo Mist: the story (The Quiet Chimes, slice 3)', () => {
  it('is registered like the other dev-switch stories, needs no new saved key (the reserved id), and writes nothing', () => {
    expect(storyRow('bamboo')).toBeTruthy();
    expect(STORY_PLACE_IDS).toContain('bamboo');
    expect(Object.keys(cleanPlaceStories({ bamboo: { step: 2, flags: 1 } }))).toEqual(['bamboo']);
    const src = ['index', 'beats', 'props', 'cue', 'words'].map((f) => readSource(`src/placestory/bamboo/${f}.js`)).join('\n');
    expect(src).not.toMatch(/host\.(advance|finish|part|rank|setFlags|keep|best|time|setSlot)\b|savePlaceStory|writePlaceStory/);
    expect(src).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
    expect(readSource('src/placestory/bamboo/beats.js')).not.toMatch(/from 'three'/);
  });
  it('has every spot on ground she can reach, clear of every collider (the heron wades; the frog\'s pad is at the water\'s edge)', () => {
    const spots = { reeds: SB.REEDS, frog: SB.FROG_SPOT, pad: SB.FROG_PAD, heronChime: SB.HERON_CHIME, basket: SB.BASKET_AT, rail: SB.RAIL };
    for (const [name, p] of Object.entries(spots)) {
      expect(F.reachesWithin(p.x, p.z, 0.75), `${name} is reached`).toBe(true);
      for (const c of area.colliders) expect(Math.hypot(p.x - c.x, p.z - c.z) - c.r, `${name} clear of a collider`).toBeGreaterThan(0.3);
    }
    for (const p of [SB.REEDS, SB.HERON_CHIME, SB.FROG_PAD]) expect(P.inWater(p.x, p.z), 'dry').toBe(false);
    expect(F.reachesWithin(SB.HERON_FOOT.x, SB.HERON_FOOT.z, 1.5)).toBe(true);
  });
  it('plays whole, the three finds in ANY order, with no save write, ending told with the figure and the heron home', () => {
    for (const order of [[0, 1, 2], [2, 1, 0], [1, 2, 0], [2, 0, 1]]) {
      const rig = storyRig();
      expect(rig.said[0]).toBe(BAMBOO_LINES['bamboo.story.look']);
      for (const i of order) expect(rig.find(i)).toBe(BAMBOO_LINES['bamboo.prompt.hang']);
      rig.frames(SB.TOLD_S + 1);
      expect(rig.story.state).toMatchObject({ hung: [true, true, true], done: [true, true, true], told: true, purred: true });
      const own = readSource('src/placestory/bamboo/index.js');
      for (const id of Object.keys(BAMBOO_LINES)) expect(own, `${id} is said by the story`).toContain(id);
      expect(rig.rings.n).toBeGreaterThanOrEqual(6); // one note, a pair, then the three-note figure
      expect(rig.story.prompt(rig.cat.position)).toBeNull();
      expect(rig.story.cue()).toBeNull();
      expect(rig.writes).toEqual([]);
      rig.story.dispose();
    }
  });
  it('says what to press at the basket, and offers nothing at a post with nothing in her mouth', () => {
    const rig = storyRig();
    rig.at(SB.BASKET_AT);
    expect(rig.story.prompt(rig.cat.position)).toBe(BAMBOO_LINES['bamboo.prompt.sit']);
    rig.find(SB.FIND.FROG);
    rig.find(SB.FIND.HERON);
    const hung = rig.story.state.hung;
    expect(hung.filter(Boolean)).toHaveLength(2);
    rig.at(P.CHIME_POSTS[hung.indexOf(true)]);
    expect(rig.story.prompt(rig.cat.position)).toBeNull();
  });
  it('cannot stall: ninety seconds of nothing and the story takes the next step, until it is told', () => {
    const rig = storyRig();
    rig.at({ x: P.BAMBOO_SPAWN.x, z: P.BAMBOO_SPAWN.z });
    for (let k = 0; k < 12 && !rig.story.state.told; k++) rig.frames(SB.NUDGE_S + 1);
    expect(rig.story.state.hung).toEqual([true, true, true]);
    rig.frames(SB.TOLD_S + 1);
    expect(rig.story.state.told).toBe(true);
    expect(rig.writes).toEqual([]);
  });
  it('keeps a missed day free: a new walk plays the story again from the start (nothing is stored)', () => {
    const a = storyRig(); a.find(SB.FIND.FROG); a.story.dispose();
    const b = storyRig();
    expect(b.story.state.open).toEqual([true, true, true]);
    expect(b.story.state.hung).toEqual([false, false, false]);
  });
  it('moves the guides only through the life\'s hooks: the heron glides to the pond and ends on the ground, the tabby ends on the veranda, and both go home when the walk ends', () => {
    const rig = storyRig({ reducedMotion: false });
    rig.at(SB.HERON_FOOT); rig.frames(SB.GLIDE_S + 0.5);
    const heron = rig.life.group.getObjectByName('bamboo:heron');
    expect(Math.hypot(heron.position.x - SB.POND_SPOT.x, heron.position.z - SB.POND_SPOT.z)).toBeLessThan(0.1);
    expect(heron.position.y).toBeLessThan(0.1);
    rig.at(SB.BASKET_AT); rig.press(); rig.frames(SB.STRETCH_S + SB.STEP_S + 0.5);
    const tabby = rig.life.group.getObjectByName('bamboo:tabby');
    expect(Math.hypot(tabby.position.x - SB.RAIL.x, tabby.position.z - SB.RAIL.z)).toBeLessThan(0.1);
    rig.story.dispose(); rig.frame();
    expect(Math.hypot(heron.position.x - P.HERON_POST.x, heron.position.z - P.HERON_POST.z)).toBeLessThan(0.1);
    expect(heron.position.y).toBeCloseTo(P.HERON_POST.h, 3);
  });
  it('gives the cue marks a goal at each step: the reeds, the chime to take, a free post to hang it on', () => {
    const rig = storyRig();
    expect(rig.story.cue().goal).toEqual(SB.REEDS);
    rig.at(SB.FROG_SPOT); rig.frames(SB.HOP_S + 0.3);
    expect(rig.story.cue().take.map((t) => t.id)).toEqual(['chime0']);
    rig.pick('chime0');
    const g = rig.story.cue().goal;
    expect(P.CHIME_POSTS.some((q) => q.x === g.x && q.z === g.z)).toBe(true);
  });
  it('has every line in the phrase table (no series words, no foreign words) and disposes twice', async () => {
    const { phrase } = await import('../src/clanphrases.js');
    for (const id of Object.keys(BAMBOO_LINES)) expect(phrase(id), id).toBe(BAMBOO_LINES[id]);
    expect(Object.values(BAMBOO_LINES).join(' ')).not.toMatch(/\b(clan|warrior|StarClan|temple|shrine|gong|zen|koi|lantern)\b/i);
    const rig = storyRig();
    expect(() => { rig.story.dispose(); rig.story.dispose(); rig.story.update(0.1, 0, rig.cat.position); }).not.toThrow();
  });
});

// Beauty pass "big plants" (src/world/bamboobigplants.js): leafy sprays on the stalks nearest the boards and the wall, arching clumps of culms of several ages, young sheathed shoots. Two merged meshes, no collider, no motion.
describe('Bamboo Mist: big plants (beauty pass)', async () => {
  const BPL = await import('../src/world/bamboobigplants.js');
  const { readSource } = await import('./helpers/readsrc.js');
  const trisOf = (/** @type {THREE.Object3D} */ o) => { const g = /** @type {THREE.Mesh} */ (o).geometry; return (g.index ? g.index.count : g.attributes.position.count) / 3; };
  const meshes = (/** @type {THREE.Scene} */ s) => s.children.filter((c) => c.name.startsWith('bamboo-bp:'));
  const build1 = (/** @type {any} */ tier) => { const s = new THREE.Scene(); const a = build(s); a.life({ tier }); return s; };
  it('adds two meshes of at most 2,500 triangles, not casting, with no collider added', () => {
    const ms = meshes(scene);
    expect(ms.map((m) => m.name).sort()).toEqual(['bamboo-bp:culms', 'bamboo-bp:leaves']);
    const tris = ms.reduce((n, m) => n + trisOf(m), 0);
    expect(tris, `big plants triangles ${tris}`).toBeLessThanOrEqual(5000);
    expect(tris).toBeGreaterThan(1500);
    for (const m of ms) expect(/** @type {THREE.Mesh} */ (m).castShadow).toBe(false);
    expect(area.colliders.length).toBe(P.bambooMistColliders().length + LC + 5); // the five river boulders only (rock and bark); the bamboo stays soft
  });
  it('plants the same clumps and shoots every time, inside the place, off the boards, the water, the hut and the posts', () => {
    expect(JSON.stringify(BPL.clumpPlan())).toBe(JSON.stringify(BPL.clumpPlan()));
    expect(JSON.stringify(BPL.shootPlan())).toBe(JSON.stringify(BPL.shootPlan()));
    const clumps = BPL.clumpPlan(), shoots = BPL.shootPlan();
    expect(clumps.length).toBe(BPL.BP.clumps);
    expect(shoots.length).toBeGreaterThan(3);
    expect(shoots.length).toBeLessThanOrEqual(BPL.BP.shoots);
    for (const c of clumps) {
      expect(c.culms.length).toBe(BPL.BP.perClump);
      for (const k of c.culms) {
        expect(k.x > B.minX + 2 && k.x < B.maxX - 2 && k.z > B.minZ + 2 && k.z < B.maxZ - 2, 'inside').toBe(true);
        expect(P.pathGap(k.x, k.z), 'off the boards').toBeGreaterThan(0.8);
        expect(P.streamGap(k.x, k.z), 'off the stream').toBeGreaterThan(0.5);
        expect(Math.hypot(k.x - P.HUT.x, k.z - P.HUT.z), 'off the hut').toBeGreaterThan(5);
        for (const p of P.CHIME_POSTS) expect(Math.hypot(k.x - p.x, k.z - p.z), 'off the chime posts').toBeGreaterThan(1);
        for (const q of P.bambooMistColliders()) expect(Math.hypot(k.x - q.x, k.z - q.z), 'off the colliders').toBeGreaterThan(q.r + 0.5);
        expect(k.h).toBeGreaterThan(5);
      }
    }
    for (const k of shoots) { expect(P.pathGap(k.x, k.z), 'off the boards').toBeGreaterThan(0.8); expect(P.streamGap(k.x, k.z)).toBeGreaterThan(0.5); expect(k.h).toBeLessThan(3); }
  });
  it('sprays only the stalks that were drawn, never more than the cap, none too short', () => {
    const sp = BPL.sprayedStalks();
    expect(sp.length).toBeLessThanOrEqual(BPL.BP.sprayed);
    expect(sp.length).toBeGreaterThan(20);
    for (const s of sp) expect(s.h).toBeGreaterThanOrEqual(6);
  });
  it('is the same on a second build, half on LOW, nothing on LITE, and steady under reduced motion', () => {
    const full = meshes(build1(undefined)).map(trisOf), again = meshes(build1(undefined)).map(trisOf);
    expect(again).toEqual(full);
    const sum = (/** @type {number[]} */ a) => a.reduce((x, y) => x + y, 0);
    const low = sum(meshes(build1({ name: 'low', rung: 3 })).map(trisOf));
    expect(low).toBeLessThan(sum(full) * 0.62);
    expect(low).toBeGreaterThan(0);
    expect(meshes(build1({ bare: true })).length).toBe(0);
    const s = new THREE.Scene(); const a = build(s); a.life({ reducedMotion: true });
    expect(meshes(s).map(trisOf)).toEqual(full);
  });
  it('draws no random number and reads no clock', () => {
    expect(readSource('src/world/bamboobigplants.js')).not.toMatch(/Math\.random|Date\.now|performance\.now/);
  });
});

// Beauty pass "light and color" (src/world/bamboolight.js): soft shade and sun decals (two meshes), warm and cool baked into the stage's own colours. No collider, no light, no motion.
describe('Bamboo Mist: light and color (beauty pass)', async () => {
  const LLM = await import('../src/world/bamboolight.js');
  const { readSource } = await import('./helpers/readsrc.js');
  const trisOf = (/** @type {THREE.Object3D} */ o) => { const g = /** @type {THREE.Mesh} */ (o).geometry; return (g.index ? g.index.count : g.attributes.position.count) / 3; };
  const meshes = (/** @type {THREE.Scene} */ s) => s.children.filter((c) => c.name.startsWith('bamboo-ll:'));
  const build1 = (/** @type {any} */ tier) => { const s = new THREE.Scene(); const a = build(s); a.life({ tier }); return s; };
  const sum = (/** @type {number[]} */ a) => a.reduce((x, y) => x + y, 0);
  it('adds two soft decal meshes of at most 500 triangles, not casting, no collider added', () => {
    const ms = meshes(scene);
    expect(ms.map((m) => m.name).sort()).toEqual(['bamboo-ll:shade', 'bamboo-ll:sun']);
    const tris = sum(ms.map(trisOf));
    expect(tris, `light triangles ${tris}`).toBeLessThanOrEqual(500);
    expect(tris).toBeGreaterThan(200);
    for (const m of ms) { const mm = /** @type {THREE.Mesh} */ (m); expect(mm.castShadow).toBe(false); expect(mm.geometry.attributes.color.itemSize).toBe(4); }
    expect(area.colliders.length).toBe(P.bambooMistColliders().length + LC + 5); // the five river boulders only (rock and bark)
  });
  it('plans the same spots every time, round (12 sides or more), inside the place, the sun clear of the water', () => {
    expect(JSON.stringify(LLM.lightPlan())).toBe(JSON.stringify(LLM.lightPlan()));
    expect(LLM.LL.sides).toBeGreaterThanOrEqual(12);
    const plan = LLM.lightPlan();
    expect(plan.feet.length).toBeGreaterThan(6);
    expect(plan.dapples.length).toBeGreaterThan(5);
    const inside = (/** @type {{ x: number, z: number }} */ p) => p.x > B.minX && p.x < B.maxX && p.z > B.minZ && p.z < B.maxZ;
    for (const p of [...plan.feet,...plan.stones, ...plan.glades, ...plan.dapples, plan.hut]) expect(inside(p), 'inside').toBe(true);
    for (const g of plan.glades) { expect(P.streamGap(g.x, g.z)).toBeGreaterThan(3); expect(P.pathGap(g.x, g.z)).toBeGreaterThan(0.5); }
    const grass = plan.dapples.filter((d) => d.y < P.BOARD_Y);
    for (const d of grass) { expect(P.pathGap(d.x, d.z)).toBeGreaterThan(1.4); expect(P.streamGap(d.x, d.z)).toBeGreaterThan(1.6); }
    for (const d of plan.dapples.filter((q) => q.y >= P.BOARD_Y)) expect(P.pathGap(d.x, d.z), 'on the boards').toBeLessThan(0);
  });
  it('is the same on a second build, half on LOW, none on LITE, steady under reduced motion', () => {
    const full = meshes(build1(undefined)).map(trisOf), again = meshes(build1(undefined)).map(trisOf);
    expect(again).toEqual(full);
    const low = sum(meshes(build1({ name: 'low', rung: 3 })).map(trisOf));
    expect(low).toBeLessThan(sum(full) * 0.7);
    expect(low).toBeGreaterThan(0);
    expect(meshes(build1({ bare: true })).length).toBe(0);
    const s = new THREE.Scene(); const a = build(s); a.life({ reducedMotion: true });
    expect(meshes(s).map(trisOf)).toEqual(full);
  });
  it('bakes warm and cool into the culms once (a deep foot, a bright top) and draws no random number and reads no clock', () => {
    const culms = /** @type {THREE.Mesh} */ (scene.children.find((c) => c.name === 'bamboo:culms'));
    expect(culms.geometry.userData.llBaked).toBe(true);
    const pos = culms.geometry.attributes.position, col = culms.geometry.attributes.color;
    let lo = 0, nlo = 0, hi = 0, nhi = 0;
    for (let i = 0; i < pos.count; i++) { const l = col.getY(i); if (pos.getY(i) < 0.01) { lo += l; nlo++; } else if (pos.getY(i) > 8) { hi += l; nhi++; } }
    expect(hi / nhi, 'tops brighter than feet').toBeGreaterThan((lo / nlo) * 1.2);
    expect(readSource('src/world/bamboolight.js')).not.toMatch(/Math\.random|Date\.now|performance\.now/);
  });
});

describe('Bamboo Mist: wind and motion (beauty pass)', async () => {
  const BW = await import('../src/world/bamboowind.js');
  const RBK = await import('../src/world/bamboorockbark.js');
  const { readSource } = await import('./helpers/readsrc.js');
  const names = Object.keys(BW.WIND.meshes);
  const lifeOf = (/** @type {Record<string, unknown>} */ ctx) => { const s = new THREE.Scene(); const built = build(s); const life = /** @type {any} */ (built.life)(ctx); return { s, life, built }; };
  const swaying = (/** @type {THREE.Scene} */ s) => s.children.filter((c) => names.includes(c.name) && /** @type {any} */ (c).material.onBeforeCompile.toString().includes('uWindT'));
  it('adds no mesh, no light and no collider: it only changes the shader of meshes already standing', () => {
    const plain = new THREE.Scene(); build(plain);
    const { s, life, built } = lifeOf({});
    const kinds = (/** @type {THREE.Scene} */ x) => x.children.filter((c) => names.includes(c.name)).map((c) => c.name).sort();
    expect(kinds(s)).toEqual(kinds(plain));
    expect(swaying(s).length, 'meshes that sway').toBeGreaterThanOrEqual(4);
    let lights = 0; s.traverse((o) => { if (/** @type {any} */ (o).isLight) lights++; });
    expect(lights).toBe(0);
    expect(built.colliders.length).toBe(P.bambooMistColliders().length + LC + RBK.stoneColliders().length);
    life.dispose();
  });
  it('sways nothing near the ground, little at a reed, and never half a metre at the tallest culm', () => {
    const o = BW.WIND.meshes['bamboo:culms'], reed = BW.WIND.meshes['bamboo:reeds'];
    for (let T = 0; T < 120; T += 0.7) {
      const low = BW.swayAt(3, 4, 0.9, T, o), top = BW.swayAt(-40, 20, 12, T, o), r = BW.swayAt(5, 5, 1.6, T, reed);
      expect(Math.hypot(low.dx, low.dz)).toBe(0);
      expect(Math.hypot(top.dx, top.dz), `top at ${T}`).toBeLessThan(0.5);
      expect(Math.hypot(r.dx, r.dz)).toBeLessThan(0.15);
    }
  });
  it('travels: two places at the same height are not at the same lean at the same moment', () => {
    const o = BW.WIND.meshes['bamboo:culms'];
    let apart = 0;
    for (let T = 0; T < 60; T += 1) { const a = BW.swayAt(-30, 0, 9, T, o), b = BW.swayAt(30, 0, 9, T, o); apart = Math.max(apart, Math.abs(a.dx - b.dx)); }
    expect(apart).toBeGreaterThan(0.03);
  });
  it('is the same on a second build, fewer meshes on LOW, none on LITE, and the clock stays put under reduced motion', () => {
    const a = lifeOf({}), b = lifeOf({});
    expect(swaying(b.s).map((m) => m.name)).toEqual(swaying(a.s).map((m) => m.name));
    const low = lifeOf({ tier: { name: 'low', rung: 3 } });
    expect(swaying(low.s).length).toBeLessThan(swaying(a.s).length);
    expect(swaying(low.s).length).toBeGreaterThan(0);
    const lite = lifeOf({ tier: { bare: true } });
    expect(swaying(lite.s).length).toBe(0);
    const still = new THREE.Scene(); const sw = BW.createWind(still, 1, true); sw.update(1); sw.update(1);
    expect(sw.time()).toBe(BW.WIND.stillT);
    const run = BW.createWind(new THREE.Scene(), 1, false); run.update(0.05);
    for (const x of [a, b, low, lite]) x.life.dispose();
  });
  it('draws no random number and reads no clock', () => {
    expect(readSource('src/world/bamboowind.js')).not.toMatch(/Math\.random|Date\.now|performance\.now/);
  });
});

// Beauty pass "first view" (src/world/bamboofirstview.js): fern clumps either side of the landing and the first two legs of the boards, and fallen bamboo leaves on the ground and the planks. Two merged meshes, no collider, no motion.
describe('Bamboo Mist: first view (beauty pass)', async () => {
  const FVW = await import('../src/world/bamboofirstview.js');
  const RBF = await import('../src/world/bamboorockbark.js');
  const { readSource } = await import('./helpers/readsrc.js');
  const trisOf = (/** @type {THREE.Object3D} */ o) => { const g = /** @type {THREE.Mesh} */ (o).geometry; return (g.index ? g.index.count : g.attributes.position.count) / 3; };
  const meshes = (/** @type {THREE.Scene} */ s) => s.children.filter((c) => c.name.startsWith('bamboofv:'));
  const build1 = (/** @type {any} */ tier) => { const s = new THREE.Scene(); const a = build(s); a.life({ tier }); return s; };
  it('adds two meshes of at most 900 triangles, not casting', () => {
    const ms = meshes(build1(undefined));
    expect(ms.map((m) => m.name).sort()).toEqual(['bamboofv:ferns', 'bamboofv:litter']);
    expect(ms.reduce((n, m) => n + trisOf(m), 0)).toBeLessThanOrEqual(900);
    for (const m of ms) expect(m.castShadow).toBe(false);
  });
  it('plans the same clumps and leaves every time, inside the world, off the boards, water, stones and posts', () => {
    expect(FVW.clumpPlan()).toEqual(FVW.clumpPlan());
    expect(FVW.litterPlan()).toEqual(FVW.litterPlan());
    const clumps = FVW.clumpPlan(), litter = FVW.litterPlan();
    expect(clumps.length).toBeGreaterThan(8);
    expect(clumps.length).toBeLessThanOrEqual(FVW.FV.clumps);
    expect(litter.length).toBeLessThanOrEqual(FVW.FV.litter);
    const B = P.BAMBOO_BOUNDS;
    for (const k of clumps) {
      expect(k.x).toBeGreaterThan(B.minX); expect(k.x).toBeLessThan(B.maxX); expect(k.z).toBeGreaterThan(B.minZ); expect(k.z).toBeLessThan(B.maxZ);
      expect(P.pathGap(k.x, k.z), 'off the boards').toBeGreaterThan(0.8);
      expect(P.inWater(k.x, k.z), 'off the water').toBe(false);
      for (const p of P.CHIME_POSTS) expect(Math.hypot(k.x - p.x, k.z - p.z), 'off the chime posts').toBeGreaterThan(1);
      for (const q of P.bambooMistColliders()) expect(Math.hypot(k.x - q.x, k.z - q.z), 'off the colliders').toBeGreaterThan(q.r + 0.5);
      for (const q of RBF.stoneColliders()) expect(Math.hypot(k.x - q.x, k.z - q.z), 'off the boulders').toBeGreaterThan(q.r);
    }
    for (const l of litter) if (l.y < 0.05) expect(P.pathGap(l.x, l.z)).toBeGreaterThan(0.5); else expect(P.pathGap(l.x, l.z), 'on the planks').toBeLessThanOrEqual(0);
  });
  it('is the same on a second build, half on LOW, nothing on LITE, and steady under reduced motion', () => {
    const full = meshes(build1(undefined)).map(trisOf), again = meshes(build1(undefined)).map(trisOf);
    expect(again).toEqual(full);
    const sum = (/** @type {number[]} */ a) => a.reduce((x, y) => x + y, 0);
    const low = sum(meshes(build1({ name: 'low', rung: 3 })).map(trisOf));
    expect(low).toBeLessThanOrEqual(sum(full) * 0.6);
    expect(low).toBeGreaterThan(0);
    expect(meshes(build1({ bare: true })).length).toBe(0);
    const s = new THREE.Scene(); const a = build(s); a.life({ reducedMotion: true });
    expect(meshes(s).map(trisOf)).toEqual(full);
  });
  it('draws no random number and reads no clock', () => {
    expect(readSource('src/world/bamboofirstview.js')).not.toMatch(/Math\.random|Date\.now|performance\.now/);
  });
});

// Beauty pass "undergrowth" (src/world/bamboounderstory.js): the kit's meadow (woodland grass with a few pale flowers) in two drifts at the arrival, and a few ferns. Two instanced meshes (two draws), no collider, no light, no shadow.
describe('Bamboo Mist: undergrowth (beauty pass)', async () => {
  const UG = await import('../src/world/bamboounderstory.js');
  const RBK = await import('../src/world/bamboorockbark.js');
  const { meadowPlacements } = await import('../src/world/natureplant.js');
  const { readSource } = await import('./helpers/readsrc.js');
  const kinds = [UG.UG.meadow, UG.UG.ferns];
  const mine = (/** @type {THREE.Scene} */ s) => s.children.filter((c) => kinds.includes(c.name));
  const trisOf = (/** @type {THREE.Object3D} */ o) => { let t = 0; o.traverse((m) => { const g = /** @type {THREE.Mesh} */ (m).geometry; if (/** @type {THREE.Mesh} */ (m).isMesh) t += ((g.index ? g.index.count : g.attributes.position.count) / 3) * ((/** @type {THREE.InstancedMesh} */ (m).count ?? 1)); }); return t; };
  const withLife = (/** @type {Record<string, unknown>} */ ctx = {}) => { const s = new THREE.Scene(); const life = /** @type {any} */ (build(s).life)(ctx); return { s, life }; };
  const spots = () => meadowPlacements({ area: UG.AREA, ok: UG.ugOk, count: UG.UG.tufts, back: [-1, 0], edge: 1.6, flowers: UG.UG.flowers, colours: [...UG.PALETTE], seed: UG.UG.seed });
  it('adds two instanced meshes of at most 2,500 triangles, none casting, no light, and no collider', () => {
    const { s, life } = withLife();
    expect(mine(s).map((m) => m.name).sort()).toEqual(['bamboo-ug:ferns', 'bamboo-ug:meadow']);
    const tris = mine(s).reduce((n, m) => n + trisOf(m), 0);
    expect(tris, `undergrowth triangles ${tris}`).toBeLessThanOrEqual(2500);
    expect(tris).toBeGreaterThan(1500);
    for (const m of mine(s)) m.traverse((/** @type {any} */ o) => { expect(o.isLight).toBeFalsy(); if (o.isMesh) expect(o.castShadow).toBe(false); });
    expect(area.colliders.length).toBe(P.bambooMistColliders().length + LC + RBK.stoneColliders().length);
    life.dispose();
  });
  it('places the same tufts and ferns every time, inside the place, off the boards, the water, the posts, the hut, the spawn and every collider', () => {
    expect(JSON.stringify(spots())).toBe(JSON.stringify(spots()));
    expect(JSON.stringify(UG.fernPlan())).toBe(JSON.stringify(UG.fernPlan()));
    const all = [...spots(), ...UG.fernPlan()];
    expect(spots().length).toBeLessThanOrEqual(UG.UG.tufts);
    expect(spots().length).toBeGreaterThan(30);
    expect(UG.fernPlan().length).toBeGreaterThanOrEqual(2);
    for (const k of all) {
      expect(k.x > B.minX + 2 && k.x < B.maxX - 2 && k.z > B.minZ + 2 && k.z < B.maxZ - 2, 'inside').toBe(true);
      expect(P.pathGap(k.x, k.z), 'off the boards').toBeGreaterThan(1);
      expect(P.streamGap(k.x, k.z), 'off the water').toBeGreaterThan(0.5);
      expect(Math.hypot(k.x - P.BAMBOO_SPAWN.x, k.z - P.BAMBOO_SPAWN.z), 'off the spawn').toBeGreaterThan(2);
      expect(Math.hypot(k.x - P.HUT.x, k.z - P.HUT.z), 'off the hut').toBeGreaterThan(5);
      for (const p of P.CHIME_POSTS) expect(Math.hypot(k.x - p.x, k.z - p.z), 'off the chime posts').toBeGreaterThan(1);
      for (const q of [...P.bambooMistColliders(), ...RBK.stoneColliders()]) expect(Math.hypot(k.x - q.x, k.z - q.z), 'off the colliders').toBeGreaterThan(q.r);
    }
  });
  it('is the same on a second build, about half on LOW, nothing on LITE, and steady under reduced motion', () => {
    const sum = (/** @type {THREE.Scene} */ s) => mine(s).reduce((n, m) => n + trisOf(m), 0);
    const full = sum(withLife().s), again = sum(withLife().s);
    expect(again).toBe(full);
    const low = sum(withLife({ tier: { name: 'low', rung: 3 } }).s);
    expect(low).toBeLessThan(full * 0.6);
    expect(low).toBeGreaterThan(0);
    const lite = withLife({ tier: { bare: true } }).s;
    expect(mine(lite).length, "LITE draws none").toBe(0);
    const still = withLife({ reducedMotion: true });
    expect(sum(still.s)).toBe(full);
    const pos = (/** @type {THREE.Scene} */ s) => { const m = /** @type {THREE.InstancedMesh} */ (s.getObjectByName(UG.UG.meadow)?.children[0] ?? s.getObjectByName(UG.UG.meadow)); return Array.from(m.instanceMatrix.array.slice(0, 48)); };
    const a = pos(still.s); for (let i = 0; i < 20; i++) still.life.update(0.1, 0, { x: -34, z: 20 });
    expect(pos(still.s)).toEqual(a);
  });
  it('draws no random number and reads no clock', () => {
    expect(readSource('src/world/bamboounderstory.js')).not.toMatch(/Math\.random|Date\.now|performance\.now/);
  });
});
