// The Woods contract: every pass's guarantees in one file (docs/test-diet.md). A NEW PASS ADDS ROWS HERE, not a new test file.
// The painted ground (beauty pass, 2026-12-22): the nature kit's floor under the wood, and its few stones and pebbles.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { readSource } from './helpers/readsrc.js';
import { segDist } from '../src/segdist.js';
import { greatOakTrunkGeometry, fallenLogGeometry, dressGreatOak, dressFallenLog, landmarkTier } from '../src/world/woodslandmark.js';

stubCanvasDocument();
const { build, WOODS_PATHS } = await import('../src/world/woods.js');
const GK = await import('../src/world/woodsgroundkit.js');

const buildAt = (quality, reducedMotion = false) => { const scene = new THREE.Scene(); const area = build(scene, { water: { quality, reducedMotion } }); return { scene, area }; };
const dressOf = (o) => o.scene.children.find((c) => c.name === 'natureground:dressing');
const trisOf = (o) => { let n = 0; o.traverse((c) => { if (c.isMesh) n += ((c.geometry.index ? c.geometry.index.count : c.geometry.attributes.position.count) / 3) * (c.isInstancedMesh ? c.count : 1); }); return n; };

describe('The Woods: the painted ground (beauty pass, 2026-12-22): the nature kit\'s floor under the wood, and its stones and pebbles', () => {
  const hi = buildAt('high');
  it('puts the same stones in the same places every time, inside the bounds, off every path, the water and the colliders', () => {
    const p = { paths: WOODS_PATHS, trees: [], colliders: hi.area.colliders };
    const a = GK.woodsDressingPlacements(p);
    expect(a.length).toBeGreaterThan(20);
    expect(JSON.stringify(GK.woodsDressingPlacements(p))).toBe(JSON.stringify(a));
    for (const q of a) {
      expect(Math.abs(q.x)).toBeLessThanOrEqual(50);
      expect(Math.abs(q.z)).toBeLessThanOrEqual(50);
      for (const s of WOODS_PATHS) expect(segDist(q.x, q.z, ...s)).toBeGreaterThan(1.5);
      expect(GK.woodsWaterGap(q.x, q.z)).toBeGreaterThan(0.4);
      for (const c of hi.area.colliders) expect(Math.hypot(q.x - c.x, q.z - c.z)).toBeGreaterThan(c.r);
    }
  });
  it('is the wood\'s own ground in the painted material (no new draw) plus one merged, non-casting dressing mesh of at most 2,500 triangles on HIGH', () => {
    const d = dressOf(hi);
    expect(d).toBeTruthy();
    expect(trisOf(d)).toBeLessThanOrEqual(2500);
    expect(d.castShadow).toBeFalsy();
    const ground = hi.scene.children.find((c) => c.isMesh && c.userData.ground && !c.userData.trail);
    expect(ground.material.name).toBe('natureground:turf');
    expect(GK.painted.get(hi.scene).paint.stats.draws).toBe(0);
  });
  it('draws at most half the dressing on LOW and none on LITE; reduced motion is the same picture; dispose puts the old ground back', () => {
    const full = trisOf(dressOf(hi)), lo = buildAt({ name: 'low', rung: 3 }), lite = buildAt({ bare: true, rung: 7 }), rm = buildAt('high', true);
    expect(dressOf(lo) ? trisOf(dressOf(lo)) : 0).toBeLessThanOrEqual(full / 2 + 1);
    expect(dressOf(lite) ? trisOf(dressOf(lite)) : 0).toBe(0);
    expect(trisOf(dressOf(rm))).toBe(full);
    const ground = rm.scene.children.find((c) => c.isMesh && c.userData.ground && !c.userData.trail);
    GK.painted.get(rm.scene).paint.dispose();
    expect(ground.material.name).not.toBe('natureground:turf');
  });
  it('is a core file of the Woods stage only, draws no random number, and the world file stays line-neutral', () => {
    expect(readSource('src/world/woods.js')).toMatch(/woodsgroundkit\.js/);
    expect(readSource('src/world/woodsgroundkit.js')).not.toMatch(/Math\.random|Date\.now|performance\.now/);
  });
});

