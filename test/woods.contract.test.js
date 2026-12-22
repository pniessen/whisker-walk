// The Woods contract: each beauty pass adds rows HERE, not a new test file (docs/test-diet.md).
// Landmark and walls pass (src/world/woodslandmark.js): the Great Oak's grown trunk and the fallen log, each ONE vertex-coloured mesh in place of the plain cylinder.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { greatOakTrunkGeometry, fallenLogGeometry, dressGreatOak, dressFallenLog, landmarkTier } from '../src/world/woodslandmark.js';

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
  it('LOW draws at most half, and LITE leaves the plain trunk', () => {
    expect(tris(greatOakTrunkGeometry(true))).toBeLessThanOrEqual(tris(greatOakTrunkGeometry()) / 2);
    expect(landmarkTier('lite')).toBe('none');
    expect(landmarkTier('low')).toBe('low');
    expect(landmarkTier({ rung: 5 })).toBe('none');
    const oak = new THREE.Group();
    const plain = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.35, 2, 6, 1, true), new THREE.MeshBasicMaterial());
    oak.add(plain);
    const before = plain.geometry;
    dressGreatOak(oak, { quality: 'lite' });
    expect(plain.geometry).toBe(before);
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
    expect(tris(fallenLogGeometry(5))).toBeLessThanOrEqual(700);
    expect(tris(fallenLogGeometry(5, true))).toBeLessThanOrEqual(tris(fallenLogGeometry(5)) / 2);
    const log = new THREE.Group();
    log.add(new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 5, 8), new THREE.MeshBasicMaterial()), new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 0.4, 6), new THREE.MeshBasicMaterial()));
    const stub = log.children[1];
    dressFallenLog(log, 5, { quality: 'lite' });
    expect(log.children[0].material.vertexColors).not.toBe(true);
    dressFallenLog(log, 5);
    expect(log.children).toHaveLength(2);
    expect(log.children[1]).toBe(stub);
    expect(log.children[0].material.vertexColors).toBe(true);
  });
});
