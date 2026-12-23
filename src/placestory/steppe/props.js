// The Steppe story's things, drawn plain (primitives and one material each; the host frees them when the walk ends): Felt, three cranes, a foal, the herd's dust, the low sun, the lit door, the icon bubble
// (a horse, a crane, an eye, a tent, a heart) and a soft ring by Felt. No writing, no flag, no blue cloth.
import * as THREE from 'three';
import { buildCat } from '../../cat/model.js';

const lit = (/** @type {number} */ color, roughness = 0.85) => new THREE.MeshStandardMaterial({ color, roughness });
const flat = (/** @type {number} */ color, opacity = 1) => new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, depthWrite: opacity >= 1 });
/** Seen through the air from a long way off. */
const clear = (/** @type {number} */ color, opacity = 1) => Object.assign(flat(color, opacity), { fog: false });
const mesh = (/** @type {THREE.BufferGeometry} */ geo, /** @type {THREE.Material} */ m, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {THREE.Object3D} */ into) => {
  const o = new THREE.Mesh(geo, m);
  o.position.set(x, y, z);
  o.castShadow = false;
  o.userData.noCast = true;
  into.add(o);
  return o;
};
const ball = (/** @type {number} */ r) => new THREE.SphereGeometry(r, 10, 8);
const group = (/** @type {string} */ name) => { const g = new THREE.Group(); g.name = `steppe-story:${name}`; return g; };

const CREAM = 0xe9dfc8, SADDLE = 0x77726a, SILVER = 0xc9ced4, CRANE = 0x9aa0a8, DARK = 0x3a332c, FOAL = 0x9a6b45, MANE = 0x4a3326, HEART = 0xe8607a, WARM = 0xffb45a, SUN = 0xffc46a, DUST = 0xd8c29a;

/** Felt: a small cream cat with a darker grey saddle of fur and a thin silver collar. Faces -z, as the game's cats do. */
export function felt() {
  const g = group('felt');
  const cat = buildCat('tabby', { collar: null, head: null, face: null, neck: null, body: null, back: null, feet: null }, { style: Object.freeze({ base: CREAM, belly: 0xf6f0e0, accent: 0xb9ae98, scale: 0.92, stripes: false }) });
  cat.traverse((o) => {
    if (/** @type {THREE.Mesh} */ (o).isMesh) { o.castShadow = false; o.userData.noCast = true; }
  });
  cat.userData.noContactShadow = true;
  g.add(cat);
  mesh(ball(0.17), lit(SADDLE, 1), 0, 0.53, 0.07, g).scale.set(1.02, 0.5, 1.25);
  mesh(new THREE.TorusGeometry(0.115, 0.016, 6, 16), lit(SILVER, 0.35), 0, 0.6, -0.2, g).rotation.x = Math.PI / 2 - 0.5;
  return g;
}

// Joint heights inside a figure (offsets in the figure's own group; the group is what stands on the ground).
const WING_HINGE_UP = 0.95, FOAL_NECK_UP = 0.95;

/** A crane standing with its feet on y 0, facing +z; `wings(k)` opens them (0 folded, 1 spread, negative is a downbeat). */
export function crane() {
  const g = group('crane');
  const body = lit(CRANE), dark = lit(DARK);
  mesh(ball(0.3), body, 0, 0.85, 0, g).scale.set(0.8, 0.75, 1.5);
  mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.62, 7), body, 0, 1.16, 0.42, g).rotation.x = 0.55;
  mesh(ball(0.1), body, 0, 1.45, 0.6, g);
  mesh(ball(0.055), lit(0xb0463c), 0, 1.54, 0.6, g);
  mesh(new THREE.ConeGeometry(0.035, 0.24, 6), dark, 0, 1.44, 0.78, g).rotation.x = Math.PI / 2;
  mesh(new THREE.ConeGeometry(0.14, 0.4, 7), dark, 0, 0.82, -0.52, g).rotation.x = -Math.PI / 2;
  for (const sx of [-1, 1]) mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.72, 5), dark, sx * 0.1, 0.36, 0, g);
  const wings = [-1, 1].map((sx) => {
    const hinge = new THREE.Group();
    hinge.position.set(sx * 0.18, WING_HINGE_UP, 0);
    mesh(new THREE.BoxGeometry(1.0, 0.04, 0.42), body, sx * 0.5, 0, 0, hinge);
    mesh(new THREE.BoxGeometry(0.34, 0.035, 0.34), dark, sx * 1.12, 0, -0.04, hinge);
    g.add(hinge);
    return { hinge, sx };
  });
  const open = (/** @type {number} */ k) => {
    for (const { hinge, sx } of wings) { hinge.rotation.z = sx * k * 0.55; hinge.scale.x = k === 0 ? 0.18 : 1; }
  };
  open(0);
  return { group: g, wings: open };
}

