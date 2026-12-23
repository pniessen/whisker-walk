// The Steppe's animals as shapes: the near horse in its moving pieces, the simple solid horse for the middle distance, and the crane.
// Built like the Tumbleford pony (rounded parts in vertex colour, one shade each), facing +z. A white part takes the coat's colour
// from its instance; a darker part (mane, hooves, muzzle) stays darker than whatever coat it is given.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/** A piece of an animal: a shape, turned (pitch, then roll), moved to its place and given one shade. @param {THREE.BufferGeometry} g @param {number} shade */
export function part(g, shade, x = 0, y = 0, z = 0, rx = 0, rz = 0) {
  const c = new THREE.Color(shade), n = g.index ? g.toNonIndexed() : g;
  if (rx) n.rotateX(rx);
  if (rz) n.rotateZ(rz);
  n.translate(x, y, z);
  n.deleteAttribute('uv');
  n.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n.getAttribute('position').count }, () => [c.r, c.g, c.b]).flat(), 3));
  return n;
}
export const merged = (/** @type {THREE.BufferGeometry[]} */ parts) => { const g = mergeGeometries(parts) ?? new THREE.BufferGeometry(); for (const p of parts) p.dispose(); return g; };
export const box = (/** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ d) => new THREE.BoxGeometry(w, h, d);
export const egg = (/** @type {number} */ rx, /** @type {number} */ ry, /** @type {number} */ rz, w = 8, h = 6) => new THREE.SphereGeometry(1, w, h).scale(rx, ry, rz);
const tube = (/** @type {number} */ top, /** @type {number} */ bottom, /** @type {number} */ len, sides = 5) => new THREE.CylinderGeometry(top, bottom, len, sides, 1, true);

/** The coats: dun, bay, grey and chestnut; and each one's mane and tail. The dun alone wears the dark stripe down its back. */
export const COATS = [0xc09a62, 0x7a4528, 0xb4b0a8, 0x9c5a30];
export const MANES = [0x2e241c, 0x1c1612, 0x6a6660, 0x5e3218];
export const DUN = 0;
const MANE = 0x3a3430, HOOF = 0x2a2420, MUZZLE = 0x5a5048, EYE = 0x141010, SOCK = 0x9a948c;

/** Where the moving pieces hang from the body, in the horse's own space (before its size). */
export const HORSE_AT = Object.freeze({ neck: [0, 1.1, 0.56], tail: [0, 1.16, -0.72], ears: [0, 0.7, 0.34], hipY: 0.8, hipX: 0.16, hipZ: 0.44 });

/** The near horse: a stocky body (barrel, deep chest, round rump), the neck with its long head, short upright mane and muzzle, the ears,
 *  a thick tail, the dun's back stripe, and one leg with a knee and a hoof (hung from its top, 0.8 long). */
