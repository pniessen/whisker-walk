// The walk animals' rounded shapes (src/crittermodels.js): one mesh each (the squirrel's kin: body and tail), so no more
// draws than the blocks they replace, a bounded triangle count, feet on the ground, and a squirrel that sits and scampers.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { buildCritter } from '../src/critters.js';
import '../src/crittermodels.js';

const KINDS = ['squirrel', 'mouse', 'rat', 'rabbit', 'frog', 'bird', 'crab', 'goat'];
const meshes = (g) => { const out = []; g.traverse((o) => { if (o.isMesh) out.push(o); }); return out; };
const tris = (g) => meshes(g).reduce((n, m) => n + m.geometry.index.count / 3, 0);

describe('the walk animals', () => {
  it('are one or two meshes, within the triangle budget, standing on the ground', () => {
    for (const type of KINDS) {
      const g = buildCritter(type);
      expect(meshes(g).length, type).toBeLessThanOrEqual(2);
      expect(tris(g), type).toBeLessThanOrEqual(2100);
      const box = new THREE.Box3().setFromObject(g, true);
      expect(box.min.y, type).toBeGreaterThan(-0.02);
      expect(box.min.y, type).toBeLessThan(0.02);
    }
  });

  it('keep their sizes: a frog under 0.2 m, a rabbit under 0.35, a goat 0.7 to 0.95', () => {
    const top = (type) => new THREE.Box3().setFromObject(buildCritter(type), true).max.y;
    expect(top('frog')).toBeLessThan(0.2);
    expect(top('rabbit')).toBeLessThan(0.35);
    expect(top('goat')).toBeGreaterThan(0.7);
    expect(top('goat')).toBeLessThan(0.95);
  });

  it('share their shapes between animals of a kind', () => {
    expect(meshes(buildCritter('squirrel'))[0].geometry).toBe(meshes(buildCritter('squirrel'))[0].geometry);
  });

  it('squirrel, mouse and rat sit when still and stretch out when they move', () => {
    for (const type of ['squirrel', 'mouse', 'rat']) {
      const g = buildCritter(type), body = meshes(g)[0], sit = body.geometry;
      const high = () => new THREE.Box3().setFromObject(body, true).max.y;
      const sitting = high();
      g.userData.walk(0.1, 0, 0.1, 0);
      expect(body.geometry, type).not.toBe(sit);
      expect(high(), type).toBeLessThan(sitting);
      g.userData.walk(0, 0, 0.1, 1);
      expect(body.geometry, type).toBe(sit);
    }
  });

  it('turn to face the way they go, except the crab, which goes sideways', () => {
    const rabbit = buildCritter('rabbit');
    rabbit.userData.walk(1, 0, 0.1, 0); // going +x: the nose (-z) turns that way
    expect(new THREE.Vector3(0, 0, -1).applyEuler(rabbit.children[0].rotation).x).toBeCloseTo(1, 6);
    expect(rabbit.rotation.y).toBe(0); // gameplay's group stays as it was
    expect(buildCritter('crab').userData.walk).toBeUndefined();
  });
});
