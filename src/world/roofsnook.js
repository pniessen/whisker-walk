// The chimney nook's drawing (the plan is src/world/roofsnookplan.js): a small felt roof on a brick course in the terrace's slates, a
// chimney stack with a pot against the ridge side, and the kitten's lost toy mouse pegged to the washing line's far end, with a glint
// so it is seen from the roof terrace before the line can be walked. One group; nothing here moves except the toy's small sway.
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import { NOOK_BLOCK as N, NOOK_FIND as FIND } from './roofsnookplan.js';

/** @param {import('three').Object3D} scene @returns {import('three').Group} */
export function addNook(scene) {
  const group = new THREE.Group();
  group.name = 'roofsNook';
  /** @param {number} x0 @param {number} x1 @param {number} y0 @param {number} y1 @param {number} z0 @param {number} z1 @param {number} color */
  const box = (x0, x1, y0, y1, z0, z1, color) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), litMaterial(color));
    m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    group.add(m);
    return m;
  };
  box(N.x0, N.x1, 5.95, N.y - 0.08, N.z0, N.z1, 0x9a5a42); // the brick course
  box(N.x0, N.x1, N.y - 0.08, N.y, N.z0, N.z1, 0x5c6168).userData.block = N.id; // the felt (the block's top, as drawTerrace tags the others)
  box(27.4, 28.4, N.y, N.y + 1.3, N.z0 + 0.05, N.z0 + 0.65, 0x9a5a42); // the chimney stack, against the ridge side
  box(27.6, 28.2, N.y + 1.3, N.y + 1.4, N.z0 + 0.1, N.z0 + 0.6, 0x6c3e2e);
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.1, 0.3, 8), litMaterial(0xb8683a));
  pot.position.set(27.9, N.y + 1.55, N.z0 + 0.35);
  group.add(pot);
  // the toy: a grey felt mouse on a peg, a glint over it
  const toy = new THREE.Group();
  toy.position.set(FIND.x, N.y + 0.18, FIND.z);
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), litMaterial(0xa8a8b4));
  body.scale.set(1.5, 0.9, 1);
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.3, 4), litMaterial(0xd88a9a));
  tail.rotation.z = Math.PI / 2; tail.position.x = -0.3;
  const glint = new THREE.Mesh(new THREE.OctahedronGeometry(0.07), litMaterial(0xfff0a0, { emissive: 0xffd24a }));
  glint.position.y = 0.4;
  toy.add(body, tail, glint);
  group.add(toy);
  scene.add(group);
  return group;
}
