// Granite Valley slice 2: the creatures, drawn. Each one is a few painted-and-merged parts (hollowkit.js: one colour a piece, vertex colours, one shared lit material) so the whole cast is a handful of meshes:
// Bramwell the bear (a plump, sleepy cinnamon bear with a cream bib, a squashed canvas hat and a teal scarf: round and soft, half-closed kind eyes), the pikas Nib, Wick and Tuft, a mule deer,
// a Steller's jay, a marmot and a trout. Facing +z, standing on y = 0 at the origin; granitelive.js poses and moves them. Our own looks: no real show's bear or rodents. No random number, no clock.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import * as K from './hollowkit.js';
import { litMaterial } from '../render/materials.js';

let _mat = /** @type {THREE.Material | null} */ (null);
/** The cast's one lit, vertex-coloured material. */
export const critterMaterial = () => (_mat ??= litMaterial(0xffffff, { vertexColors: true, roughness: 0.92 }));

/** @typedef {{ sx?: number, sy?: number, sz?: number, yaw?: number, pitch?: number, roll?: number }} Opt */
const ell = (/** @type {number} */ rx, /** @type {number} */ ry, /** @type {number} */ rz, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ hex, /** @type {Opt} */ o = {}, seg = 0) => {
  const r = Math.max(rx, ry, rz), w = seg || (r < 0.06 ? 5 : r < 0.16 ? 7 : 8), h = r < 0.06 ? 3 : r < 0.16 ? 4 : Math.max(4, w - 2); // the smaller the piece, the fewer the facets
  return K.paint(K.place(new THREE.SphereGeometry(1, w, h), x, y, z, { sx: rx, sy: ry, sz: rz, ...o }), hex);
};
const box = (/** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ d, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ hex, /** @type {Opt} */ o = {}) => K.paint(K.place(new THREE.BoxGeometry(w, h, d), x, y, z, o), hex);
const cyl = (/** @type {number} */ r0, /** @type {number} */ r1, /** @type {number} */ h, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ hex, /** @type {Opt} */ o = {}, seg = 6) => K.paint(K.place(new THREE.CylinderGeometry(r0, r1, h, seg), x, y, z, o), hex);
const mesh = (/** @type {string} */ name, /** @type {THREE.BufferGeometry[]} */ geos, cast = false) => {
  const m = new THREE.Mesh(mergeGeometries(geos), critterMaterial());
  m.name = name;
  m.castShadow = cast; // only the big shapes (the bear and the deer) cast a shadow
  m.receiveShadow = true;
  Object.assign(m.userData, { noContactShadow: true, noMerge: true });
  return m;
};
/** Triangles in a group (the budget row counts these). */
export function triangles(/** @type {THREE.Object3D} */ o) {
  let n = 0;
  o.traverse((c) => { const m = /** @type {THREE.Mesh} */ (c); if (m.isMesh) n += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3; });
  return n;
}

const FUR = 0x9a5a34, FUR_DARK = 0x6e3d22, CREAM = 0xe8d4b0, TEAL = 0x2a8c8a, CANVAS = 0xb9a577, INK = 0x2a1c14;

