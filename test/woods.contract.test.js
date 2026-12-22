// The Woods' contract rows: the beauty passes' checks, one row each (docs/pin-tests.md). The wild animals (src/world/woodswildlife.js).
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { build, WOODS_PATHS, WOODS_WATERS } from '../src/world/woods.js';
import { wildSpots, wildFree, wildTier, addWildAnimals } from '../src/world/woodswildlife.js';
import { waterGap } from '../src/world/water.js';
import { segDist } from '../src/segdist.js';

const world = () => ({ colliders: /** @type {{ x: number, z: number, r: number }[]} */ ([]), paths: WOODS_PATHS, waters: WOODS_WATERS, keep: /** @type {number[][]} */ ([[44, 12]]) });
const names = (/** @type {THREE.Object3D} */ s) => { /** @type {THREE.Object3D[]} */ const out = []; s.traverse((o) => { if (o.name === 'woods:wildlife') out.push(o); }); return out; };
const tris = (/** @type {THREE.Object3D} */ o) => { let n = 0; o.traverse((m) => { const g = /** @type {THREE.Mesh} */ (m).geometry; if (g) n += (g.index ? g.index.count : g.attributes.position.count) / 3; }); return n; };

describe('Woods wild animals', () => {
  it('the same seed gives the same spots, and each lies 1-2 m off a path, clear of water and job spots', () => {
    const a = wildSpots(world()), b = wildSpots(world());
    expect(a).toEqual(b);
    expect(a.map((p) => p.kind)).toEqual(['squirrel', 'squirrel', 'hedgehog']);
    for (const p of a) {
      const d = Math.min(...WOODS_PATHS.map((s) => segDist(p.x, p.z, s[0], s[1], s[2], s[3])));
      expect(d).toBeGreaterThanOrEqual(2.5); expect(d).toBeLessThanOrEqual(3.7); // path half-width 1.5: 1 to 2.2 m from its edge
      expect(Math.min(...WOODS_WATERS.map((w) => waterGap(w, p.x, p.z)))).toBeGreaterThan(2.5);
      expect(Math.hypot(p.x - 44, p.z - 12)).toBeGreaterThan(2.5);
      expect(wildFree(world(), p.x, p.z)).toBe(true);
    }
  });
  it('spots keep off colliders and bushes (a spot that would sit in one is moved on)', () => {
    const w = world(), a = wildSpots(w);
    const hit = { ...w, colliders: [{ x: a[0].x, z: a[0].z, r: 0.5 }], bushes: [{ x: a[2].x, z: a[2].z, r: 1 }] };
    const b = wildSpots(hit);
    for (const p of b) { expect(Math.hypot(p.x - a[0].x, p.z - a[0].z) > 1.2 || p !== b.find((q) => q.kind === 'squirrel')).toBe(true); }
    expect(b.find((p) => p.kind === 'hedgehog' && Math.hypot(p.x - a[2].x, p.z - a[2].z) < 1.6)).toBeUndefined();
  });
  it('the tiers: high three animals, LOW at most half the count plus one (two), LITE none', () => {
    const count = (/** @type {unknown} */ q) => { const s = new THREE.Scene(); addWildAnimals(s, { ...world(), quality: q }); return { n: names(s).length, tris: names(s).reduce((t, o) => t + tris(o), 0) }; };
    const hi = count('high'), low = count({ name: 'low', rung: 1 }), lite = count('lite');
    expect(hi.n).toBe(1); expect(hi.tris).toBeLessThanOrEqual(2500); expect(hi.tris).toBeGreaterThan(1500);
    expect(low.n).toBe(1); expect(low.tris).toBeLessThan(hi.tris * 0.75);
    expect(lite.n).toBe(0);
    expect(wildTier({ bare: true })).toBe('lite'); expect(wildTier(undefined)).toBe('high');
  });
  it('reduced motion is one steady frame; otherwise they move with the clock', () => {
    const pos = (/** @type {boolean} */ rm, /** @type {number} */ t) => {
      const s = new THREE.Scene(), g = /** @type {NonNullable<ReturnType<typeof addWildAnimals>>} */ (addWildAnimals(s, { ...world(), quality: 'high', reducedMotion: rm }));
      g.update(t, null);
      const m = /** @type {THREE.Mesh} */ (g.object.children[0]);
      return Array.from(m.geometry.attributes.position.array.slice(0, 600));
    };
    expect(pos(true, 0)).toEqual(pos(true, 9));
    expect(pos(false, 0)).not.toEqual(pos(false, 9));
  });
  it('the world gets exactly one mesh of them: one draw call, no light, no collider', () => {
    const scene = new THREE.Scene();
    const area = build(scene, { water: { quality: 'high' } });
    const found = names(scene);
    expect(found).toHaveLength(1);
    expect(found[0].children.filter((c) => /** @type {THREE.Mesh} */ (c).isMesh)).toHaveLength(1);
    let lights = 0; found[0].traverse((o) => { if (/** @type {THREE.Light} */ (o).isLight) lights++; });
    expect(lights).toBe(0);
    for (const p of wildSpots({ ...world(), colliders: area.colliders })) expect(area.colliders.some((c) => Math.hypot(p.x - c.x, p.z - c.z) < c.r + 0.5)).toBe(false);
  });
});
