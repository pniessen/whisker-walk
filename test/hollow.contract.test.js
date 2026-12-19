// The Harvest Hollow contract: every pass's guarantees in one file (docs/test-diet.md). A NEW PASS ADDS ROWS HERE, not a new test file.
// Slice 1 (the place): the plan's numbers, that the cat's arrival is on a path, that nothing is planted on a path, and that the built place is what the plan says.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { readSource } from './helpers/readsrc.js';
import * as P from '../src/world/hollowplan.js';
import * as LP from '../src/world/hollowlifeplan.js';

stubCanvasDocument();
const { loadHollowStages } = await import('../src/world/hollowstages.js');
await loadHollowStages();
const { build } = await import('../src/world/hollow.js');
const { AREA_LOADERS, AREA_ENTRY_MODULES } = await import('../src/world/areas.js');
const { devWorldShortcut } = await import('../src/devworlds.js');
const { createGoals, GOAL_POOL, goalFits } = await import('../src/goals.js');
const { isWalkableAt } = await import('../src/player.js');

const inside = (x, z, m = 0) => x >= P.HOLLOW_BOUNDS.minX + m && x <= P.HOLLOW_BOUNDS.maxX - m && z >= P.HOLLOW_BOUNDS.minZ + m && z <= P.HOLLOW_BOUNDS.maxZ - m;