/** Bramwell: root (the body, legs, arms, scarf), `head` (a pivot: head, ears, muzzle, a smile), `eyes` (scaled shut to sleep or laugh) and `hat` (slides down over his eyes). About 1.2 m tall. */
export function drawBramwell() {
  const root = new THREE.Group();
  root.name = 'granite:bramwell';
  const body = mesh('granite:bear-body', [
    ell(0.5, 0.52, 0.44, 0, 0.55, 0, FUR), // the plump torso
    ell(0.3, 0.34, 0.1, 0, 0.55, 0.37, CREAM), // the bib
    ell(0.19, 0.17, 0.32, -0.27, 0.19, 0.3, FUR_DARK), ell(0.19, 0.17, 0.32, 0.27, 0.19, 0.3, FUR_DARK), // the legs, stuck out in front
    ell(0.13, 0.3, 0.14, -0.52, 0.62, 0.1, FUR, { roll: 0.25 }), ell(0.13, 0.3, 0.14, 0.52, 0.62, 0.1, FUR, { roll: -0.25 }), // arms
    ell(0.1, 0.08, 0.09, -0.58, 0.34, 0.14, CREAM), ell(0.1, 0.08, 0.09, 0.58, 0.34, 0.14, CREAM), // paws (soft and round)
    K.paint(K.place(new THREE.TorusGeometry(0.27, 0.075, 5, 12), 0, 1.0, 0.02, { pitch: Math.PI / 2 }), TEAL), // the knitted scarf
    box(0.12, 0.42, 0.06, 0.2, 0.78, 0.3, TEAL, { roll: 0.1 }), box(0.12, 0.04, 0.07, 0.2, 0.57, 0.3, 0x1f6d6b, { roll: 0.1 }), // its tail, with a stripe
    ell(0.1, 0.09, 0.1, 0, 0.3, -0.42, FUR_DARK), // a stubby tail
  ], true);
  const head = new THREE.Group();
  head.position.set(0, 1.04, 0.08);
  head.add(mesh('granite:bear-head', [
    ell(0.34, 0.3, 0.3, 0, 0.28, 0, FUR),
    ell(0.09, 0.09, 0.05, -0.24, 0.5, -0.02, FUR), ell(0.09, 0.09, 0.05, 0.24, 0.5, -0.02, FUR), // round ears
    ell(0.05, 0.05, 0.03, -0.24, 0.5, 0.01, 0xd99a7a), ell(0.05, 0.05, 0.03, 0.24, 0.5, 0.01, 0xd99a7a),
    ell(0.16, 0.12, 0.12, 0, 0.19, 0.26, CREAM), // the muzzle
    ell(0.05, 0.04, 0.04, 0, 0.25, 0.37, INK), // the nose
    K.paint(K.place(new THREE.TorusGeometry(0.06, 0.013, 4, 8, Math.PI), 0, 0.15, 0.36, { roll: Math.PI }), INK), // a small smile
    ell(0.06, 0.04, 0.02, -0.21, 0.2, 0.25, 0xe0907e), ell(0.06, 0.04, 0.02, 0.21, 0.2, 0.25, 0xe0907e), // pink cheeks
  ]));
  const eyes = mesh('granite:bear-eyes', [ell(0.04, 0.055, 0.03, -0.12, 0.34, 0.27, INK, {}, 5), ell(0.04, 0.055, 0.03, 0.12, 0.34, 0.27, INK, {}, 5)]);
  eyes.castShadow = false;
  head.add(eyes);
  const hat = mesh('granite:bear-hat', [cyl(0.2, 0.25, 0.16, 0, 0.66, 0.02, CANVAS, {}, 8), cyl(0.38, 0.38, 0.03, 0, 0.58, 0.04, CANVAS, {}, 10), cyl(0.255, 0.255, 0.04, 0, 0.62, 0.02, TEAL, {}, 8)]); // squashed, with a teal band
  hat.rotation.z = 0.12;
  head.add(hat);
  root.add(body, head);
  return { root, body, head, eyes, hat };
}

