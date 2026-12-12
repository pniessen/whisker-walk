// The shapes the walk's friendly life (snowvillecritters.js: the fox kit and the shy hare) shares with the near-animal shapes (snowvillefauna.js), and the little primitives both are built from.
// Kept apart so the story stage carries only these two. Same rules: faces +z, feet at y 0, metres, pure.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { paint } from './snowvilleparts.js';

export const FOXC = 0xd8702c; export const WHITE = 0xf8f4ec; export const DARK = 0x2a2220; export const SNOW = 0xdfe9f8; export const PINK = 0xf0a8b4; export const RED = 0xc8283a; export const CARROT = 0xf08a24; export const COAL = 0x15161c; export const AMBER = 0xf4c33c;

/** a squashed sphere: centre, half-sizes, colour; w x h segments (6x3 = 24 triangles, 5x3 = 20) @returns {THREE.BufferGeometry} */
export const E = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ rx, /** @type {number} */ ry, /** @type {number} */ rz, /** @type {number} */ hex, w = 6, h = 3, tilt = 0) => paint(new THREE.SphereGeometry(1, w, h).scale(rx, ry, rz).rotateX(tilt).translate(x, y, z), hex);
/** a little bead (eyes, noses): 8 triangles */
export const dot = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ r, /** @type {number} */ hex) => paint(new THREE.OctahedronGeometry(r * 1.15).translate(x, y, z), hex);
/** a cone standing up (+y) before it is turned about x (forward = +PI/2) then z */
export const C = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ r, /** @type {number} */ len, /** @type {number} */ hex, rx = 0, rz = 0, seg = 4) => paint(new THREE.ConeGeometry(r, len, seg).rotateX(rx).rotateZ(rz).translate(x, y, z), hex);
export const box = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ d, /** @type {number} */ hex, rx = 0, rz = 0) => paint(new THREE.BoxGeometry(w, h, d).rotateX(rx).rotateZ(rz).translate(x, y, z), hex);
export const ring = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ r, /** @type {number} */ tube, /** @type {number} */ hex, rx = 0) => paint(new THREE.TorusGeometry(r, tube, 3, 6).rotateX(Math.PI / 2 + rx).translate(x, y, z), hex);
export const FWD = Math.PI / 2;
export const both = (/** @type {(s: number) => THREE.BufferGeometry[]} */ f) => [...f(-1), ...f(1)];

/** a fox's head at (x, y, z) looking +z: skull, white cheeks, a long muzzle with a black nose, two tall pointed ears with dark insides; eyes open or shut */
export function foxHead(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, shut = false) {
  return [
    E(x, y, z, 0.17, 0.145, 0.14, FOXC), E(x, y - 0.055, z + 0.05, 0.15, 0.08, 0.11, WHITE),
    C(x, y - 0.035, z + 0.18, 0.075, 0.18, WHITE, FWD), E(x, y - 0.005, z + 0.15, 0.045, 0.04, 0.09, FOXC, 5, 3), dot(x, y - 0.025, z + 0.27, 0.03, DARK),
    ...both((s) => [C(x + s * 0.1, y + 0.19, z - 0.02, 0.075, 0.21, FOXC, 0, -s * 0.2), C(x + s * 0.1, y + 0.18, z + 0.012, 0.042, 0.14, DARK, 0, -s * 0.2),
      shut ? box(x + s * 0.07, y + 0.025, z + 0.135, 0.06, 0.012, 0.02, DARK, 0, -s * 0.25) : dot(x + s * 0.07, y + 0.035, z + 0.125, 0.026, DARK)]),
  ];
}
/** asleep, curled: the head down on the paws, eyes shut, ears up, the tail wrapped round the front with its white tip under the chin (about 0.8 m across) */
export function foxCurlGeometry() {
  return mergeGeometries([
    E(0, 0.16, -0.1, 0.27, 0.17, 0.19, FOXC), E(-0.19, 0.15, 0.04, 0.16, 0.15, 0.19, FOXC), E(0.19, 0.13, 0.02, 0.15, 0.13, 0.17, FOXC), E(0.19, 0.09, 0.15, 0.09, 0.08, 0.09, WHITE, 5, 3),
    ...foxHead(0.1, 0.2, 0.16, true),
    E(-0.31, 0.09, 0.14, 0.11, 0.09, 0.15, FOXC), E(-0.2, 0.085, 0.31, 0.14, 0.085, 0.09, FOXC), E(-0.02, 0.075, 0.38, 0.14, 0.075, 0.08, FOXC, 6, 3), E(0.16, 0.07, 0.39, 0.11, 0.062, 0.07, WHITE, 6, 3),
  ]);
}
export function snowHareGeometry() {
  const FUR = 0xc3cde2;
  return mergeGeometries([
    E(0, 0.27, -0.06, 0.17, 0.19, 0.27, FUR, 6, 3, -0.15), E(0, 0.36, 0.12, 0.11, 0.15, 0.12, WHITE), E(0, 0.55, 0.2, 0.125, 0.12, 0.135, FUR), E(0, 0.29, -0.34, 0.08, 0.08, 0.08, WHITE, 5, 3), dot(0, 0.53, 0.335, 0.025, PINK),
    ...both((s) => [E(s * 0.055, 0.82, 0.15, 0.042, 0.2, 0.025, FUR, 5, 3, -0.2), E(s * 0.055, 0.82, 0.172, 0.022, 0.15, 0.01, PINK, 4, 3, -0.2), dot(s * 0.08, 0.59, 0.29, 0.024, COAL),
      E(s * 0.13, 0.07, 0, 0.065, 0.065, 0.19, FUR, 5, 3), E(s * 0.07, 0.09, 0.22, 0.045, 0.1, 0.06, WHITE, 5, 3)]),
  ]);
}