/** A foal with its feet on y 0, facing +z; `head(k)`: 0 up, 1 down to drink. */
export function foal() {
  const g = group('foal');
  const coat = lit(FOAL, 0.95), mane = lit(MANE, 1);
  mesh(ball(0.3), coat, 0, 0.82, 0, g).scale.set(0.85, 0.85, 1.55);
  for (const [x, z] of [[-0.14, 0.28], [0.14, 0.28], [-0.14, -0.28], [0.14, -0.28]]) mesh(new THREE.CylinderGeometry(0.055, 0.04, 0.7, 6), coat, x, 0.35, z, g);
  mesh(new THREE.ConeGeometry(0.07, 0.45, 6), mane, 0, 0.72, -0.52, g).rotation.x = 0.5;
  const neck = new THREE.Group();
  neck.position.set(0, FOAL_NECK_UP, 0.36);
  mesh(new THREE.CylinderGeometry(0.09, 0.13, 0.5, 8), coat, 0, 0.2, 0.08, neck).rotation.x = 0.4;
  mesh(ball(0.13), coat, 0, 0.45, 0.24, neck).scale.set(0.85, 0.9, 1.45);
  for (const sx of [-1, 1]) mesh(new THREE.ConeGeometry(0.035, 0.13, 5), mane, sx * 0.07, 0.6, 0.17, neck);
  mesh(new THREE.BoxGeometry(0.04, 0.42, 0.1), mane, 0, 0.24, -0.03, neck).rotation.x = 0.4;
  g.add(neck);
  return { group: g, head: (/** @type {number} */ k) => { neck.rotation.x = k * 1.75; } };
}

/** A tall soft column of dust, seen from a long way off; `drift(t)` turns it gently. */
export function dust() {
  const g = group('dust');
  const m = clear(DUST, 0.34);
  const puffs = [0, 1, 2, 3, 4, 5].map((i) => mesh(ball(1.6 + i * 0.45), m, Math.sin(i * 2.4) * 1.2, 1.5 + i * 2.4, Math.cos(i * 2.4) * 1.2, g));
  return { group: g, drift: (/** @type {number} */ t) => puffs.forEach((p, i) => p.position.set(Math.sin(i * 2.4 + t * 0.4) * 1.2, 1.5 + i * 2.4, Math.cos(i * 2.4 + t * 0.4) * 1.2)) };
}

/** The low evening sun with a soft halo. */
export function sun() {
  const g = group('sun');
  mesh(new THREE.SphereGeometry(4, 18, 12), clear(SUN), 0, 0, 0, g);
  mesh(new THREE.SphereGeometry(7, 18, 12), clear(WARM, 0.25), 0, 0, 0, g);
  return g;
}

/** A warm lit doorway and a lamp over it: the tent to walk home to. Faces +z. */
export function doorLight() {
  const g = group('door');
  mesh(new THREE.PlaneGeometry(0.95, 1.35), clear(WARM, 0.85), 0, 0.72, 0, g);
  mesh(ball(0.16), clear(0xffe2a0), 0, 1.65, 0.1, g);
  mesh(ball(0.55), clear(WARM, 0.28), 0, 1.65, 0.1, g);
  return g;
}

/** A soft ring on the ground where Felt sits. */
export function callRing() {
  const g = group('ring');
  mesh(new THREE.RingGeometry(0.7, 0.84, 28), Object.assign(flat(0xfff2b8, 0.7), { side: THREE.DoubleSide }), 0, 0, 0, g).rotation.x = -Math.PI / 2;
  return g;
}

/** The icon bubble: a pale ball with a small picture inside. `show(name)`; null hides it. */
export function bubble() {
  const g = group('bubble');
  const shell = flat(0xffffff, 0.85);
  shell.side = THREE.BackSide; // (only its far side is drawn, so the picture inside stands out clear against it)
  mesh(new THREE.SphereGeometry(0.34, 14, 10), shell, 0, 0, 0, g);
  const pics = { horse: new THREE.Group(), crane: new THREE.Group(), eye: new THREE.Group(), tent: new THREE.Group(), heart: new THREE.Group() };
  const box = (/** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ color, /** @type {THREE.Object3D} */ into, turn = 0) => {
    mesh(new THREE.BoxGeometry(w, h, 0.04), flat(color), x, y, 0, into).rotation.z = turn;
  };
  box(0.22, 0.1, -0.02, 0, FOAL, pics.horse);
  box(0.07, 0.15, 0.1, 0.07, FOAL, pics.horse, -0.5);
  box(0.1, 0.06, 0.16, 0.13, FOAL, pics.horse);
  for (const x of [-0.1, -0.05, 0.04, 0.09]) box(0.025, 0.12, x, -0.1, MANE, pics.horse);
  for (const sx of [-1, 1]) box(0.2, 0.05, sx * 0.09, 0.03, DARK, pics.crane, sx * 0.4);
  mesh(ball(0.05), flat(DARK), 0, -0.02, 0, pics.crane);
  mesh(ball(0.14), flat(0xffffff), 0, 0, 0, pics.eye).scale.set(1.3, 0.75, 0.3);
  mesh(new THREE.TorusGeometry(0.13, 0.018, 6, 18), flat(DARK), 0, 0, 0.02, pics.eye).scale.set(1.4, 0.8, 1);
  mesh(ball(0.06), flat(DARK), 0, 0, 0.05, pics.eye);
  mesh(new THREE.ConeGeometry(0.2, 0.13, 10), flat(SADDLE), 0, 0.07, 0, pics.tent);
  box(0.34, 0.14, 0, -0.07, 0xb7a88a, pics.tent);
  mesh(new THREE.BoxGeometry(0.08, 0.1, 0.06), flat(WARM), 0, -0.09, 0.01, pics.tent);
  for (const sx of [-1, 1]) mesh(ball(0.075), flat(HEART), sx * 0.058, 0.035, 0, pics.heart);
  mesh(new THREE.ConeGeometry(0.125, 0.14, 12), flat(HEART), 0, -0.055, 0, pics.heart).rotation.z = Math.PI;
  for (const p of Object.values(pics)) { p.visible = false; g.add(p); }
  return {
    group: g,
    show(/** @type {keyof typeof pics | null} */ name) {
      g.visible = name !== null;
      for (const [k, p] of Object.entries(pics)) p.visible = k === name;
    },
  };
}