describe('Harvest Hollow: the plan', () => {
  it('names the place and pins the numbers (60 x 60 m, the spawn on the lane, the zones)', () => {
    expect(P.HOLLOW_NAME).toBe('Harvest Hollow');
    expect(P.HOLLOW_BOUNDS).toEqual({ minX: -30, maxX: 30, minZ: -30, maxZ: 30 });
    expect(P.HOLLOW_SPAWN).toEqual({ x: 0, z: 26 });
    expect(P.ZONES.map((z) => z.id)).toEqual(['lane', 'green', 'orchard', 'patch', 'burrow']);
    expect(P.ORCHARD.cols).toEqual([-24, -18, -12]);
    expect(P.ORCHARD.rows).toEqual([-9, -3, 3, 9]);
    expect(P.orchardTrees()).toHaveLength(12);
    expect(P.BURROW).toEqual({ x: 0, z: -23.4, r: 2.3, doorR: 0.62 });
    expect(P.SCARECROW).toEqual({ x: 21, z: -6.4, yaw: -0.5 });
    expect(P.GREAT_OAK).toEqual({ x: -5.2, z: -24.6, s: 2.5 });
    expect(P.ringTrees()).toHaveLength(33);
    expect(P.pumpkins()).toHaveLength(23);
    expect(P.LEAF_PILES).toHaveLength(7);
  });
  it('puts the cat\'s arrival ON a path (the cart lane), facing up it, inside the bounds', () => {
    expect(inside(P.HOLLOW_SPAWN.x, P.HOLLOW_SPAWN.z, 1)).toBe(true);
    expect(P.onPath(P.HOLLOW_SPAWN.x, P.HOLLOW_SPAWN.z)).toBe(true);
    expect(P.pathGap(P.HOLLOW_SPAWN.x, P.HOLLOW_SPAWN.z)).toBeLessThanOrEqual(-1); // 1 m inside the lane's edge at least
    expect(P.zoneAt(P.HOLLOW_SPAWN.x, P.HOLLOW_SPAWN.z)).toBe('lane');
  });
  it('joins the paths: the lane reaches the green, and the green reaches the orchard, the patch and the burrow door', () => {
    expect(P.onPath(0, 3)).toBe(true);
    for (const [x, z] of [[-20, 0], [20, 0], [0, -19]]) expect(P.onPath(x, z), `(${x}, ${z})`).toBe(true);
    expect(P.onPath(P.BURROW.x, P.BURROW.z + P.BURROW.r + 0.5), 'the burrow door has a path to it').toBe(true);
    expect(P.GREEN.r).toBeGreaterThan(3);
  });
  it('keeps every tree, pumpkin and the scarecrow off the paths, and everything inside the bounds', () => {
    for (const t of [...P.ringTrees(), ...P.orchardTrees()]) { expect(P.pathGap(t.x, t.z) - 0.42 * t.s, `tree ${t.x},${t.z}`).toBeGreaterThan(1); expect(inside(t.x, t.z), `tree ${t.x},${t.z}`).toBe(true); }
    for (const p of P.pumpkins()) { expect(P.pathGap(p.x, p.z) - p.r, `pumpkin ${p.x},${p.z}`).toBeGreaterThan(0.5); expect(p.x).toBeGreaterThan(P.PATCH.minX); expect(p.x).toBeLessThan(P.PATCH.maxX); }
    expect(P.pathGap(P.SCARECROW.x, P.SCARECROW.z)).toBeGreaterThan(2);
    for (const c of P.hollowColliders()) expect(inside(c.x, c.z), `collider ${c.x},${c.z}`).toBe(true);
    for (const p of P.HOLLOW_POIS) expect(inside(p.x, p.z, 1)).toBe(true);
  });
  it('leaves the arrival, the green and the burrow door clear of every collider, and counts them', () => {
    const cs = P.hollowColliders();
    expect(cs).toHaveLength(33 + 12 + 3 + 23 + 7); // ring, orchard, oak + mound + scarecrow, pumpkins, leaf piles
    for (const [x, z, r] of [[P.HOLLOW_SPAWN.x, P.HOLLOW_SPAWN.z, 1], [0, 0, P.GREEN.r - 0.5], [P.BURROW.x, P.BURROW.z + P.BURROW.r + 0.5, 0.6]]) {
      for (const c of cs) expect(Math.hypot(c.x - x, c.z - z) - c.r, `collider ${c.x},${c.z} at ${x},${z}`).toBeGreaterThan(r);
    }
  });
  it('makes every pumpkin and leaf pile solid where it is drawn (owner 2026-12-10: the cat walked through a pumpkin)', () => {
    const cs = P.hollowColliders();
    for (const p of [...P.pumpkins(), ...P.LEAF_PILES]) expect(cs.some((c) => c.x === p.x && c.z === p.z && c.r >= p.r), `${p.x},${p.z}`).toBe(true);
  });
  it('never sticks her: every open spot (a quarter-metre grid) is joined to the arrival, so the pumpkins close no pocket', () => {
    const area = { bounds: P.HOLLOW_BOUNDS, colliders: P.hollowColliders(), waters: [] };
    const n = 240, at = (i) => P.HOLLOW_BOUNDS.minX + i * 0.25; // the hollow is square, 60 m
    const open = (i, j) => i >= 0 && j >= 0 && i <= n && j <= n && isWalkableAt(area, at(i), at(j));
    const start = [Math.round((P.HOLLOW_SPAWN.x - at(0)) * 4), Math.round((P.HOLLOW_SPAWN.z - at(0)) * 4)];
    const seen = new Set([String(start)]), stack = [start];
    while (stack.length) {
      const [i, j] = stack.pop() ?? start;
      for (const [p, q] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1], [i + 1, j + 1], [i - 1, j - 1], [i + 1, j - 1], [i - 1, j + 1]]) if (!seen.has(`${p},${q}`) && open(p, q)) { seen.add(`${p},${q}`); stack.push([p, q]); }
    }
    const stranded = [];
    for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) if (open(i, j) && !seen.has(`${i},${j}`)) stranded.push([at(i), at(j)]);
    expect(stranded).toEqual([]);
  });
  it('is the same every time (seeded streams: the same trees, the same pumpkins)', () => {
    expect(JSON.stringify(P.ringTrees())).toBe(JSON.stringify(P.ringTrees()));
    expect(JSON.stringify(P.pumpkins())).toBe(JSON.stringify(P.pumpkins()));
  });
  it('is plain data: no THREE, no clock, no Math.random in the plan', () => {
    const src = readSource('src/world/hollowplan.js');
    expect(src).not.toMatch(/from 'three'|Date\.now\(|performance\.now\(|Math\.random\(/);
  });
});

describe('Harvest Hollow: the built place', () => {
  const scene = new THREE.Scene();
  const area = build(scene);
  it('is the plan\'s place: name, bounds, spawn, colliders, the always-evening look, no weather and no strays', () => {
    expect(area.name).toBe('Harvest Hollow');
    expect(area.bounds).toEqual(P.HOLLOW_BOUNDS);
    expect(area.spawn).toEqual(P.HOLLOW_SPAWN);
    expect(area.colliders).toEqual(P.hollowColliders());
    expect(area.evening).toBe(true);
    expect(area.strayCap).toBe(0);
    expect(area.pois).toHaveLength(P.HOLLOW_POIS.length);
  });
  it('draws the ground, the paths, the ring and the stage\'s pieces, in a handful of meshes under a triangle ceiling', () => {
    const names = scene.children.map((c) => c.name);
    expect(names).toContain('pathTrail');
    for (const k of ['hollow:bark', 'hollow:leaves', 'hollowb:apples', 'hollowb:pumpkins', 'hollowb:mound', 'hollowb:cloth']) expect(names, k).toContain(k);
    let tris = 0;
    scene.traverse((o) => { const m = /** @type {THREE.Mesh} */ (o); if (m.isMesh) tris += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3; });
    expect(tris).toBeLessThan(30000);
    expect(scene.children.length).toBeLessThan(40);
  });
  it('has life (slice 2) that disposes cleanly, twice', () => {
    const s = new THREE.Scene(), a = build(s), before = s.children.length;
    const life = a.life({});
    expect(s.children.length).toBe(before + 1);
    expect(() => { life.update(0.016, 0, { x: 0, z: 20 }); life.dispose(); life.dispose(); life.update(0.016, 0, undefined); }).not.toThrow();
    expect(s.children.length).toBe(before);
  });
});

describe('Harvest Hollow: the life (slice 2)', () => {
  const at = (x, z) => ({ x, z });
  it('plans the leaves as plain, deterministic data: the same T gives the same pose, none outside the bounds, none below the ground', () => {
    expect(LP.LEAF_PLAN).toHaveLength(LP.LEAVES.count);
    expect(JSON.stringify(LP.LEAF_PLAN)).toBe(JSON.stringify(LP.LEAF_PLAN));
    for (const T of [0, 3.3, 41.3, 500]) for (let i = 0; i < LP.LEAVES.count; i++) {
      const a = LP.leafPose(i, T, { x: 0, y: 0, z: 0 }), b = LP.leafPose(i, T, { x: 9, y: 9, z: 9 });
      expect(a).toEqual(b);
      expect(inside(a.x, a.z), `leaf ${i} at ${T}`).toBe(true);
      expect(a.y).toBeGreaterThanOrEqual(LP.LEAVES.ground);
      expect(a.y).toBeLessThan(10);
    }
    const early = LP.leafPose(0, 1, { x: 0, y: 0, z: 0 }), later = LP.leafPose(0, 1.5, { x: 0, y: 0, z: 0 });
    expect(early.y).not.toBe(later.y); // they do fall
  });
  it('keeps the animal plan plain: no THREE, no clock, no Math.random in the plans or the drawing', () => {
    for (const f of ['src/world/hollowlifeplan.js', 'src/world/hollowlife.js']) expect(readSource(f), f).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
    expect(readSource('src/world/hollowlifeplan.js')).not.toMatch(/from 'three'/);
  });
  it('stands Burdock by her burrow, off every path and the cart lane, clear of every solid thing', () => {
    expect(P.pathGap(LP.BURDOCK.x, LP.BURDOCK.z) - LP.BURDOCK.radius).toBeGreaterThan(1);
    expect(P.zoneAt(LP.BURDOCK.x, LP.BURDOCK.z)).toBe('burrow');
    expect(Math.hypot(LP.BURDOCK.x - P.BURROW.x, LP.BURDOCK.z - P.BURROW.z)).toBeLessThan(6);
    for (const c of P.hollowColliders()) expect(Math.hypot(c.x - LP.BURDOCK.x, c.z - LP.BURDOCK.z) - c.r - LP.BURDOCK.radius, `collider ${c.x},${c.z}`).toBeGreaterThan(0.4);
    expect(P.pathGap(LP.BURDOCK.x, LP.BURDOCK.z)).toBeGreaterThan(P.PATHS[0].w / 2 + 1); // and the lane is the first path
  });
  it('has Burdock look up at the oak, then at the cat within 10 m, with the apple bubble only then', () => {
    const o = { x: 0, z: 0, yaw: 0, pitch: 0, bob: 0, look: 0, near: false, bubble: null };
    LP.burdockPose(2, at(0, 26), o);
    expect(o).toMatchObject({ near: false, bubble: null, look: 0 });
    expect(o.pitch).toBeLessThan(-0.3); // head up
    const upYaw = o.yaw;
    LP.burdockPose(2, at(0, -15), o);
    expect(o).toMatchObject({ near: true, bubble: 'apple', look: 1, pitch: 0 });
    expect(o.yaw).toBeCloseTo(Math.atan2(0 - LP.BURDOCK.x, -15 - LP.BURDOCK.z), 5);
    expect(o.yaw).not.toBeCloseTo(upYaw, 1);
    LP.burdockPose(2, at(LP.BURDOCK.x, LP.BURDOCK.z + 10), o);
    expect(o.near).toBe(true);
    LP.burdockPose(2, at(LP.BURDOCK.x, LP.BURDOCK.z + 10.1), o);
    expect(o.near).toBe(false);
    LP.burdockPose(2, undefined, o);
    expect(o.bubble).toBeNull();
    expect(Math.abs(LP.burdockPose(1.7, undefined, o).bob)).toBeLessThan(0.05); // she hums, she does not wander
    expect(o.x).toBe(LP.BURDOCK.x);
  });
  it('keeps the squirrel on its orchard branch, never on the ground, watching the cat; the tail flicks and rests', () => {
    const o = { x: 0, y: 0, z: 0, yaw: 0, flick: 0, lift: 0 };
    expect(P.zoneAt(LP.SQUIRREL.x, LP.SQUIRREL.z)).toBe('orchard');
    expect(LP.SQUIRREL.y).toBeGreaterThan(1.5);
    for (let T = 0; T < 60; T += 0.37) { LP.squirrelPose(T, at(0, 20), o); expect([o.x, o.y, o.z]).toEqual([LP.SQUIRREL.x, LP.SQUIRREL.y, LP.SQUIRREL.z]); }
    LP.squirrelPose(2, at(0, 20), o);
    expect(o.yaw).toBeCloseTo(Math.atan2(0 - LP.SQUIRREL.x, 20 - LP.SQUIRREL.z), 0);
    let flicked = false, rested = false;
    for (let T = 0; T < 9; T += 0.05) { LP.squirrelPose(T, undefined, o); if (Math.abs(o.flick) > 0.1) flicked = true; if (o.flick === 0) rested = true; }
    expect(flicked && rested).toBe(true);
  });
  it('draws leaves, Burdock, her bubble, the squirrel and its branch; moves with the clock; holds still under reduced motion', () => {
    const run = (reducedMotion) => {
      const s = new THREE.Scene(), life = build(s).life({ reducedMotion });
      const pts = () => Array.from(/** @type {THREE.Points} */ (life.group.getObjectByName('hollow:leaves-falling')).geometry.attributes.position.array).join();
      const first = pts();
      for (let i = 0; i < 40; i++) life.update(0.1, i * 0.1, at(-3, -14));
      const out = { first, last: pts(), names: life.group.children.map((c) => c.name), bubble: life.state().bubble, look: life.state().burdockLook, sq: /** @type {THREE.Object3D} */ (life.group.getObjectByName('hollow:squirrel')).rotation.y };
      life.dispose();
      return out;
    };
    const live = run(false), held = run(true);
    for (const k of ['hollow:leaves-falling', 'hollow:burdock', 'hollow:burdock:bubble', 'hollow:squirrel', 'hollow:squirrel:branch']) expect(live.names, k).toContain(k);
    expect(live.last).not.toBe(live.first);
    expect(held.last).toBe(held.first);
    expect(live.bubble).toBe('apple');
    expect(held.bubble).toBe('apple'); // the bubble is not motion
  });
  it('is the plan\'s numbers: the leaf pool is one draw under the stage\'s budget', () => {
    const s = new THREE.Scene(), life = build(s).life({});
    let draws = 0;
    life.group.traverse((o) => { if (/** @type {THREE.Mesh} */ (o).isMesh || /** @type {THREE.Points} */ (o).isPoints || /** @type {THREE.Sprite} */ (o).isSprite) draws++; });
    expect(draws).toBeLessThanOrEqual(8); // leaves, Burdock (2), bubble, branch, squirrel (2)
    life.dispose();
  });
});

describe('Harvest Hollow: the seams', () => {
  it('is its own lazy download, with one stage, behind ?hollow=1 and nothing else', async () => {
    expect(typeof AREA_LOADERS.hollow).toBe('function');
    expect(AREA_ENTRY_MODULES.hollow).toEqual(['src/world/hollow.js']);
    const search = (q) => { globalThis.location = /** @type {Location} */ (/** @type {unknown} */ ({ search: q })); return devWorldShortcut(); };
    try {
      expect(search('?hollow=1')).toBe('hollow');
      expect(search('')).toBeNull();
      expect(search('?hollow=0')).toBeNull();
      expect(search('?snowville=1')).toBeNull();
    } finally { delete (/** @type {any} */ (globalThis)).location; }
  });
  it('has no catalog row, map place or story yet; its walk count is reserved (src/reservedplaces.js)', async () => {
    const { readFileSync } = await import('node:fs');
    const row = JSON.parse(readFileSync(new URL('../features/worlds.json', import.meta.url), 'utf8')).worlds.find((/** @type {{ id: string }} */ r) => r.id === 'hollow');
    expect(row).toMatchObject({ budget: 'staged', gate: null, flag: null, storyPlace: false, storyRecord: null, walksKey: 'hollow', map: null });
  });
});

describe('Harvest Hollow: today\'s errands', () => {
  it('offers only errands that can be finished here (no scenics, yarn ball, finds, boxes or villagers yet)', () => {
    const area = build(new THREE.Scene());
    expect(GOAL_POOL.filter((g) => goalFits(g, area)).map((g) => g.type).sort()).toEqual(['critter', 'friend', 'photo', 'treasure']);
    for (const r of [0, 0.3, 0.6, 0.99]) expect(createGoals(() => r, area).goals).toHaveLength(3);
  });
});
