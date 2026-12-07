// What the medicine cat's quest puts in the world (docs/superpowers/specs/2026-12-06-role-quests-design.md, sections 4 and 5.1): a
// sprig of healing plant, the three piles of the herb store, the quest marker over the mentor, the glint that shows a plant from afar,
// and her herb pouch. Small shared-geometry meshes, never cast shadows. Lazy, with the role quests' chunk.
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';

const GREEN = [0x4f9a4a, 0x6cc070, 0x3f8a40];
const FLOWER = 0xb36ad8;
const noCast = (/** @type {THREE.Object3D} */ o) => { o.traverse((m) => { m.userData.noCast = true; m.castShadow = false; }); return o; };

const BLADE = new THREE.ConeGeometry(0.035, 0.34, 4).translate(0, 0.17, 0);
const BUD = new THREE.SphereGeometry(0.05, 6, 4);
const MOUND = new THREE.SphereGeometry(0.34, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.62, 1);
const LEAF = new THREE.SphereGeometry(0.1, 6, 4).scale(1, 0.25, 0.6);
const POUCH = new THREE.SphereGeometry(0.04, 8, 6).scale(1, 1.15, 0.8);
const GLINT = new THREE.ConeGeometry(0.1, 0.22, 4).rotateX(Math.PI);
const GEM = new THREE.OctahedronGeometry(0.13);

/** A sprig of healing plant: four blades and a purple bud, lying in the grass. @param {string} [name] */
export function herb(name = 'rq:herb') {
  const g = new THREE.Group();
  g.name = name;
  GREEN.concat(GREEN[1]).forEach((c, i) => {
    const b = new THREE.Mesh(BLADE, litMaterial(c));
    b.rotation.set(Math.sin(i * 2.1) * 0.35, i * 1.3, Math.cos(i * 2.1) * 0.35);
    g.add(b);
  });
  const bud = new THREE.Mesh(BUD, litMaterial(FLOWER, { emissive: 0x3a1450 }));
  bud.position.y = 0.37;
  g.add(bud);
  return noCast(g);
}

/** One pile of the herb store: a mound of leaves in its own colour that can glow. @param {number} colour @param {string} [name] */
export function pile(colour, name = 'rq:pile') {
  const g = new THREE.Group();
  g.name = name;
  const mat = litMaterial(colour, { emissive: 0x000000 });
  g.add(new THREE.Mesh(MOUND, mat));
  for (let i = 0; i < 5; i++) {
    const leaf = new THREE.Mesh(LEAF, litMaterial(GREEN[i % 3]));
    const a = i * 1.26;
    leaf.position.set(Math.cos(a) * 0.2, 0.17, Math.sin(a) * 0.2);
    leaf.rotation.set(0.3 * Math.cos(a), a, 0.3 * Math.sin(a));
    g.add(leaf);
  }
  g.userData.glow = (/** @type {number} */ k) => { mat.emissive.setHex(0xffe27a); mat.emissiveIntensity = k * 1.4; g.scale.setScalar(1 + k * 0.18); };
  return noCast(g);
}

/** The quest marker over a mentor: a gold gem that bobs and turns (the walk moves it). */
export function marker() {
  const m = new THREE.Mesh(GEM, litMaterial(0xffd34d, { emissive: 0x9a6a00 }));
  m.name = 'rq:marker';
  return noCast(m);
}

/** A gold arrowhead over the next thing, seen from afar (a help, shown after a while without progress). */
export function glint() {
  const m = new THREE.Mesh(GLINT, litMaterial(0xffd34d, { emissive: 0x9a6a00 }));
  m.name = 'rq:glint';
  m.visible = false;
  return noCast(m);
}

