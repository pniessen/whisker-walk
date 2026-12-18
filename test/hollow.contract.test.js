// The Harvest Hollow contract: every pass's guarantees in one file (docs/test-diet.md). A NEW PASS ADDS ROWS HERE, not a new test file.
// Slice 1 (the place): the plan's numbers, that the cat's arrival is on a path, that nothing is planted on a path, and that the built place is what the plan says.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { readSource } from './helpers/readsrc.js';
import * as P from '../src/world/hollowplan.js';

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
  it('life is quiet in slice 1 (no Burdock, no jobs, no leaves yet) and disposes cleanly', () => {
    const life = area.life();
    expect(() => { life.update(); life.dispose(); }).not.toThrow();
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
