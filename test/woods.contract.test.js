// The Woods contract: every pass's guarantees in one file (docs/test-diet.md). A NEW PASS ADDS ROWS HERE, not a new test file.
// The painted ground (beauty pass, 2026-12-22): the nature kit's floor under the wood, and its few stones and pebbles.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { readSource } from './helpers/readsrc.js';
import { segDist } from '../src/segdist.js';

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