/** The herb pouch: a small leaf pouch on a green cord, hung at the neck in the head's own frame (where a collar's charm hangs). */
export function pouch() {
  const g = new THREE.Group();
  g.name = 'rq:pouch';
  const bag = new THREE.Mesh(POUCH, litMaterial(0x5e9e4c));
  bag.position.set(0, -0.012, 0);
  const flap = new THREE.Mesh(new THREE.ConeGeometry(0.034, 0.03, 6).rotateX(Math.PI), litMaterial(0x4a8a3c));
  flap.position.set(0, 0.032, 0);
  const cord = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.005, 4, 12, Math.PI), litMaterial(0x8a6a3c));
  cord.position.set(0, 0.04, 0.012);
  cord.rotation.set(0.3, 0, Math.PI);
  const tip = new THREE.Mesh(BUD, litMaterial(FLOWER));
  tip.scale.setScalar(0.4);
  tip.position.set(0, 0.052, -0.012);
  g.add(bag, flap, cord, tip);
  g.scale.setScalar(1.8);
  return noCast(g);
}

/** Where a pouch hangs and where a herb is held, in the cat's head frame (the nose is at -z). */
export const POUCH_AT = Object.freeze({ x: 0, y: -0.2, z: -0.09 });
export const MOUTH_AT = Object.freeze({ x: 0, y: -0.07, z: -0.2 });

const MOUSE_BODY = new THREE.SphereGeometry(0.07, 7, 5).scale(1.5, 0.8, 0.9);
const MOUSE_EAR = new THREE.SphereGeometry(0.03, 5, 4).scale(1, 1, 0.3);
const MOUSE_TAIL = new THREE.CylinderGeometry(0.004, 0.004, 0.14, 3).rotateZ(Math.PI / 2);
/** The fresh-kill she carries to the elders: a small grey mouse (the prey itself is the critters' own). @param {string} [name] */
export function mouse(name = 'rq:mouse') {
  const g = new THREE.Group();
  g.name = name;
  const grey = litMaterial(0x9a9aa6), pink = litMaterial(0xd98a9a);
  g.add(new THREE.Mesh(MOUSE_BODY, grey));
  const ear = new THREE.Mesh(MOUSE_EAR, pink);
  ear.position.set(0.07, 0.05, 0.035);
  g.add(ear, ear.clone().translateZ(-0.07));
  const tail = new THREE.Mesh(MOUSE_TAIL, pink);
  tail.position.set(-0.17, -0.01, 0);
  g.add(tail);
  return noCast(g);
}

const TUFT = new THREE.SphereGeometry(0.13, 6, 4).scale(1, 0.45, 1);
/** A bundle of moss: three flat green tufts in a heap, lying in the grass or carried in the mouth. @param {string} [name] */
export function moss(name = 'rq:moss') {
  const g = new THREE.Group();
  g.name = name;
  [0x6f9e3e, 0x86b04a, 0x5a8a38].forEach((c, i) => {
    const tuft = new THREE.Mesh(TUFT, litMaterial(c));
    tuft.position.set(Math.cos(i * 2.1) * 0.08, 0.03 + i * 0.035, Math.sin(i * 2.1) * 0.08);
    tuft.rotation.y = i * 1.1;
    g.add(tuft);
  });
  return noCast(g);
}

const POST = new THREE.CylinderGeometry(0.045, 0.06, 0.62, 6).translate(0, 0.31, 0);
const BAND = new THREE.CylinderGeometry(0.068, 0.068, 0.1, 6).translate(0, 0.46, 0);
/** A border mark: a short post with a band that is dull until it is marked, then glows in her colour (`userData.mark(true)`). @param {string} [name] */
export function borderPost(name = 'rq:post') {
  const g = new THREE.Group();
  g.name = name;
  g.add(new THREE.Mesh(POST, litMaterial(0x7a5a38)));
  const band = new THREE.Mesh(BAND, litMaterial(0x8a8a8a));
  g.add(band);
  g.userData.mark = (/** @type {boolean} */ on) => { band.material = litMaterial(on ? 0xe0782f : 0x8a8a8a, on ? { emissive: 0x7a3a10 } : {}); };
  return noCast(g);
}