const FUZZ = 0xb3a58c, BELLY = 0xd9cdb4;
/** A pika (about 0.25 m): round, grey-buff, big round ears, no tail. `kind`: 'nib' (an acorn cap), 'wick' (a red collar), 'tuft' (hay-stalk whiskers). */
export function drawPika(/** @type {string} */ kind) {
  const g = [
    ell(0.12, 0.11, 0.14, 0, 0.11, 0, FUZZ), ell(0.08, 0.07, 0.1, 0, 0.085, 0.05, BELLY),
    ell(0.085, 0.08, 0.085, 0, 0.19, 0.1, FUZZ),
    ell(0.055, 0.06, 0.02, -0.06, 0.27, 0.08, FUZZ, { roll: 0.2 }), ell(0.055, 0.06, 0.02, 0.06, 0.27, 0.08, FUZZ, { roll: -0.2 }), // the big round ears
    ell(0.03, 0.035, 0.012, -0.06, 0.27, 0.095, 0xe8b9aa), ell(0.03, 0.035, 0.012, 0.06, 0.27, 0.095, 0xe8b9aa),
    ell(0.016, 0.02, 0.012, -0.045, 0.21, 0.175, INK, {}, 5), ell(0.016, 0.02, 0.012, 0.045, 0.21, 0.175, INK, {}, 5), ell(0.014, 0.012, 0.012, 0, 0.185, 0.19, INK, {}, 5),
    ell(0.035, 0.025, 0.05, -0.05, 0.025, 0.1, FUZZ_DARKER), ell(0.035, 0.025, 0.05, 0.05, 0.025, 0.1, FUZZ_DARKER), // the small feet
  ];
  if (kind === 'nib') g.push(ell(0.07, 0.035, 0.07, 0, 0.265, 0.1, 0x7a4e2a), cyl(0.008, 0.012, 0.04, 0, 0.3, 0.1, 0x4f3118, {}, 4)); // an acorn cap
  if (kind === 'wick') g.push(K.paint(K.place(new THREE.TorusGeometry(0.075, 0.015, 4, 9), 0, 0.14, 0.085, { pitch: Math.PI / 2.2 }), 0xc8372d)); // a red collar
  if (kind === 'tuft') for (const s of [-1, 1]) for (let i = 0; i < 2; i++) g.push(box(0.008, 0.09, 0.008, s * 0.09, 0.19 + i * 0.012, 0.17, 0xe3c262, { roll: s * (1.1 + i * 0.35), pitch: 0.2 })); // hay-stalk whiskers
  const m = mesh(`granite:pika-${kind}`, g);
  const root = new THREE.Group();
  root.name = `granite:pika-${kind}`;
  root.add(m);
  return { root, body: m };
}
const FUZZ_DARKER = 0x8d8068;

/** A mule deer (about 1 m at the shoulder): `root` (body and legs) and `neck` (a pivot at the shoulder: neck, head, big ears) that dips to graze. */
export function drawDeer(/** @type {string} */ id) {
  const coat = id === 'buck' ? 0x9a7a54 : 0xa88660, BELLY_D = 0xdac9a8;
  const root = new THREE.Group();
  root.name = `granite:deer-${id}`;
  const legs = [[-0.13, -0.3], [0.13, -0.3], [-0.13, 0.32], [0.13, 0.32]].map(([x, z]) => cyl(0.03, 0.04, 0.62, x, 0.31, z, 0x7a6244, {}, 5));
  root.add(mesh(`granite:deer-body-${id}`, [
    ell(0.22, 0.24, 0.5, 0, 0.78, 0, coat), ell(0.16, 0.1, 0.38, 0, 0.62, 0.02, BELLY_D), ...legs,
    ell(0.07, 0.1, 0.05, 0, 0.84, -0.52, 0xf2ead8, { pitch: 0.4 }), ell(0.03, 0.035, 0.03, 0, 0.76, -0.55, INK, {}, 5), // the pale rump patch and the dark tail tip
    ...[-0.13, 0.13].flatMap((x) => [ell(0.045, 0.03, 0.07, x, 0.02, -0.3, INK, {}, 5), ell(0.045, 0.03, 0.07, x, 0.02, 0.32, INK, {}, 5)]), // hooves
  ], true));
  const neck = new THREE.Group();
  neck.position.set(0, 0.95, 0.38);
  neck.add(mesh(`granite:deer-head-${id}`, [
    ell(0.08, 0.2, 0.08, 0, 0.16, 0.06, coat, { pitch: 0.5 }), // the neck
    ell(0.075, 0.085, 0.17, 0, 0.34, 0.2, coat), ell(0.045, 0.04, 0.05, 0, 0.32, 0.36, 0x3b2c22, {}, 5), // the head and the dark nose
    ell(0.07, 0.15, 0.022, -0.12, 0.43, 0.12, coat, { roll: 0.7, pitch: -0.2 }), ell(0.07, 0.15, 0.022, 0.12, 0.43, 0.12, coat, { roll: -0.7, pitch: -0.2 }), // the big mule-deer ears
    ell(0.04, 0.1, 0.012, -0.12, 0.43, 0.14, 0xe8d8c4, { roll: 0.7, pitch: -0.2 }), ell(0.04, 0.1, 0.012, 0.12, 0.43, 0.14, 0xe8d8c4, { roll: -0.7, pitch: -0.2 }),
    ell(0.018, 0.022, 0.012, -0.07, 0.37, 0.25, INK, {}, 5), ell(0.018, 0.022, 0.012, 0.07, 0.37, 0.25, INK, {}, 5),
  ]));
  root.add(neck);
  return { root, neck };
}