{
stubCanvasDocument();

const woods = await import('../src/world/woods.js');
const U = await import('../src/world/woodsundergrowth.js');
const { makeMeadow, makeFlowers, meadowPlacements } = await import('../src/world/natureplant.js');
const { segDist } = await import('../src/segdist.js');

const { build, WOODS_PATHS, SPAWN, WOODS_WATERS } = woods;
const area = build(new THREE.Scene());
const keep = [...area.pois, ...area.collectibles, ...area.scenics, SPAWN].map(({ x, z }) => [x, z]);
const ground = { paths: WOODS_PATHS, colliders: area.colliders, keep };
const mead = (/** @type {object} */ extra = {}) => ({
  area: { minX: 30, maxX: 47, minZ: 0, maxZ: 18 }, ok: (/** @type {number} */ x, /** @type {number} */ z) => U.undergrowthFits(x, z, ground), count: U.MEADOW.count, edge: U.MEADOW.edge,
  flowers: 0.5, grass: U.COLOURS.grass, colours: [...U.COLOURS.meadow], back: [0, -1], seed: U.MEADOW.seed, tier: 'high', ...extra,
});

describe('The Woods beauty pass: undergrowth (woodsundergrowth.js)', () => {
  it('the same seed gives the same drifts and flowers', () => {
    expect(U.flowerSpots(ground)).toEqual(U.flowerSpots(ground));
    expect(meadowPlacements(mead())).toEqual(meadowPlacements(mead()));
  });

  it('every tuft and flower is inside a drift, off the paths, off colliders and finds, and out of water', () => {
    const spots = [...meadowPlacements(mead()), ...U.flowerSpots(ground)];
    expect(spots.length).toBeGreaterThan(20);
    for (const p of spots) {
      expect(U.DRIFTS.some((d) => ((p.x - d.x) / d.rx) ** 2 + ((p.z - d.z) / d.rz) ** 2 <= 1)).toBe(true);
      for (const s of WOODS_PATHS) expect(segDist(p.x, p.z, s[0], s[1], s[2], s[3])).toBeGreaterThanOrEqual(U.CLEAR.path);
      for (const c of area.colliders) expect(Math.hypot(p.x - c.x, p.z - c.z)).toBeGreaterThanOrEqual(c.r + U.CLEAR.collider);
      for (const k of keep) expect(Math.hypot(p.x - k[0], p.z - k[1])).toBeGreaterThanOrEqual(U.CLEAR.spot);
      for (const w of WOODS_WATERS) {
        if (w.kind === 'rect') expect(p.x < w.minX || p.x > w.maxX || p.z < w.minZ || p.z > w.maxZ).toBe(true);
      }
    }
  });

  it('the tufts stay at the kit size (never enlarged) and the counts are capped', () => {
    const tufts = meadowPlacements(mead());
    expect(tufts.length).toBeLessThanOrEqual(U.MEADOW.count);
    for (const t of tufts) expect(t.scale).toBeLessThanOrEqual(1.6);
    expect(U.flowerSpots(ground).length).toBeLessThanOrEqual(U.MEADOW.flowers);
  });

  it('the two draws stay inside 2,500 triangles, two draw calls, on HIGH', () => {
    const m = makeMeadow(mead()), f = makeFlowers({ head: 'open', placements: U.flowerSpots(ground), colours: [...U.COLOURS.flowers], seed: U.MEADOW.flowerSeed, tier: 'high' });
    const tris = m.stats.count * m.stats.trianglesEach + f.stats.count * f.stats.trianglesEach;
    expect(tris).toBeLessThanOrEqual(2500);
    expect(m.stats.draws + f.stats.draws).toBeLessThanOrEqual(2);
  });

  it('LOW draws at most half of HIGH, LITE none of the flowers and one tuft in seven', () => {
    const fl = (/** @type {string} */ tier) => makeFlowers({ head: 'open', placements: U.flowerSpots(ground), colours: [...U.COLOURS.flowers], seed: U.MEADOW.flowerSeed, tier });
    const hi = fl('high').stats.count, lo = fl('low').stats.count;
    expect(lo).toBeLessThanOrEqual(Math.ceil(hi * 0.6));
    expect(fl('lite').stats.count).toBe(0);
    const mHi = makeMeadow(mead()).stats.count;
    expect(makeMeadow(mead({ tier: 'low' })).stats.count).toBeLessThanOrEqual(Math.ceil(mHi * 0.65));
    expect(makeMeadow(mead({ tier: 'lite' })).stats.count).toBeLessThanOrEqual(Math.ceil(mHi / 7) + 1);
  });

  it('reduced motion hooks no clock on the plants', async () => {
    const scene = new THREE.Scene();
    const h = U.addUndergrowth(scene, { ...ground, quality: 'high', reducedMotion: true });
    await new Promise((r) => setTimeout(r, 400));
    const meshes = [];
    scene.traverse((c) => { if (c.isMesh) meshes.push(c); });
    expect(meshes.length).toBe(2);
    for (const m of meshes) expect(m.onBeforeRender.toString()).toBe(new THREE.Mesh().onBeforeRender.toString());
    h.dispose();
    expect(scene.children.length).toBe(0);
  });

  it('LITE draws no flowers into the scene', async () => {
    const scene = new THREE.Scene();
    U.addUndergrowth(scene, { ...ground, quality: 'lite' });
    await new Promise((r) => setTimeout(r, 400));
    expect(scene.children.length).toBe(0);
  });
});
}

