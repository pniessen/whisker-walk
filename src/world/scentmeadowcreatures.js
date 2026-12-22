// Scent Meadow, the small ones: the hedgehog (and her two hoglets), the field mouse, the seed she tucks by the cat's paws, and the picnic basket's lid and saucer of cream. Every animal is ONE
// joined body (a spiky dome with a pale pointed face and four feet; a fawn body with a head, two round ears, a tail and whiskers), painted by vertex colour and merged into one mesh, so a child
// can name it from the path: never a stack of balls. The mouse is a friend: nothing here stalks, chases or is carried in a mouth. Faces +z at yaw 0. No random number: hash01 only.
// Lazy: stage b only (the life brings them in).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';
import { hash01 } from './hashmath.js';
import { paint, place } from './scentmeadowprops.js';
import * as P from './scentmeadowplan.js';

const UP = new THREE.Vector3(0, 1, 0);
/** A cone (or any y-up geometry) turned to point along `n`, then moved to `at`. */
function aimed(/** @type {THREE.BufferGeometry} */ geo, /** @type {THREE.Vector3} */ n, /** @type {THREE.Vector3} */ at) {
  geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, n.clone().normalize()));
  geo.translate(at.x, at.y, at.z);
  return geo;
}
const merged = (/** @type {THREE.BufferGeometry[]} */ list, /** @type {string} */ name) => {
  const geo = mergeGeometries(list);
  for (const g of list) g.dispose();
  const m = new THREE.Mesh(geo, litMaterial(0xffffff, { vertexColors: true, roughness: 0.95 }));
  m.name = name; m.castShadow = false; m.receiveShadow = true; m.userData.noMerge = true; m.userData.noCast = true;
  return m;
};

/** The hedgehog, 1 m long before scaling: a spiky brown dome, a pale pointed face with a dark nose and two eyes, small round ears and four feet. */
export function hedgehogMesh(name = 'scentmeadow:hedgehog') {
  const G = /** @type {THREE.BufferGeometry[]} */ ([]);
  G.push(paint(place(new THREE.SphereGeometry(0.5, 12, 8), 0, 0.3, -0.05, { sx: 0.78, sy: 0.62, sz: 1.0 }), 0x6e5236)); // the body: a low oval dome
  for (let i = 0; i < 46; i++) { // the spines: short cones standing out of the back and sides (never the face end), alternating dark and tan
    const a = hash01(i, 1, 21) * 6.283, up = 0.1 + hash01(i, 2, 21) * 0.9, r = Math.sqrt(1 - up * up), u = new THREE.Vector3(Math.cos(a) * r, up, Math.sin(a) * r);
    if (u.z > 0.55) continue; // keep the face end bare
    const normal = new THREE.Vector3(u.x / 0.39, u.y / 0.31, u.z / 0.5).normalize().add(new THREE.Vector3(0, 0, -0.25)); // (leans a little toward the tail)
    const at = new THREE.Vector3(u.x * 0.39, 0.3 + u.y * 0.31, -0.05 + u.z * 0.5).addScaledVector(normal.clone().normalize(), 0.08);
    G.push(paint(aimed(new THREE.ConeGeometry(0.06, 0.26, 4, 1, true), normal, at), i % 3 === 0 ? 0xb89a68 : 0x4a3626, i % 4 - 1));
  }
  G.push(paint(place(new THREE.SphereGeometry(0.24, 10, 7), 0, 0.2, 0.42, { sx: 0.85, sy: 0.8, sz: 1.1 }), 0xd9bf9a)); // the pale face and chest, joined to the dome
  const snout = new THREE.ConeGeometry(0.15, 0.4, 9); snout.rotateX(Math.PI / 2); // a cone pointing +z
  G.push(paint(place(snout, 0, 0.17, 0.66, { sy: 0.9 }), 0xd9bf9a));
  G.push(paint(place(new THREE.SphereGeometry(0.05, 7, 5), 0, 0.17, 0.87), 0x2a2020)); // the dark nose
  for (const s of [-1, 1]) {
    G.push(paint(place(new THREE.SphereGeometry(0.04, 7, 5), s * 0.1, 0.3, 0.62), 0x1c1816)); // the eyes
    G.push(paint(place(new THREE.SphereGeometry(0.075, 7, 5), s * 0.17, 0.39, 0.44, { sz: 0.6 }), 0xc9a77c)); // the round ears
    for (const z of [0.3, -0.3]) G.push(paint(place(new THREE.SphereGeometry(0.075, 6, 4), s * 0.2, 0.04, z, { sy: 0.7, sz: 1.3 }), 0xb89a74)); // the feet
  }
  return merged(G, name);
}

