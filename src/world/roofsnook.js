// The chimney nook's drawing (the plan is src/world/roofsnookplan.js): a small felt roof on a brick course in the terrace's slates, a
// chimney stack with a pot against the ridge side, and the kitten's lost toy mouse pegged to the washing line's far end, with a glint
// so it is seen from the roof terrace before the line can be walked. One group; nothing here moves except the toy's small sway.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';
import { NOOK_BLOCK as N, NOOK_FIND as FIND } from './roofsnookplan.js';

// The nook's pieces share the roofs' own vertex-coloured paint material (`mat`, coloured by roofs.js's `prep`), so they fold into the
// walk's merged meshes: one mesh for the solid pieces, one for the felt (the block's top), and only the glint on its own (emissive).
/** @param {import('three').Object3D} scene @param {import('three').Material} mat @param {(g: import('three').BufferGeometry, o: { color: number }) => import('three').BufferGeometry} prep @returns {import('three').Group} */
export function addNook(scene, mat, prep) {
  const group = new THREE.Group();
  group.name = 'roofsNook';
  /** @param {import('three').BufferGeometry} g @param {number} color */
  const paint = (g, color) => prep(g, { color });
  /** @param {number} x0 @param {number} x1 @param {number} y0 @param {number} y1 @param {number} z0 @param {number} z1 @param {number} color */
  const box = (x0, x1, y0, y1, z0, z1, color) => {
    const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0);
    g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    return paint(g, color);
  };
  const solid = [
    box(N.x0, N.x1, 5.95, N.y - 0.08, N.z0, N.z1, 0x9a5a42), // the brick course
    box(27.4, 28.4, N.y, N.y + 1.3, N.z0 + 0.05, N.z0 + 0.65, 0x9a5a42), // the chimney stack, against the ridge side
    box(27.6, 28.2, N.y + 1.3, N.y + 1.4, N.z0 + 0.1, N.z0 + 0.6, 0x6c3e2e),
  ];
  const pot = new THREE.CylinderGeometry(0.12, 0.1, 0.3, 8);
  pot.translate(27.9, N.y + 1.55, N.z0 + 0.35);
  solid.push(paint(pot, 0xb8683a));
  // the toy: a grey felt mouse on a peg
  const body = new THREE.SphereGeometry(0.14, 10, 8);
  body.scale(1.5, 0.9, 1);
  const tail = new THREE.CylinderGeometry(0.012, 0.012, 0.3, 4);
  tail.rotateZ(Math.PI / 2); tail.translate(-0.3, 0, 0);
  for (const [g, c] of /** @type {[import('three').BufferGeometry, number][]} */ ([[body, 0xa8a8b4], [tail, 0xd88a9a]])) {
    g.translate(FIND.x, N.y + 0.18, FIND.z);
    solid.push(paint(g, c));
  }
  const mesh = new THREE.Mesh(mergeGeometries(solid), mat);
  mesh.name = 'roofsNook:solid'; mesh.castShadow = true; mesh.receiveShadow = true;
  const felt = new THREE.Mesh(box(N.x0, N.x1, N.y - 0.08, N.y, N.z0, N.z1, 0x5c6168), mat); // the felt (the block's top, as drawTerrace tags the others)
  felt.name = 'roofsNook:felt'; felt.receiveShadow = true; felt.userData.noCast = true; felt.userData.block = N.id;
  // a glint over the toy, so it is seen from the roof terrace before the line can be walked
  const glint = new THREE.Mesh(new THREE.OctahedronGeometry(0.07), litMaterial(0xfff0a0, { emissive: 0xffd24a }));
  glint.position.set(FIND.x, N.y + 0.58, FIND.z);
  group.add(mesh, felt, glint);
  scene.add(group);
  return group;
}
