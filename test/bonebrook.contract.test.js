// The Bonebrook Valley contract: every pass's guarantees in one file (docs/test-diet.md). A NEW PASS ADDS ROWS HERE, not a new test file.
// Slice 2 (the life): the herd's plan, Digby, the life's disposal. Slice 1 (the place): the plan's numbers, that the cat's arrival is on a path, that nothing solid sits on a path, and that the built place is what the plan says.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { readSource } from './helpers/readsrc.js';
import * as P from '../src/world/bonebrookplan.js';
import * as H from '../src/world/bonebrookherd.js';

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
  it('has a life (slice 2) that updates without a cat and disposes cleanly', () => {
    const life = area.life({ reducedMotion: false });
    expect(() => { life.update(0.016, 0); life.dispose(); }).not.toThrow();
  });
  it('offers only errands that can be finished here', () => {
    expect(GOAL_POOL.filter((g) => goalFits(g, area)).map((g) => g.type).sort()).toEqual(['critter', 'friend', 'photo', 'treasure']);
    for (const r of [0, 0.3, 0.6, 0.99]) expect(createGoals(() => r, area).goals).toHaveLength(3);
  });
});

describe('Bonebrook Valley: the life (slice 2)', () => {
  const pose = (i, t) => H.poseAt(i, t, { x: 0, z: 0, yaw: 0, graze: 0, stride: 0 });
  const times = Array.from({ length: 400 }, (_, k) => k * 2.7); // about 18 minutes of walking, past every route's lap
  const lifeIn = (scene, ctx) => build(scene).life({ reducedMotion: false, ...ctx });
  it('is plain data and deterministic: the same T gives the same poses, and the herd is Dottie and three more', () => {
    expect(H.DINOS.map((d) => d.name)).toEqual(['Dottie', 'Mama', 'Grandfather', 'Auntie']);
    expect(H.DINOS[H.DOTTIE].size).toBeLessThan(Math.min(...H.DINOS.slice(1).map((d) => d.size))); // she is the young one
    for (let i = 0; i < H.DINOS.length; i++) for (const t of [0, 7.3, H.STILL_T, 301.7]) {
      expect(JSON.stringify(pose(i, t))).toBe(JSON.stringify(pose(i, t)));
      expect(Object.values(pose(i, t)).every(Number.isFinite)).toBe(true);
    }
  });
  it('has no THREE import, no Math.random and no clock in the plan', () => {
    expect(readSource('src/world/bonebrookherd.js')).not.toMatch(/from 'three'|Date\.now\(|new Date|performance\.now\(|Math\.random\(/);
    expect(readSource('src/world/bonebrooklife.js')).not.toMatch(/Math\.random\(|Date\.now\(|performance\.now\(|localStorage|SAVE_FORMAT/);
  });
  it('never stands on a path, in the brook or against a wall or a solid thing, and is never near the arrival (3 m), over many minutes', () => {
    for (let i = 0; i < H.DINOS.length; i++) for (const t of times) {
      const p = pose(i, t), at = `${H.DINOS[i].name} at t=${t} (${p.x.toFixed(1)}, ${p.z.toFixed(1)})`;
      expect(P.onPath(p.x, p.z), at).toBe(false);
      expect(P.pathGap(p.x, p.z), at).toBeGreaterThan(2.5);
      expect(P.brookGap(p.x, p.z), at).toBeGreaterThan(2.5);
      expect(inside(p.x, p.z, 5), at).toBe(true);
      expect(Math.hypot(p.x - P.BONEBROOK_SPAWN.x, p.z - P.BONEBROOK_SPAWN.z), at).toBeGreaterThan(3);
      for (const c of P.bonebrookColliders()) expect(Math.hypot(c.x - p.x, c.z - p.z), `${at} near collider ${c.x},${c.z}`).toBeGreaterThan(c.r + 1);
    }
  });
  it('moves slowly (never over a metre a second) and keeps clear of the others', () => {
    for (let i = 0; i < H.DINOS.length; i++) for (const t of times.slice(0, 120)) {
      const a = pose(i, t), b = pose(i, t + 0.5);
      expect(Math.hypot(b.x - a.x, b.z - a.z) / 0.5).toBeLessThan(1);
    }
    for (const t of times) for (let i = 0; i < H.DINOS.length; i++) for (let j = i + 1; j < H.DINOS.length; j++) {
      const a = pose(i, t), b = pose(j, t);
      expect(Math.hypot(a.x - b.x, a.z - b.z), `${i} and ${j} at ${t}`).toBeGreaterThan(5);
    }
  });
  it('draws the herd as one body mesh and one neck mesh (instanced, flat), with Digby, in a few hundred triangles', () => {
    const scene = new THREE.Scene(), a = build(scene), before = scene.children.length;
    const life = a.life({ reducedMotion: false });
    const g =scene.getObjectByName('bonebrook:life');
    expect(g).toBeDefined();
    const inst = [];
    g.traverse((o) => { if (o.isInstancedMesh) inst.push(o); });
    expect(inst.map((m) => m.name).sort()).toEqual(['bonebrook:dino-bodies', 'bonebrook:dino-necks']);
    for (const m of inst) expect(m.count).toBe(H.DINOS.length);
    expect(g.getObjectByName('bonebrook:digby')).toBeDefined();
    expect(life.triangles()).toBeGreaterThan(500);
    expect(life.triangles()).toBeLessThan(2500);
    life.dispose();
    expect(scene.children).toHaveLength(before);
  });
  it('holds still under reduced motion (T stays put, Digby does not blink) and runs otherwise', () => {
    const still = lifeIn(new THREE.Scene(), { reducedMotion: true }), live = lifeIn(new THREE.Scene());
    const t0 = still.clockT();
    for (let k = 0; k < 200; k++) { still.update(0.05, 0, { x: 0, z: 25 }); live.update(0.05, 0, { x: 0, z: 25 }); expect(still.digby.eyesShut()).toBe(false); }
    expect(still.clockT()).toBe(t0);
    expect(live.clockT()).toBeGreaterThan(t0 + 9);
    still.dispose(); live.dispose();
  });
  it('Digby blinks now and then, and turns his head toward the cat within 10 m (and not beyond)', () => {
    const life = lifeIn(new THREE.Scene());
    let blinks = 0;
    for (let k = 0; k < 800; k++) { life.update(0.05, 0, { x: 0, z: 25 }); if (life.digby.eyesShut()) blinks++; }
    expect(blinks).toBeGreaterThan(0);
    expect(blinks).toBeLessThan(150);
    expect(life.digby.looking()).toBe(false);
    expect(life.digby.head()).toBeCloseTo(0, 5);
    const cat = { x: life.digby.x - 6, z: life.digby.z + 6 }; // within 10 m, off to one side of where he looks
    for (let k = 0; k < 60; k++) life.update(0.05, 0, cat);
    expect(life.digby.looking()).toBe(true);
    expect(Math.abs(life.digby.head())).toBeGreaterThan(0.2);
    expect(Math.abs(life.digby.head())).toBeLessThanOrEqual(1.2 + 1e-6);
    for (let k = 0; k < 120; k++) life.update(0.05, 0, { x: 0, z: 25 }); // she walks away: he goes back to his work
    expect(life.digby.head()).toBeCloseTo(0, 1);
    life.dispose();
  });
  it('plays the game\'s own soft thump for a close step, never under reduced motion, and needs no audio object', () => {
    const thumps = [], audio = { landThump: () => thumps.push(1) };
    const loud = lifeIn(new THREE.Scene(), { audio }), mute = lifeIn(new THREE.Scene(), { reducedMotion: true, audio }), bare = lifeIn(new THREE.Scene());
    const cat = { x: -12, z: 21 }; // in the west meadow
    for (let k = 0; k < 4000; k++) { loud.update(0.05, 0, cat); mute.update(0.05, 0, cat); bare.update(0.05, 0, cat); }
    expect(thumps.length).toBeGreaterThan(0);
    expect(thumps.length).toBe(loud.thumps());
    expect(mute.thumps()).toBe(0);
    expect(thumps.length).toBeLessThan(40); // soft and rare: one a dinosaur in a beat at most
    for (const l of [loud, mute, bare]) l.dispose();
  });
  it('disposes cleanly twice and leaves nothing in the scene; adds nothing solid', () => {
    const scene = new THREE.Scene(), a = build(scene), before = scene.children.length;
    const life = a.life({ reducedMotion: false });
    expect(scene.children.length).toBe(before + 1);
    life.update(0.016, 0, { x: 0, z: 25 });
    expect(() => { life.dispose(); life.dispose(); }).not.toThrow();
    expect(scene.children.length).toBe(before);
    expect(a.colliders).toEqual(P.bonebrookColliders());
    expect(a.collectibles).toEqual([]);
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
  it('adds no save key (main already reserves its walk count) and no story record; its map step puts it on the street places behind its flag (the manifest row says so)', async () => {
    const { readFileSync } = await import('node:fs');
    const row = JSON.parse(readFileSync(new URL('../features/worlds.json', import.meta.url), 'utf8')).worlds.find((/** @type {{ id: string }} */ r) => r.id === 'bonebrook');
    expect(row).toMatchObject({ budget: 'staged', gate: null, flag: 'bonebrook', storyPlace: false, storyRecord: null, walksKey: 'bonebrook', map: { node: 'bonebrook', table: 'STREET_PLACES' } });
  });
});
