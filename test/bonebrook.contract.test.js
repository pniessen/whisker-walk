// The Bonebrook Valley contract: every pass's guarantees in one file (docs/test-diet.md). A NEW PASS ADDS ROWS HERE, not a new test file.
// Slice 1 (the place): the plan's numbers, that the cat's arrival is on a path, that nothing solid sits on a path, and that the built place is what the plan says.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { readSource } from './helpers/readsrc.js';
import * as P from '../src/world/bonebrookplan.js';

stubCanvasDocument();
const { loadBonebrookStages } = await import('../src/world/bonebrookstages.js');
await loadBonebrookStages();
const { build } = await import('../src/world/bonebrook.js');
const { AREA_LOADERS, AREA_ENTRY_MODULES } = await import('../src/world/areas.js');
const { devWorldShortcut } = await import('../src/devworlds.js');
const { createGoals, GOAL_POOL, goalFits } = await import('../src/goals.js');

const inside = (x, z, m = 0) => x >= P.BONEBROOK_BOUNDS.minX + m && x <= P.BONEBROOK_BOUNDS.maxX - m && z >= P.BONEBROOK_BOUNDS.minZ + m && z <= P.BONEBROOK_BOUNDS.maxZ - m;

describe('Bonebrook Valley: the plan', () => {
  it('names the place and pins the numbers (68 x 64 m, the spawn on the lakeside trail, the landmarks and zones)', () => {
    expect(P.BONEBROOK_NAME).toBe('Bonebrook Valley');
    expect(P.BONEBROOK_BOUNDS).toEqual({ minX: -34, maxX: 34, minZ: -32, maxZ: 32 });
    expect(P.BONEBROOK_SPAWN).toEqual({ x: 0, z: 25 });
    expect(P.ZONES.map((z) => z.id)).toEqual(['trail', 'brook', 'crossroads', 'cliff', 'tent', 'ribs', 'nest', 'pass']);
    expect(P.SKELETON).toEqual({ x: -17, z: -26.5, y: 3 });
    expect(P.TENT).toEqual({ x: 21, z: -4, w: 4.6, l: 4.4, h: 3 });
    expect(P.FRAME).toEqual({ x: 14.5, z: 0.4, w: 4.6, d: 2.4 });
    expect(P.NEST).toEqual({ x: -19.2, z: 0, r: 1.5 });
    expect(P.LOOKOUT).toEqual({ x: 25, z: -18, r: 3.4 });
    expect(P.ribArches()).toHaveLength(5);
    expect(P.STEPPING_STONES).toHaveLength(5);
    expect(P.FOOTPRINTS).toHaveLength(10);
    expect(P.treeFerns()).toHaveLength(22);
    expect(P.ferns()).toHaveLength(90);
  });
  it('puts the cat\'s arrival ON a path (the lakeside trail), inside the bounds', () => {
    expect(inside(P.BONEBROOK_SPAWN.x, P.BONEBROOK_SPAWN.z, 1)).toBe(true);
    expect(P.onPath(P.BONEBROOK_SPAWN.x, P.BONEBROOK_SPAWN.z)).toBe(true);
    expect(P.pathGap(P.BONEBROOK_SPAWN.x, P.BONEBROOK_SPAWN.z)).toBeLessThanOrEqual(-1);
    expect(P.zoneAt(P.BONEBROOK_SPAWN.x, P.BONEBROOK_SPAWN.z)).toBe('trail');
  });
  it('joins the paths: the trail crosses the brook to the crossroads, and from there to the cliff, the nest, the tent and the pass', () => {
    for (const [x, z] of [[0, 8.5], [0, -4], [-15, -22], [-17, 0], [17, -4], [16, -30]]) expect(P.onPath(x, z), `(${x}, ${z})`).toBe(true);
    expect(P.brookGap(0, 8.5), 'the trail goes through the water').toBeLessThan(0);
    for (const s of P.STEPPING_STONES) expect(P.onPath(s.x, s.z) && P.brookGap(s.x, s.z) < 0.8, `stone ${s.x},${s.z}`).toBe(true);
    expect(P.brookGap(P.BONEBROOK_SPAWN.x, P.BONEBROOK_SPAWN.z)).toBeGreaterThan(5);
  });
  it('keeps every solid thing off the middle of the paths, and everything inside the bounds', () => {
    for (const c of P.bonebrookColliders()) expect(inside(c.x, c.z), `collider ${c.x},${c.z}`).toBe(true);
    // (walk each path's middle line: a cat (0.3 m) must get through everywhere inside the bounds)
    for (const g of P.PATHS) {
      for (const [ax, az, bx, bz] of g.segs) {
        const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.25);
        for (let i = 0; i <= n; i++) {
          const x = ax + ((bx - ax) * i) / n, z = az + ((bz - az) * i) / n;
          if (!inside(x, z)) continue;
          for (const c of P.bonebrookColliders()) expect(Math.hypot(c.x - x, c.z - z) - c.r, `collider ${c.x},${c.z} on the path at ${x},${z}`).toBeGreaterThan(0.35);
        }
      }
    }
    for (const t of [...P.treeFerns(), ...P.ferns()]) { expect(P.pathGap(t.x, t.z)).toBeGreaterThan(0.3); expect(P.brookGap(t.x, t.z)).toBeGreaterThan(0.5); }
    for (const p of P.BONEBROOK_POIS) expect(inside(p.x, p.z, 1)).toBe(true);
  });
  it('can be walked: from the arrival she reaches every landmark and every place of interest', () => {
    const cs = P.bonebrookColliders(), step = 0.5, R = 0.3;
    const free = (x, z) => inside(x, z) && cs.every((c) => Math.hypot(c.x - x, c.z - z) >= c.r + R);
    const seen = new Set([`${P.BONEBROOK_SPAWN.x},${P.BONEBROOK_SPAWN.z}`]), queue = [[P.BONEBROOK_SPAWN.x, P.BONEBROOK_SPAWN.z]];
    while (queue.length) {
      const [x, z] = queue.pop();
      for (const [dx, dz] of [[step, 0], [-step, 0], [0, step], [0, -step]]) {
        const nx = x + dx, nz = z + dz, k = `${nx},${nz}`;
        if (!seen.has(k) && free(nx, nz)) { seen.add(k); queue.push([nx, nz]); }
      }
    }
    for (const p of P.BONEBROOK_POIS) expect(seen.has(`${p.x},${p.z}`), `poi ${p.x},${p.z}`).toBe(true);
    for (const [x, z] of [[-16, -23], [18, -4], [-17, 0], [16, -29]]) expect(seen.has(`${x},${z}`), `(${x}, ${z})`).toBe(true);
  });
  it('is the same every time, and plain data: no THREE, no clock, no Math.random in the plan', () => {
    expect(JSON.stringify([P.wallColumns(), P.ferns()])).toBe(JSON.stringify([P.wallColumns(), P.ferns()]));
    expect(readSource('src/world/bonebrookplan.js')).not.toMatch(/from 'three'|Date\.now\(|performance\.now\(|Math\.random\(/);
  });
});

describe('Bonebrook Valley: the built place', () => {
  const scene = new THREE.Scene();
  const area = build(scene);
  it('is the plan\'s place: name, bounds, spawn, colliders and places of interest', () => {
    expect(area.name).toBe('Bonebrook Valley');
    expect(area.bounds).toEqual(P.BONEBROOK_BOUNDS);
    expect(area.spawn).toEqual(P.BONEBROOK_SPAWN);
    expect(area.colliders).toEqual(P.bonebrookColliders());
    expect(area.pois).toHaveLength(6);
    expect(area.waters).toEqual([]); // the brook is shallow: no swimming
  });
  it('draws the ground, the paths, the cliffs and the stage\'s landmarks, in a handful of meshes under the 45k triangle budget', () => {
    const names = scene.children.map((c) => c.name);
    expect(names).toContain('pathTrail');
    for (const k of ['bonebrook:cliffs', 'bonebrook:brook', 'bonebrook:stones', 'bonebrookb:bones', 'bonebrookb:canvas', 'bonebrookb:eggs', 'bonebrookb:prints', 'bonebrookb:fronds']) expect(names, k).toContain(k);
    let tris = 0;
    scene.traverse((o) => { const m = /** @type {THREE.Mesh} */ (o); if (m.isMesh) tris += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3; });
    expect(tris).toBeLessThan(45000);
    expect(scene.children.length).toBeLessThan(40);
  });
  it('life is quiet in slice 1 (no dinosaurs, no Digby yet) and disposes cleanly', () => {
    const life = area.life();
    expect(() => { life.update(); life.dispose(); }).not.toThrow();
  });
  it('offers only errands that can be finished here', () => {
    expect(GOAL_POOL.filter((g) => goalFits(g, area)).map((g) => g.type).sort()).toEqual(['critter', 'friend', 'photo', 'treasure']);
    for (const r of [0, 0.3, 0.6, 0.99]) expect(createGoals(() => r, area).goals).toHaveLength(3);
  });
});

describe('Bonebrook Valley: the seams', () => {
  it('is its own lazy download, with one stage, behind ?bonebrook=1 and nothing else', () => {
    expect(typeof AREA_LOADERS.bonebrook).toBe('function');
    expect(AREA_ENTRY_MODULES.bonebrook).toEqual(['src/world/bonebrook.js']);
    const search = (q) => { globalThis.location = /** @type {Location} */ (/** @type {unknown} */ ({ search: q })); return devWorldShortcut(); };
    try {
      expect(search('?bonebrook=1')).toBe('bonebrook');
      expect(search('')).toBeNull();
      expect(search('?bonebrook=0')).toBeNull();
      expect(search('?hollow=1')).toBe('hollow');
    } finally { delete (/** @type {any} */ (globalThis)).location; }
  });
  it('adds no save key (main already reserves its walk count), no catalog row, no story record (the manifest row says so)', async () => {
    const { readFileSync } = await import('node:fs');
    const row = JSON.parse(readFileSync(new URL('../features/worlds.json', import.meta.url), 'utf8')).worlds.find((/** @type {{ id: string }} */ r) => r.id === 'bonebrook');
    expect(row).toMatchObject({ budget: 'staged', gate: null, flag: null, storyPlace: false, storyRecord: null, walksKey: 'bonebrook', map: null });
  });
});
