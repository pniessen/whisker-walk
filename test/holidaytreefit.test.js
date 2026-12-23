// The Winter Lights on the background trees touch their crowns (src/world/holidaytreefit.js): each place is built and dressed as a walk
// does it, and every tree bulb in the glow mesh is measured against the leaves as drawn. Bulbs on a smooth oval hung in clear air.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { mergeStaticProps } from '../src/render/mergeprops.js';

stubCanvasDocument();

const decor = await import('../src/world/holidaydecor.js');
decor.bind(decor.NEEDS.map((k) => THREE[k]));
const T = await import('../src/world/holidaytrees.js');
const S = await import('../src/world/holidayspots.js');
await (await import('../src/world/snowvillestages.js')).loadSnowvilleStages();
await (await import('../src/world/junglestages.js')).loadJungleStages();

const DEC20 = new Date(2026, 11, 20, 12);

// every lit, vertex-coloured triangle standing near the tree (the crowns are; our own decor is left out)
function leavesNear(scene, t) {
  const out = [];
  const box = new THREE.Box3(new THREE.Vector3(t.x - t.crownR - 2, t.base - 1.5, t.z - t.crownR - 2), new THREE.Vector3(t.x + t.crownR + 2, t.base + t.height + 1.5, t.z + t.crownR + 2));
  scene.traverse((o) => {
    if (!o.isMesh || o.userData.holidayDecor || o.material.isMeshBasicMaterial || !o.geometry.attributes.color) return;
    const p = o.geometry.attributes.position, ix = o.geometry.index, at = new THREE.Matrix4(); // an instanced crown (the kit's) is read one instance at a time
    for (let q = 0; q < (o.isInstancedMesh ? o.count : 1); q++) {
      if (o.isInstancedMesh) { o.getMatrixAt(q, at); at.premultiply(o.matrixWorld); } else at.copy(o.matrixWorld);
      for (let i = 0; i < (ix ? ix.count : p.count); i += 3) {
        const [a, b, c] = [0, 1, 2].map((k) => new THREE.Vector3().fromBufferAttribute(p, ix ? ix.getX(i + k) : i + k).applyMatrix4(at));
        const tri = new THREE.Triangle(a, b, c);
        if (box.intersectsTriangle(tri)) out.push(tri);
      }
    }
  });
  return out;
}

// the centres of the glow mesh's bulbs of this tree: its own bulb size, round its trunk, over its crown's height
function bulbsOfTree(mesh, t) {
  const pos = mesh.geometry.attributes.position, r = T.treeBulbR(t), out = [];
  for (const b of mesh.userData.bulbs) {
    const c = new THREE.Vector3();
    for (let v = b.start; v < b.start + b.count; v++) c.add(new THREE.Vector3().fromBufferAttribute(pos, v));
    c.divideScalar(b.count);
    const size = c.distanceTo(new THREE.Vector3().fromBufferAttribute(pos, b.start));
    if (Math.abs(size - r) < 1e-3 && Math.hypot(c.x - t.x, c.z - t.z) < t.crownR * 1.5 + 0.8 && c.y > t.base - 0.5 && c.y < t.base + t.height + 0.8) out.push(c);
  }
  return out;
}

const dressed = async (id, sparse = false) => {
  const scene = new THREE.Scene();
  (await import(`../src/world/${id}.js`)).build(scene);
  mergeStaticProps(scene);
  const r = decor.dress(id, scene, {}, { pick: 'auto', now: DEC20, sparse });
  scene.updateMatrixWorld(true);
  return { scene, glow: r.meshes.find((m) => m.name === 'holidayGlow') };
};

describe('tree bulbs sit on their crowns', () => {
  for (const [id, trees] of Object.entries(S.TREE_LIGHTS)) {
    it(`${id}: every bulb of every lit tree touches the leaves, on the full and the low rungs`, async () => {
      for (const sparse of [false, true]) {
        const { scene, glow } = await dressed(id, sparse);
        trees.forEach((t, i) => {
          const bulbs = bulbsOfTree(glow, t), leaves = leavesNear(scene, t), near = new THREE.Vector3();
          expect(bulbs.length, `${id} tree ${i}`).toBe(T.spiralBulbs(t, sparse).length);
          const gap = Math.max(...bulbs.map((c) => leaves.reduce((d, tri) => Math.min(d, tri.closestPointToPoint(c, near).distanceTo(c)), Infinity)));
          // the centre within half a radius of the surface: the bulb is half in the leaves
          expect(gap, `${id} tree ${i} sparse ${sparse}: farthest bulb from its crown (m)`).toBeLessThanOrEqual(0.5 * T.treeBulbR(t));
        });
      }
    }, 120000);
  }
  it('the big decorated Christmas trees hold their lights on their cones', () => {
    // the cones as three.js makes them, against every small light of a tagged tree
    for (const [id, set] of [['park', { christmas: true }], ['farm', { christmas: true }], ['market', { christmas: true }]]) {
      const spot = S[id.toUpperCase()].tree, p = decor.partsFor(id, { ...set, hanukkah: false, night: 0 });
      const cones = p.solid.filter((g) => {
        g.computeBoundingBox();
        const b = g.boundingBox, c = b.getCenter(new THREE.Vector3());
        return Math.hypot(c.x - spot.x, c.z - spot.z) < 0.2 * spot.s && b.max.y - b.min.y > 0.5 * spot.s;
      });
      expect(cones, id).toHaveLength(3);
      const faces = cones.flatMap((g) => { const a = g.attributes.position; return Array.from({ length: a.count / 3 }, (_, f) => new THREE.Triangle(...[0, 1, 2].map((k) => new THREE.Vector3().fromBufferAttribute(a, f * 3 + k)))); });
      const near = new THREE.Vector3();
      const beads = p.glow.filter((_, i) => p.tags[i] === 't').map((g) => { g.computeBoundingBox(); return { c: g.boundingBox.getCenter(new THREE.Vector3()), r: (g.boundingBox.max.y - g.boundingBox.min.y) / 2 }; }).filter((b) => b.r < 0.06 * spot.s);
      expect(beads.length, id).toBe(11);
      for (const b of beads) expect(faces.reduce((d, t) => Math.min(d, t.closestPointToPoint(b.c, near).distanceTo(b.c)), Infinity), id).toBeLessThanOrEqual(0.5 * b.r);
    }
  });
  it('the same built place gives the same bulbs, and no Math.random draw is taken', async () => {
    const a = await dressed('park'), b = await dressed('park');
    expect(Array.from(a.glow.geometry.attributes.position.array)).toEqual(Array.from(b.glow.geometry.attributes.position.array));
    const real = Math.random;
    let draws = 0;
    Math.random = () => { draws++; return real(); };
    try { decor.dress('park', a.scene, {}, { pick: 'auto', now: DEC20 }); } finally { Math.random = real; }
    expect(draws).toBe(0);
  }, 120000);
});