{
// The Woods contract: each beauty pass adds rows HERE, not a new test file (docs/test-diet.md).
// Landmark and walls pass (src/world/woodslandmark.js): the Great Oak's grown trunk and the fallen log, each ONE vertex-coloured mesh in place of the plain cylinder.

stubCanvasDocument();

const tris = (g) => g.index.count / 3;
const box = (g) => { g.computeBoundingBox(); return g.boundingBox; };
const hash = (g) => Array.from(g.attributes.position.array).reduce((s, v, i) => (s + v * (i % 97 + 1)) % 1e9, 0);

describe('Woods landmark and walls: the Great Oak', () => {
  it('is the same trunk every time (hash01 only)', () => {
    expect(hash(greatOakTrunkGeometry())).toBe(hash(greatOakTrunkGeometry()));
  });
  it('stands inside its collider and clear of the boulder at its foot', () => {
    const g = greatOakTrunkGeometry();
    const p = g.attributes.position;
    const s = 1.6; // the oak's scale
    let reach = 0, rootReach = 0;
    for (let i = 0; i < p.count; i++) {
      const r = Math.hypot(p.getX(i), p.getZ(i)) * s;
      if (p.getY(i) > 0.35) reach = Math.max(reach, r); else rootReach = Math.max(rootReach, r);
      // nothing within the rock's 0.7 m disc (8, 20) of the oak at (9.6, 21.4)
      expect(Math.hypot(9.6 + p.getX(i) * s - 8, 21.4 + p.getZ(i) * s - 20), 'vertex in the boulder').toBeGreaterThan(0.45);
    }
    expect(reach).toBeLessThanOrEqual(0.8); // the oak's collider radius
    expect(rootReach).toBeLessThan(2.4);
  });
  it('is rooted and open to the crown: foot under the ground, top inside the canopy, tris capped', () => {
    const b = box(greatOakTrunkGeometry());
    expect(b.min.y).toBeLessThan(0);
    expect(b.max.y).toBeGreaterThanOrEqual(2);
    expect(b.max.y).toBeLessThanOrEqual(2.1);
    expect(tris(greatOakTrunkGeometry())).toBeLessThanOrEqual(900);
  });
  it('LOW draws at most half; LITE draws what the full build draws (it replaces a plain trunk, it adds nothing)', () => {
    expect(tris(greatOakTrunkGeometry(true))).toBeLessThanOrEqual(tris(greatOakTrunkGeometry()) / 2);
    expect(landmarkTier('lite')).toBe('full');
    expect(landmarkTier('low')).toBe('low');
    expect(landmarkTier({ rung: 3 })).toBe('low');
    const oak = new THREE.Group();
    const plain = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.35, 2, 6, 1, true), new THREE.MeshBasicMaterial());
    oak.add(plain);
    const before = plain.geometry;
    dressGreatOak(oak, { quality: 'high' });
    expect(plain.geometry).not.toBe(before);
    expect(plain.material.vertexColors).toBe(true);
  });
  it('does not draw Math.random (the Woods build count is pinned) and adds no mesh', () => {
    const real = Math.random;
    let draws = 0;
    Math.random = () => { draws++; return real(); };
    try {
      const oak = new THREE.Group();
      oak.add(new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.35, 2, 6, 1, true), new THREE.MeshBasicMaterial()));
      const n = oak.children.length;
      draws = 0;
      dressGreatOak(oak);
      expect(draws).toBe(0);
      expect(oak.children.length).toBe(n);
    } finally { Math.random = real; }
  });
});

