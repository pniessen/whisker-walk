// =============================================================================
// DUNE OASIS: THE ONE CAMEL RIG (slice 3's drawing, built in the life slice). Five meshes a camel, all sharing ONE geometry each across the camels (the farm animals' way,
// src/farmmodels.js): the body (torso, two humps, tail), the neck and head (pivot at the shoulder, so it can dip to the trough), a left pair and a right pair of legs (pivot at the hip; a camel
// paces, both legs of a side swing together) and a blanket whose colour is the only thing that differs between camels. About 700 triangles a camel. Forward is +z; the rig stands on the
// sand at the origin. No random number, no clock; the little shape jitter is hash01 of the piece's own place.
// =============================================================================
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import * as K from './hollowkit.js';
import { litMaterial } from '../render/materials.js';

export const RIG = Object.freeze({ hipY: 1.2, shoulder: Object.freeze({ y: 1.55, z: 0.95 }), legX: 0.32, legZ: 0.8, legLen: 1.15, lieDrop: 0.82, lieLegScale: 0.3 });
const COAT = 0xb98a54; const DARK = 0x8a5f34; const HEAD = 0xa87a48;

/** A lumpy blob of radius r stretched by (sx, sy, sz) about its own middle, then moved to (x, y, z). */
const lump = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ r, /** @type {number} */ salt, /** @type {number[]} */ [sx, sy, sz], detail = 1) => {
  const g = K.blob(0, 0, 0, r, salt, { detail, squash: 1 });
  g.scale(sx, sy, sz); g.translate(x, y, z); g.computeVertexNormals();
  return g;
};
/** @param {THREE.BufferGeometry[]} list */
const merge = (list) => /** @type {THREE.BufferGeometry} */ (mergeGeometries(list));

/** The body: torso, two humps, a tail. */
export function camelBodyGeometry() {
  const torso = lump(0, 1.3, 0, 0.74, 301, [1.0, 0.95, 1.8]);
  const humpA = lump(0, 1.88, -0.55, 0.5, 302, [0.95, 1.15, 1]);
  const humpB = lump(0, 1.86, 0.45, 0.47, 303, [0.95, 1.1, 1]);
  const tail = K.place(new THREE.CylinderGeometry(0.03, 0.05, 0.8, 5), 0, 1.35, -1.38, { pitch: -0.35 });
  const tuft = lump(0, 0.95, -1.5, 0.09, 304, [1, 1, 1], 0);
  return merge([K.paint(torso, COAT, 0.2), K.paint(humpA, DARK, 0.3), K.paint(humpB, DARK, -0.2), K.paint(tail, DARK), K.paint(tuft, 0x6e4a2a)]);
}
/** The neck and head, built round the shoulder pivot (0, 0, 0): up and forward, a long face, a soft nose, two ears. */
export function camelNeckGeometry() {
  const neck = K.place(new THREE.CylinderGeometry(0.17, 0.27, 1.1, 7), 0, 0.45, 0.4, { pitch: 0.75 });
  const head = lump(0, 0.95, 1.0, 0.28, 311, [0.85, 0.85, 1.5]);
  const nose = lump(0, 0.84, 1.42, 0.17, 312, [1, 0.8, 1], 0);
  const ears = [-0.12, 0.12].map((x) => K.paint(K.place(new THREE.ConeGeometry(0.06, 0.2, 3), x, 1.24, 0.84, { roll: x < 0 ? 0.3 : -0.3 }), DARK));
  return merge([K.paint(neck, COAT, 0.3), K.paint(head, HEAD), K.paint(nose, 0xd9bb8a), ...ears]);
}
/** Two legs of one side (front and back at x = side * legX), hanging from the hip pivot (y = 0). `side` is -1 (left) or 1 (right). */
export function camelLegsGeometry(/** @type {number} */ side) {
  const parts = [-1, 1].flatMap((end) => {
    const x = side * RIG.legX; const z = end * RIG.legZ;
    const leg = K.place(new THREE.CylinderGeometry(0.14, 0.17, RIG.legLen, 6), x, -RIG.legLen / 2, z);
    const foot = lump(x, -RIG.legLen + 0.06, z + 0.06, 0.22, 320 + end, [1, 0.55, 1.25], 0);
    return [K.paint(leg, end > 0 ? COAT : DARK, 0.2), K.paint(foot, 0x6e5438)];
  });
  return merge(parts);
}
/** The blanket over the back between the humps; its colour comes from the camel's own material. */
export function camelBlanketGeometry() {
  const cloth = K.place(new THREE.BoxGeometry(1.56, 0.62, 0.46), 0, 1.5, -0.06);
  const trim = K.place(new THREE.BoxGeometry(1.6, 0.09, 0.5), 0, 1.2, -0.06);
  return merge([K.paint(cloth, 0xffffff), K.paint(trim, 0xf1e4c6)]);
}

/** The camels' shared geometries, built once (the same objects for every camel of a walk). */
export function camelGeometries() {
  return { body: camelBodyGeometry(), neck: camelNeckGeometry(), legsL: camelLegsGeometry(-1), legsR: camelLegsGeometry(1), blanket: camelBlanketGeometry() };
}
/** @typedef {ReturnType<typeof camelGeometries>} CamelGeos */
export function geometryTriangles(/** @type {THREE.BufferGeometry} */ g) { return (g.index ? g.index.count : g.attributes.position.count) / 3; }
/** Triangles in one camel. */
export const camelTriangles = (/** @type {CamelGeos} */ geos) => Object.values(geos).reduce((n, g) => n + geometryTriangles(g), 0);

/** One camel: a group (position, yaw) holding a rig group (lowered when it lies) of five meshes. Geometry and the paint material are shared; the blanket has its own colour. */
export function buildCamel(/** @type {CamelGeos} */ geos, /** @type {THREE.Material} */ paint, /** @type {number} */ blanket) {
  const group = new THREE.Group();
  const rig = new THREE.Group();
  const flag = (/** @type {THREE.Mesh} */ m, /** @type {string} */ name) => { m.name = name; m.castShadow = true; m.receiveShadow = true; Object.assign(m.userData, { noMerge: true, noContactShadow: true }); return m; };
  const body = flag(new THREE.Mesh(geos.body, paint), 'dunes:camel-body');
  const cloth = flag(new THREE.Mesh(geos.blanket, litMaterial(blanket, { roughness: 0.95 })), 'dunes:camel-blanket');
  const neck = flag(new THREE.Mesh(geos.neck, paint), 'dunes:camel-neck');
  neck.position.set(0, RIG.shoulder.y, RIG.shoulder.z); // (its geometry is built round the shoulder)
  const legsL = flag(new THREE.Mesh(geos.legsL, paint), 'dunes:camel-legs');
  const legsR = flag(new THREE.Mesh(geos.legsR, paint), 'dunes:camel-legs');
  legsL.position.y = legsR.position.y = RIG.hipY;
  rig.add(body, cloth, neck, legsL, legsR);
  group.add(rig);
  group.name = 'dunes:camel';
  return { group, rig, neck, legsL, legsR, cloth };
}
