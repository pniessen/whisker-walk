import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { addPorchGlow, porchGlowGeometry } from '../src/world/neighborhoodglow.js';
import { withLocalUuids } from '../src/world/localuuids.js';

stubCanvasDocument();
const { build } = await import('../src/world/neighborhood.js');

const glowOf = (scene) => scene.getObjectByName('porchGlow');
const walk = (opts) => {
  const scene = new THREE.Scene();
  const area = build(scene);
  const life = area.life({ scene, ...opts });
  return { scene, life };
};

describe('Neighborhood porch and window light (NBH-2)', () => {
  it('is on a dusk walk as one additive mesh that casts nothing, and goes with the walk', () => {
    const { scene, life } = walk({ dusk: true, tier: { name: 'high' } });
    const mesh = glowOf(scene);
    expect(mesh.material.blending).toBe(THREE.AdditiveBlending);
    expect(mesh.material.depthWrite).toBe(false);
    expect(mesh.castShadow).toBe(false);
    expect(mesh.userData.noCast).toBe(true);
    life.dispose();
    expect(glowOf(scene)).toBeUndefined();
  });

  it('is not built by day, on the low tier, or for a life() with no walk', () => {
    expect(glowOf(walk({ dusk: false, tier: { name: 'high' } }).scene)).toBeUndefined();
    expect(glowOf(walk({ dusk: true, tier: { name: 'low' } }).scene)).toBeUndefined();
    expect(addPorchGlow(undefined, [[0, 0]], { dusk: true })).toBeNull();
  });

  it('draws no random number of the walk and is the same every time', () => {
    const real = Math.random;
    Math.random = () => { throw new Error('Math.random'); };
    try {
      const make = () => withLocalUuids('test', () => porchGlowGeometry([[12, 30], [-12, 15]]));
      const a = make();
      const b = make();
      expect([...a.attributes.color.array]).toEqual([...b.attributes.color.array]);
    } finally {
      Math.random = real;
    }
  });

  it('keeps to each house front: floor pools face up, wall halos face the street side and stay on the wall', () => {
    const geo = porchGlowGeometry([[0, 0]]);
    const pos = geo.attributes.position;
    const idx = geo.index.array;
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3();
    for (let t = 0; t < idx.length; t += 3) {
      a.fromBufferAttribute(pos, idx[t]); b.fromBufferAttribute(pos, idx[t + 1]); c.fromBufferAttribute(pos, idx[t + 2]);
      n.subVectors(b, a).cross(c.clone().sub(a)).normalize();
      if (a.y < 0.1 && b.y < 0.1 && c.y < 0.1) expect(n.y).toBeCloseTo(1);
      else {
        expect(n.z).toBeCloseTo(1);
        for (const v of [a, b, c]) expect(Math.abs(v.x)).toBeLessThanOrEqual(2.5);
      }
    }
    for (let i = 0; i < pos.count; i++) expect(pos.getZ(i)).toBeGreaterThan(1.5);
  });
});
