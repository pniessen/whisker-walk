// LIVELY WORLDS: THE NATURAL SMALL THINGS. Pieces for the places nobody built (a desert, a steppe, a moor, a meadow), where a crate or a barrel would be a
// lie: rocks, pebbles, a stump, a tuft of grass, a flower, a dead branch, a shell, a cactus, a burrow mound. Same shape as pieces.js (a piece is a list of
// painted parts in its own frame, standing on y 0, first colour the one a plan may change); pieces.js spreads these into its own tables.
// No clock, no random number: the same piece every walk.
import * as THREE from 'three';
import { place } from '../hollowkit.js';

/** @typedef {[THREE.BufferGeometry, number]} Part */
/** @typedef {(c: number) => Part[]} PieceFn */
/** @typedef {{ sx?: number, sy?: number, sz?: number, yaw?: number, pitch?: number, roll?: number }} Turn */

const PI = Math.PI;
const cyl = (/** @type {number} */ rt, /** @type {number} */ rb, /** @type {number} */ h, /** @type {number} */ seg, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {Turn} */ o = {}) => place(new THREE.CylinderGeometry(rt, rb, h, seg), x, y, z, o);
const ball = (/** @type {number} */ r, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {Turn} */ o = {}) => place(new THREE.IcosahedronGeometry(r, r < 0.12 ? 0 : 1), x, y, z, o);
const cone = (/** @type {number} */ r, /** @type {number} */ h, /** @type {number} */ seg, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {Turn} */ o = {}) => place(new THREE.ConeGeometry(r, h, seg), x, y, z, o);
const FLAT = { pitch: PI / 2 };

const EARTH = 0x6a4a32;
const LEAF = 0x6f8f4a;
const BARK = 0x6b4a2c;
const CUT = 0xd9b07a;

/** @type {Record<string, PieceFn>} */
export const NATURAL_PIECES = {
  rock: (c) => [[ball(0.3, 0, 0.14, 0, { sy: 0.55, sx: 1.1 }), c], [ball(0.14, 0.26, 0.07, 0.12, { sy: 0.6 }), c]],
  pebbles: (c) => [[ball(0.07, 0, 0.035, 0, { sy: 0.6 }), c], [ball(0.05, 0.15, 0.025, 0.06, { sy: 0.6 }), c], [ball(0.06, -0.1, 0.03, 0.12, { sy: 0.6 }), c], [ball(0.04, 0.05, 0.02, -0.14, { sy: 0.6 }), c]],
  stump: (c) => [[cyl(0.22, 0.26, 0.4, 8, 0, 0.2, 0), c], [cyl(0.2, 0.2, 0.02, 8, 0, 0.405, 0), CUT], [cyl(0.05, 0.12, 0.1, 5, 0.22, 0.04, 0.1, { roll: 0.5 }), c]],
  tuft: (c) => [[cone(0.03, 0.34, 4, -0.07, 0.17, 0, { roll: 0.2 }), c], [cone(0.03, 0.4, 4, 0, 0.2, 0.02), c], [cone(0.03, 0.3, 4, 0.07, 0.15, -0.02, { roll: -0.25 }), c], [cone(0.03, 0.26, 4, 0.02, 0.13, 0.08, { pitch: 0.2 }), c], [cone(0.03, 0.28, 4, -0.03, 0.14, -0.07, { pitch: -0.2 }), c]],
  flower: (c) => [[cyl(0.012, 0.012, 0.3, 4, 0, 0.15, 0), LEAF], [ball(0.07, 0, 0.32, 0, { sy: 0.6 }), c], [ball(0.03, 0, 0.35, 0), 0xf2d24a], [ball(0.04, 0.06, 0.1, 0, { sy: 0.4, sx: 2 }), LEAF]],
  branch: (c) => [[cyl(0.03, 0.04, 1.1, 5, 0, 0.04, 0, { pitch: PI / 2, roll: 0.1 }), c], [cyl(0.015, 0.025, 0.45, 4, 0.2, 0.06, 0.16, { pitch: PI / 2, yaw: 0.7 }), c], [cyl(0.012, 0.02, 0.3, 4, -0.25, 0.07, -0.1, { pitch: PI / 2, yaw: -0.6 }), c]],
  shell: (c) => [[ball(0.1, 0, 0.05, 0, { sy: 0.5, sz: 0.8 }), c], [ball(0.06, 0.03, 0.08, 0, { sy: 0.6 }), 0xf3d9d0]],
  cactus: (c) => [[cyl(0.1, 0.12, 0.7, 7, 0, 0.35, 0), c], [ball(0.1, 0, 0.7, 0, { sy: 0.8 }), c], [cyl(0.05, 0.05, 0.26, 6, 0.17, 0.38, 0, { roll: PI / 2 }), c], [cyl(0.05, 0.05, 0.24, 6, 0.27, 0.5, 0), c], [ball(0.05, 0.27, 0.62, 0), c], [cyl(0.04, 0.04, 0.2, 6, -0.15, 0.3, 0, { roll: PI / 2 }), c], [cyl(0.04, 0.04, 0.2, 6, -0.25, 0.4, 0), c]],
  mound: (c) => [[ball(0.34, 0, 0.1, 0, { sy: 0.36, sx: 1.1 }), c], [ball(0.1, 0.05, 0.12, 0.2, { sy: 0.4 }), EARTH]],
};

/** The colour each natural piece has when a plan gives none. */
export const NATURAL_BASE = Object.freeze(/** @type {Record<string, number>} */ ({ rock: 0x8d8a82, pebbles: 0xa09a8e, stump: BARK, tuft: LEAF, flower: 0xd86aa0, branch: BARK, shell: 0xeed8c8, cactus: 0x5f8a4a, mound: 0x9a7a52 }));

/** How tall each natural piece is at size 1; the low ones (a tuft, a flower, a shell) are not a shelf and are left out. */
export const NATURAL_TOP = Object.freeze(/** @type {Record<string, number>} */ ({ rock: 0.3, stump: 0.41, cactus: 0.8, mound: 0.22 }));

/** The collider's radius of the natural pieces that stand solid (wider than 0.4 m and taller than 0.3 m): a stump and a cactus. The rock is low enough to step on, the rest lie flat. */
export const NATURAL_SOLID_R = Object.freeze(/** @type {Record<string, number>} */ ({ stump: 0.26, cactus: 0.2 }));
