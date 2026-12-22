// The Woods contract: each beauty pass's guarantees in one file (docs/test-diet.md). A NEW PASS ADDS ROWS HERE, not a new test file.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();
const { WOODS_WATERS, WOODS_PATHS } = await import('../src/world/woods.js');
const { addWoodsWater, waterSpots } = await import('../src/world/woodswater.js');
const { waterClearance } = await import('../src/world/water.js');
const { segDist } = await import('../src/segdist.js');

const made = (/** @type {unknown} */ quality, reducedMotion = false, colliders = /** @type {{ x: number, z: number, r: number }[]} */ ([])) => {
  const scene = new THREE.Scene();
  const w = addWoodsWater(scene, { waters: WOODS_WATERS, colliders, quality, reducedMotion });
  return { scene, w };
};
const tris = (/** @type {THREE.Scene} */ s) => s.children.reduce((n, m) => n + ((/** @type {THREE.Mesh} */ (m)).geometry?.index?.count ?? 0) / 3, 0);
const snap = (/** @type {THREE.Scene} */ s) => JSON.stringify(s.children.map((m) => Array.from((/** @type {THREE.Mesh} */ (m)).geometry.attributes.position.array)));

describe('The Woods: water and weather (the nature kit: damp banks, lilies, weed)', () => {
  it('draws two meshes, within 2,500 triangles, the same every time', () => {
    const a = made('high'), b = made('high');
    expect(a.scene.children).toHaveLength(2);
    expect(tris(a.scene)).toBeLessThanOrEqual(2500);
    expect(tris(a.scene)).toBeGreaterThan(800);
    expect(snap(a.scene)).toBe(snap(b.scene));
  });
  it('keeps every lily and weed clump in the water, off the bridge and the stones, off every path and collider', () => {
    const colliders = [{ x: -20, z: -11, r: 0.5 }];
    const { pads, weed } = waterSpots(WOODS_WATERS, colliders);
    expect(pads.length).toBeGreaterThan(9);
    expect(pads.length).toBeLessThanOrEqual(18);
    expect(weed.length).toBeLessThanOrEqual(4);
    for (const p of [...pads, ...weed]) {
      expect(waterClearance(WOODS_WATERS, p.x, p.z), `${p.x},${p.z} in the water`).toBeLessThan(-0.3);
      expect(Math.min(...WOODS_PATHS.map((s) => segDist(p.x, p.z, s[0], s[1], s[2], s[3]))), `${p.x},${p.z} off the paths`).toBeGreaterThan(1.5);
      expect(Math.abs(p.x), 'inside the map').toBeLessThan(50);
      expect(Math.hypot(p.x + 20, p.z + 11), 'off the collider').toBeGreaterThan(0.9);
      expect(p.x > -7.2 && p.x < -1.8 && p.z > -17 && p.z < -6, 'off the log bridge').toBe(false);
    }
    expect(JSON.stringify(waterSpots(WOODS_WATERS, colliders))).toBe(JSON.stringify({ pads, weed }));
  });
  it('draws half or less at LOW, nothing at LITE, and no meshes added by LITE', () => {
    const hi = tris(made('high').scene), lo = tris(made({ name: 'low', rung: 3 }).scene);
    expect(lo).toBeLessThanOrEqual(hi * 0.5);
    expect(lo).toBeGreaterThan(0);
    expect(made({ name: 'low', rung: 5 }).scene.children).toHaveLength(0);
    expect(made('lite').scene.children).toHaveLength(0);
  });
  it('holds one still frame under reduced motion, whatever the clock says, and cleans up on dispose', () => {
    const { scene, w } = made('high', true);
    const before = snap(scene);
    for (const t of [0, 7, 123.4]) w.update(t);
    expect(snap(scene)).toBe(before);
    w.dispose();
    expect(scene.children).toHaveLength(0);
    const moving = made('high', false);
    const m0 = snap(moving.scene);
    moving.w.update(3.1);
    expect(snap(moving.scene)).not.toBe(m0);
    expect(Array.from((/** @type {THREE.Mesh} */ (moving.scene.children[0])).geometry.attributes.position.array).every(Number.isFinite)).toBe(true);
  });
});
