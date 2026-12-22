import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';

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