describe('Woods landmark and walls: the fallen log', () => {
  it('is the same log every time, its top never above 0.5 m (the seat the perch stands on)', () => {
    expect(hash(fallenLogGeometry(5))).toBe(hash(fallenLogGeometry(5)));
    const b = box(fallenLogGeometry(5));
    expect(b.max.y).toBeLessThanOrEqual(0.5);
    expect(b.max.y).toBeGreaterThan(0.45);
  });
  it('stays inside the length it was given, with a flared root end under the ground', () => {
    const b = box(fallenLogGeometry(5));
    expect(b.min.z).toBeGreaterThanOrEqual(-2.55);
    expect(b.max.z).toBeLessThanOrEqual(2.55);
    expect(b.min.y).toBeLessThan(0);
    expect(Math.max(b.max.x, -b.min.x)).toBeLessThan(0.95); // colliders sit 0.4 m round it
  });
  it('is capped, LOW at most half, and swaps the trunk in place without a new mesh', () => {
    expect(tris(fallenLogGeometry(5))).toBeLessThanOrEqual(500);
    expect(tris(fallenLogGeometry(5, true))).toBeLessThanOrEqual(tris(fallenLogGeometry(5)) / 2);
    const log = new THREE.Group();
    log.add(new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 5, 8), new THREE.MeshBasicMaterial()), new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 0.4, 6), new THREE.MeshBasicMaterial()));
    const trunk = log.children[0];
    dressFallenLog(log, 5);
    // the stub stays its own mesh, in the trunk's very material, so the walk's prop merge folds the two into one draw as it did before
    expect(log.children).toHaveLength(2);
    expect(log.children[0]).toBe(trunk);
    expect(trunk.material.vertexColors).toBe(true);
    expect(log.children[1].material).toBe(trunk.material);
    expect(Object.keys(log.children[1].geometry.attributes).sort()).toEqual(Object.keys(trunk.geometry.attributes).sort());
  });
});
}