/** A Steller's jay (about 0.3 m): a blue body, a dark crested head, a black bill. `wings` is its own mesh so it can flutter. */
export function drawJay(/** @type {string} */ id) {
  const root = new THREE.Group();
  root.name = `granite:${id}`;
  const body = mesh(`granite:${id}-body`, [
    ell(0.07, 0.07, 0.115, 0, 0.1, 0, 0x3a63b5), ell(0.05, 0.05, 0.07, 0, 0.085, 0.04, 0x5b86d0),
    ell(0.056, 0.055, 0.056, 0, 0.17, 0.085, 0x1f2a4a), cyl(0.001, 0.03, 0.1, 0, 0.245, 0.04, 0x1f2a4a, { pitch: -0.5 }, 5), // the crest
    cyl(0.001, 0.016, 0.06, 0, 0.165, 0.16, 0x222222, { pitch: Math.PI / 2 }, 4), // the bill
    ell(0.012, 0.014, 0.01, -0.035, 0.18, 0.13, 0xf4f1e4, {}, 5), ell(0.012, 0.014, 0.01, 0.035, 0.18, 0.13, 0xf4f1e4, {}, 5), // eyes
    box(0.06, 0.012, 0.12, 0, 0.09, -0.15, 0x23408a, { pitch: -0.2 }),
  ]);
  const wings = mesh(`granite:${id}-wings`, [ell(0.016, 0.05, 0.11, -0.075, 0.115, -0.01, 0x2d4f9a), ell(0.016, 0.05, 0.11, 0.075, 0.115, -0.01, 0x2d4f9a)]);
  wings.castShadow = false;
  root.add(body, wings);
  return { root, body, wings };
}

/** The marmot (about 0.55 m long): a chubby yellow-brown lump with a cream belly. */
export function drawMarmot() {
  const root = new THREE.Group();
  root.name = 'granite:marmot';
  const m = mesh('granite:marmot-body', [
    ell(0.2, 0.17, 0.3, 0, 0.17, 0, 0xa0764a), ell(0.14, 0.1, 0.2, 0, 0.1, 0.05, 0xd8b87e),
    ell(0.11, 0.1, 0.12, 0, 0.27, 0.29, 0x8a6440), ell(0.06, 0.04, 0.05, 0, 0.24, 0.39, 0xe8d6b0), ell(0.02, 0.02, 0.02, 0, 0.26, 0.43, INK, {}, 5),
    ell(0.025, 0.03, 0.015, -0.08, 0.37, 0.26, 0x6e4c30, {}, 5), ell(0.025, 0.03, 0.015, 0.08, 0.37, 0.26, 0x6e4c30, {}, 5),
    ell(0.016, 0.02, 0.012, -0.06, 0.3, 0.37, INK, {}, 5), ell(0.016, 0.02, 0.012, 0.06, 0.3, 0.37, INK, {}, 5),
    ell(0.06, 0.06, 0.15, 0, 0.18, -0.36, 0x6e4c30, { pitch: -0.3 }),
  ]);
  root.add(m);
  return { root, body: m };
}

/** A trout (about 0.3 m): silver with a pink stripe. */
export function drawTrout(/** @type {number} */ i) {
  const m = mesh(`granite:trout-${i}`, [ell(0.035, 0.05, 0.13, 0, 0, 0, 0xc4d4d8), ell(0.036, 0.012, 0.11, 0, 0.005, 0, 0xe39a8f), ell(0.012, 0.06, 0.05, 0, 0, -0.16, 0x9db4bc, { pitch: 0.2 })]);
  m.castShadow = false;
  return m;
}