export function horseShapes() {
  const body = merged([
    part(egg(0.32, 0.35, 0.62, 8, 5), 0xffffff, 0, 1.0, 0), part(egg(0.29, 0.36, 0.3, 6, 4), 0xffffff, 0, 1.02, 0.42), part(egg(0.3, 0.33, 0.32, 6, 4), 0xffffff, 0, 1.04, -0.42),
  ]);
  const neck = merged([
    part(tube(0.14, 0.21, 0.66, 5), 0xffffff, 0, 0.26, 0.17, 0.62),
    part(egg(0.13, 0.15, 0.18, 5, 3), 0xffffff, 0, 0.6, 0.38), // the skull
    part(egg(0.1, 0.1, 0.27, 5, 3), 0xffffff, 0, 0.5, 0.58, 0.5), // the long face, sloping down
    part(egg(0.09, 0.085, 0.1, 5, 3), MUZZLE, 0, 0.37, 0.76),
    ...[-1, 1].map((sx) => part(egg(0.03, 0.03, 0.03, 3, 2), EYE, sx * 0.12, 0.6, 0.45)),
    part(egg(0.035, 0.11, 0.34, 4, 2), MANE, 0, 0.36, 0.06, -0.95), // the short upright mane, along the neck's crest
    part(egg(0.03, 0.06, 0.08, 3, 2), MANE, 0, 0.72, 0.36), // the forelock
  ]);
  const ears = merged([-1, 1].map((sx) => part(new THREE.ConeGeometry(0.045, 0.16, 3, 1, true), 0xffffff, sx * 0.075, 0.07, 0, -0.15, -sx * 0.25)));
  const tail = merged([part(egg(0.08, 0.09, 0.1, 4, 3), 0xffffff, 0, -0.04, 0), part(egg(0.085, 0.3, 0.1, 5, 3), 0xffffff, 0, -0.3, -0.06), part(egg(0.08, 0.2, 0.09, 4, 2), 0xffffff, 0, -0.58, -0.08)]);
  const stripe = part(egg(0.05, 0.035, 0.78, 4, 2), 0xffffff, 0, 1.36, -0.04);
  const leg = merged([
    part(tube(0.1, 0.065, 0.36, 4), 0xffffff, 0, -0.16, 0), // the forearm
    part(egg(0.065, 0.07, 0.07, 4, 2), 0xffffff, 0, -0.36, 0.01), // the knee
    part(tube(0.05, 0.055, 0.32, 4), SOCK, 0, -0.54, 0), // the cannon
    part(tube(0.06, 0.08, 0.1, 4), HOOF, 0, -0.75, 0.01), // the hoof
  ]);
  return { body, neck, ears, tail, stripe, leg };
}

/** The middle-distance horse: one small solid (body, legs, neck, head, tail), lit, that keeps its shape from every side. `down` has its head in the grass. */
export function midHorse(/** @type {boolean} */ down) {
  const leg = (/** @type {number} */ x, /** @type {number} */ z) => part(new THREE.ConeGeometry(0.075, 0.84, 3, 1, true), 0xd8d0c8, x, 0.42, z, Math.PI);
  const neck = down ? part(tube(0.1, 0.17, 0.7, 3), 0xffffff, 0, 0.82, 0.68, 2.2) : part(tube(0.1, 0.17, 0.66, 3), 0xffffff, 0, 1.3, 0.66, 0.6);
  const head = down ? part(new THREE.ConeGeometry(0.11, 0.5, 3, 1, true), 0xffffff, 0, 0.38, 0.86, Math.PI * 0.92) : part(new THREE.ConeGeometry(0.11, 0.5, 3, 1, true), 0xffffff, 0, 1.52, 0.96, 2.1);
  return merged([part(egg(0.3, 0.33, 0.68, 4, 3), 0xffffff, 0, 1.0, 0), neck, head, part(new THREE.ConeGeometry(0.09, 0.6, 3, 1, true), MANE, 0, 0.84, -0.74, -0.35), leg(-0.15, 0.42), leg(0.15, 0.42), leg(-0.15, -0.42), leg(0.15, -0.42)]);
}

/** A crane in the air, facing +z: neck straight out ahead with the red crown, legs straight out behind, and broad wings with dark tips in a shallow V. */
export function craneShape() {
  const wing = (/** @type {number} */ s) => [part(box(0.62, 0.03, 0.46), 0xa8aeb4, s * 0.36, 0.1, 0.02, 0, s * 0.2), part(box(0.56, 0.025, 0.32), 0x9aa0a8, s * 0.94, 0.22, 0.04, 0, s * 0.2), part(box(0.24, 0.02, 0.26), 0x2e3034, s * 1.3, 0.3, 0.05, 0, s * 0.2)];
  return merged([
    part(egg(0.14, 0.13, 0.44, 6, 4), 0xb4b8bc), part(box(0.05, 0.05, 0.62), 0x3a3c40, 0, 0.04, 0.68), part(box(0.07, 0.08, 0.14), 0xb4b8bc, 0, 0.05, 1.04),
    part(box(0.05, 0.05, 0.04), 0xb8382a, 0, 0.1, 1.06), part(box(0.025, 0.025, 0.16), 0x55585e, 0, 0.04, 1.18), // the crown and the bill
    part(box(0.03, 0.03, 0.62), 0x2e3034, 0, -0.04, -0.72), ...wing(1), ...wing(-1),
  ]);
}