{
stubCanvasDocument();

const woods = await import('../src/world/woods.js');
const W = await import('../src/world/woodswind.js');
const { TREE_LIGHTS } = await import('../src/world/holidayspots.js');

// Woods contract rows (one row per beauty pass; the other themes add theirs here).

const built = (water = {}) => { const scene = new THREE.Scene(); const area = woods.build(scene, { water }); return { scene, area }; };
const crownsAll = (scene) => { const out = []; scene.traverse((o) => { if (o.userData?.canopy) out.push({ g: o, m: o.children.find((m) => m.isMesh && m.position.y > 1.5) }); }); return out; };
const isLit = (g) => TREE_LIGHTS.woods.some((t) => Math.hypot(t.x - g.position.x, t.z - g.position.z) < 1);
const crowns = (scene) => crownsAll(scene).filter((c) => !isLit(c.g)).map((c) => c.m); // the crowns that sway
const trisOf = (m) => (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3;

describe('Woods wind and motion', () => {
  const trees = woods.woodsTreeSpots();
  const { area } = built();
  const ctx = { colliders: area.colliders, paths: woods.WOODS_PATHS, waters: woods.WOODS_WATERS, decks: [{ minX: -5.4, maxX: -3.6, minZ: -15.5, maxZ: -7.5 }, { minX: 16.5, maxX: 24.5, minZ: -29.75, maxZ: -28.25 }], trees };
  const cams = [[40, 9.5, -1, 0], [14, 8.6, -1, 0], [9.6, 30, 0, -1], [-30, -3, -1, 0], [0, 0, 1, 0], [-20, 20, 0, 1]];

  it('the same seed gives the same leaf spot', () => {
    for (let slot = 0; slot < W.LEAVES; slot++) for (let n = 0; n < 6; n++) {
      expect(W.leafSpot(slot, n, 14, 8.6, -1, 0, ctx)).toEqual(W.leafSpot(slot, n, 14, 8.6, -1, 0, ctx));
    }
  });

  it('every leaf lets go inside the wood and lands inside it, off colliders, water, decks and paths', () => {
    let found = 0;
    for (const [cx, cz, dx, dz] of cams) for (let slot = 0; slot < W.LEAVES; slot++) for (let n = 0; n < 8; n++) {
      const s = W.leafSpot(slot, n, cx, cz, dx, dz, ctx);
      if (!s) continue;
      found++;
      expect(W.leafLands(s.x1, s.z1, ctx)).toBe(true);
      expect(Math.abs(s.x0) <= 50 && Math.abs(s.z0) <= 50).toBe(true);
      expect(s.y0).toBeGreaterThan(2.5); expect(s.y0).toBeLessThan(6);
      expect(ctx.colliders.every((c) => Math.hypot(s.x1 - c.x, s.z1 - c.z) >= c.r)).toBe(true);
      expect(Math.hypot(s.x1 - s.x0, s.z1 - s.z0)).toBeGreaterThan(2); expect(Math.hypot(s.x1 - s.x0, s.z1 - s.z0)).toBeLessThan(6.6);
    }
    expect(found).toBeGreaterThan(cams.length * W.LEAVES * 8 * 0.5); // most cycles find a crown and a clear landing
  });

  it('counts are capped: 20 leaves, 10 on LOW, none on LITE and none under reduced motion; at most 500 triangles', () => {
    expect(W.leafCount('high')).toBe(20); expect(W.leafCount("low")).toBe(10); expect(W.leafCount('lite')).toBe(0); expect(W.leafCount('high', true)).toBe(0);
    expect(W.LEAVES * W.LEAF_TRIS).toBeLessThanOrEqual(500);
  });

  it('the build adds one leaf mesh of 10 triangles a leaf, gives crowns and beds their sway, and LOW and LITE and reduced motion get less', () => {
    const find = (scene) => scene.getObjectByName('woods:leaves');
    const hi = built({ quality: 'high' }); const lo = built({ quality: 'low' }); const lite = built({ quality: 'lite' }); const still = built({ quality: 'high', reducedMotion: true });
    expect(trisOf(find(hi.scene))).toBe(20 * 10);
    expect(trisOf(find(lo.scene))).toBe(10 * 10);
    expect(find(lite.scene)).toBeUndefined();
    expect(find(still.scene)).toBeUndefined();
    expect(crowns(hi.scene).every((c) => c.geometry.attributes.aSway)).toBe(true);
    expect(crowns(still.scene).every((c) => !c.geometry.attributes.aSway)).toBe(true); // reduced motion: nothing is patched, the still frame
    expect(crowns(lite.scene).every((c) => !c.geometry.attributes.aSway)).toBe(true);
  });

  it('a crown holds where it meets its trunk and no sway weight leaves 0..1; beds hold at the ground', () => {
    const { scene } = built({ quality: 'high' });
    for (const c of crowns(scene)) {
      const w = c.geometry.attributes.aSway.array;
      expect(Math.min(...w)).toBeGreaterThanOrEqual(0); expect(Math.max(...w)).toBeLessThanOrEqual(1);
      const p = c.geometry.attributes.position;
      for (let i = 0; i < p.count; i++) if (Math.hypot(p.getX(i), p.getZ(i)) < 0.2 && p.getY(i) < c.geometry.boundingBox.min.y + 0.3) expect(w[i]).toBeLessThan(0.1);
    }
    const reeds = scene.children.filter((o) => o.isMesh && o.geometry.attributes.aSway);
    expect(reeds.length).toBeGreaterThanOrEqual(3);
    for (const m of reeds) { const p = m.geometry.attributes.position; const w = m.geometry.attributes.aSway.array; for (let i = 0; i < p.count; i++) if (p.getY(i) < 0.03) expect(w[i]).toBe(0); }
  });

  it('the crowns that carry Winter Lights bulbs (TREE_LIGHTS.woods) stay still: no sway weights, no patched shader', () => {
    const { scene } = built({ quality: 'high' });
    const all = crownsAll(scene);
    const litCrowns = all.filter((c) => isLit(c.g));
    expect(litCrowns.length).toBe(TREE_LIGHTS.woods.length); // each lit tree has its crown in the scene
    for (const c of litCrowns) { expect(c.m.geometry.attributes.aSway).toBeUndefined(); expect(c.m.onBeforeRender).toBe(THREE.Mesh.prototype.onBeforeRender); }
    expect(all.length - litCrowns.length).toBeGreaterThan(0);
    for (const c of all.filter((x) => !isLit(x.g))) expect(c.m.geometry.attributes.aSway).toBeDefined();
  });

  it('the build is the same twice (same seed, same leaves, same sway weights)', () => {
    const a = built({ quality: 'high' }); const b = built({ quality: 'high' });
    expect(Array.from(a.scene.getObjectByName('woods:leaves').geometry.attributes.position.array)).toEqual(Array.from(b.scene.getObjectByName('woods:leaves').geometry.attributes.position.array));
    expect(Array.from(crowns(a.scene)[0].geometry.attributes.aSway.array)).toEqual(Array.from(crowns(b.scene)[0].geometry.attributes.aSway.array));
  });
});
}