/** The field mouse, 0.7 m long before scaling: a fawn body and head, a pale pointed nose, two big round ears, a long curled tail, whiskers and four feet. */
export function mouseMesh(name = 'scentmeadow:mouse') {
  const G = /** @type {THREE.BufferGeometry[]} */ ([]);
  G.push(paint(place(new THREE.SphereGeometry(0.3, 10, 7), 0, 0.22, -0.05, { sx: 0.72, sy: 0.7, sz: 1.15 }), 0xb08c64)); // the body
  G.push(paint(place(new THREE.SphereGeometry(0.2, 8, 5), 0, 0.17, 0.12, { sx: 0.8, sy: 0.5, sz: 0.9 }), 0xe6d4b4)); // the pale belly
  G.push(paint(place(new THREE.SphereGeometry(0.19, 9, 6), 0, 0.3, 0.3, { sx: 0.85, sy: 0.85, sz: 1.1 }), 0xbb976c)); // the head, one piece with the body
  const nose = new THREE.ConeGeometry(0.1, 0.22, 8); nose.rotateX(Math.PI / 2);
  G.push(paint(place(nose, 0, 0.27, 0.5, { sy: 0.85 }), 0xcaa87e));
  G.push(paint(place(new THREE.SphereGeometry(0.035, 7, 5), 0, 0.28, 0.62), 0xd77a82)); // the pink nose
  for (const s of [-1, 1]) {
    G.push(paint(place(new THREE.CylinderGeometry(0.13, 0.13, 0.02, 10), s * 0.15, 0.47, 0.22, { roll: s * 0.5, pitch: 0.35 }), 0xcaa57a)); // the big round ears
    G.push(paint(place(new THREE.CylinderGeometry(0.09, 0.09, 0.024, 8), s * 0.155, 0.47, 0.225, { roll: s * 0.5, pitch: 0.35 }), 0xe8b4b0)); // pink inside
    G.push(paint(place(new THREE.SphereGeometry(0.03, 7, 5), s * 0.09, 0.34, 0.45), 0x1c1816)); // the eyes
    for (const w of [-0.4, 0, 0.4]) G.push(paint(place(new THREE.BoxGeometry(0.17, 0.006, 0.006), s * 0.15, 0.27 + w * 0.05, 0.52, { yaw: s * w * 0.5 }), 0xf0ece0)); // whiskers
    for (const z of [0.25, -0.18]) G.push(paint(place(new THREE.SphereGeometry(0.05, 5, 3), s * 0.14, 0.03, z, { sy: 0.6, sz: 1.3 }), 0xe0a8a0)); // the feet
  }
  const tail = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 0.14, -0.3], [0, 0.1, -0.5], [0.12, 0.06, -0.62], [0.22, 0.05, -0.55]].map(([x, y, z]) => new THREE.Vector3(x, y, z))), 8, 0.016, 4);
  G.push(paint(tail, 0xe0a8a0));
  return merged(G, name);
}

/** The seed the mouse tucks by the cat's paws: a plump gold seed with a pale seam. */
export function seedMesh() {
  return merged([paint(place(new THREE.SphereGeometry(0.06, 8, 6), 0, 0.05, 0, { sx: 0.7, sz: 1.3 }), 0xd8a838), paint(place(new THREE.BoxGeometry(0.008, 0.006, 0.12), 0, 0.095, 0), 0xf0dca0)], 'scentmeadow:seed');
}

const B = P.BASKET;
/** The basket's lid (a wicker disc, its loop handle and a folded cloth), a group hinged on its north edge so noses lift the front. `open` is 0..1. */
export function basketLid() {
  const g = new THREE.Group();
  g.name = 'scentmeadow:lidhinge';
  const lid = merged([
    paint(place(new THREE.CylinderGeometry(0.34, 0.34, 0.05, 12), 0, 0.025, 0.34), 0xc9a05c),
    paint(place(new THREE.TorusGeometry(0.28, 0.025, 4, 10, Math.PI), 0, 0.05, 0.34, { pitch: -Math.PI / 2 }), 0x8a6232),
    paint(place(new THREE.BoxGeometry(0.36, 0.012, 0.3), 0.01, 0.057, 0.4, { yaw: 0.2 }), 0xe8e4d8),
  ], 'scentmeadow:lid');
  lid.castShadow = true;
  g.add(lid);
  g.position.set(B.x, 0.31, B.z - 0.34);
  return { group: g, set(/** @type {number} */ open) { g.rotation.x = -1.25 * open; } };
}

/** The saucer of cream with a card that has a paw drawn on it, sitting on the basket's top once the lid is up. */
export function creamMesh() {
  const card = [paint(place(new THREE.BoxGeometry(0.2, 0.15, 0.012), 0, 0.075, 0), 0xf6f0de)];
  card.push(paint(place(new THREE.CircleGeometry(0.03, 8), 0, 0.058, 0.0075, { sy: 0.9 }), 0x7a5230));
  for (const [x, y] of [[-0.055, 0.1], [-0.02, 0.118], [0.02, 0.118], [0.055, 0.1]]) card.push(paint(place(new THREE.CircleGeometry(0.0125, 6), x, y, 0.0075), 0x7a5230));
  const m = merged([
    paint(place(new THREE.CylinderGeometry(0.16, 0.12, 0.04, 14), 0, 0.02, 0), 0xf4f0e6), // the saucer
    paint(place(new THREE.CylinderGeometry(0.13, 0.13, 0.012, 14), 0, 0.042, 0), 0xf6ecc4), // the cream
    ...card.map((g) => place(g, 0, 0.02, -0.22, { pitch: -0.12 })),
  ], 'scentmeadow:cream');
  m.position.set(B.x, 0.31, B.z); m.scale.setScalar(1.5);
  return m;
}
