// LIVELY WORLDS: THE SMALL THINGS. Every detail piece a new world dresses itself with, made in code (no file, no texture): crates, barrels, sacks, baskets,
// rope, buckets, ladders, planks, pots, jars, lanterns, tools, brooms, washing lines, picture signs, wheels, stools, and the wall's and roof's little
// things (hooks, brackets, pipes, vents, gutters, bolts, plates, hinges, handles, cracks, patches, tiles, pegs). A piece is a list of painted parts in
// its own frame: it stands on y 0, faces +z (a wall piece's back is on the wall at z 0), and its first colour is the one a plan may change (`c`).
// draw.js places them and merges a whole world's into one mesh. No clock, no random number: the same piece every walk.
import * as THREE from 'three';
import { place } from '../hollowkit.js';
import { NATURAL_PIECES, NATURAL_BASE, NATURAL_TOP, NATURAL_SOLID_R } from './naturalpieces.js';

/** @typedef {[THREE.BufferGeometry, number]} Part */
/** @typedef {(c: number) => Part[]} PieceFn */
/** @typedef {{ sx?: number, sy?: number, sz?: number, yaw?: number, pitch?: number, roll?: number }} Turn */

export const HUE = Object.freeze({ wood: 0x8a5a32, dark: 0x5e3b20, iron: 0x4d5055, rope: 0xc9a66b, clay: 0xb8643a, cloth: 0xd9c7a0, brass: 0xc9a23a, straw: 0xd8b85a, tin: 0x7f8c96, glow: 0xf6d27a, plaster: 0xd9b48a, crack: 0x4a3426, tile: 0xb9542e, card: 0xc49a62, hay: 0xd9be6a, stone: 0x8d8a82, net: 0x4f6a5a });

const PI = Math.PI;
const box = (/** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ d, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {Turn} */ o = {}) => place(new THREE.BoxGeometry(w, h, d), x, y, z, o);
const cyl = (/** @type {number} */ rt, /** @type {number} */ rb, /** @type {number} */ h, /** @type {number} */ seg, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {Turn} */ o = {}) => place(new THREE.CylinderGeometry(rt, rb, h, seg), x, y, z, o);
const ball = (/** @type {number} */ r, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {Turn} */ o = {}) => place(new THREE.IcosahedronGeometry(r, r < 0.12 ? 0 : 1), x, y, z, o);
const ring = (/** @type {number} */ R, /** @type {number} */ t, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {Turn} */ o = {}) => place(new THREE.TorusGeometry(R, t, 3, R < 0.12 ? 6 : 10), x, y, z, o);
const cone = (/** @type {number} */ r, /** @type {number} */ h, /** @type {number} */ seg, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {Turn} */ o = {}) => place(new THREE.ConeGeometry(r, h, seg), x, y, z, o);
/** Leans a part already in place back about its own foot (the piece's origin): a ladder, a spade or a broom against a wall at -z. */
const lean = (/** @type {THREE.BufferGeometry} */ g, /** @type {number} */ a) => g.rotateX(-a);
const FLAT = { pitch: PI / 2 };

/** @type {Record<string, PieceFn>} */
export const PIECES = {
  crate: (c) => [[box(0.72, 0.72, 0.72, 0, 0.36, 0), c], [box(0.76, 0.08, 0.76, 0, 0.1, 0), HUE.dark], [box(0.76, 0.08, 0.76, 0, 0.62, 0), HUE.dark], [box(0.08, 0.72, 0.76, 0, 0.36, 0), HUE.dark]],
  barrel: (c) => [[cyl(0.29, 0.26, 0.8, 10, 0, 0.4, 0), c], [cyl(0.3, 0.3, 0.05, 10, 0, 0.16, 0), HUE.iron], [cyl(0.3, 0.3, 0.05, 10, 0, 0.64, 0), HUE.iron], [cyl(0.25, 0.25, 0.02, 10, 0, 0.8, 0), HUE.dark]],
  sack: (c) => [[ball(0.28, 0, 0.24, 0, { sy: 0.85, sz: 0.8 }), c], [ball(0.1, 0, 0.5, 0), c], [ring(0.06, 0.02, 0, 0.44, 0, FLAT), HUE.rope]],
  basket: (c) => [[cyl(0.28, 0.22, 0.26, 10, 0, 0.13, 0), c], [ring(0.27, 0.03, 0, 0.26, 0, FLAT), HUE.dark], [ball(0.21, 0, 0.22, 0, { sy: 0.45 }), 0xe8a13c]],
  rope: (c) => [[ring(0.2, 0.05, 0, 0.05, 0, FLAT), c], [ring(0.13, 0.05, 0, 0.13, 0, FLAT), c], [ring(0.07, 0.04, 0, 0.2, 0, FLAT), c]],
  bucket: (c) => [[cyl(0.17, 0.13, 0.3, 10, 0, 0.15, 0), c], [ring(0.16, 0.012, 0, 0.3, 0), HUE.iron], [cyl(0.15, 0.15, 0.02, 10, 0, 0.27, 0), 0x4f7f96]],
  ladder: (c) => {
    /** @type {Part[]} */
    const out = [[lean(box(0.05, 2.4, 0.05, -0.22, 1.2, 0), 0.28), c], [lean(box(0.05, 2.4, 0.05, 0.22, 1.2, 0), 0.28), c]];
    for (let y = 0.3; y < 2.3; y += 0.38) out.push([lean(box(0.46, 0.04, 0.04, 0, y, 0), 0.28), c]);
    return out;
  },
  plank: (c) => [[box(1.4, 0.05, 0.22, 0, 0.025, 0), c], [box(0.04, 0.051, 0.22, -0.3, 0.026, 0), HUE.dark]],
  pot: (c) => [[ball(0.24, 0, 0.22, 0, { sy: 0.9 }), c], [cyl(0.11, 0.14, 0.14, 8, 0, 0.44, 0), c], [ring(0.11, 0.025, 0, 0.51, 0, FLAT), HUE.dark]],
  jar: (c) => [[cyl(0.14, 0.18, 0.5, 8, 0, 0.25, 0), c], [cyl(0.1, 0.12, 0.1, 8, 0, 0.55, 0), c], [ring(0.1, 0.02, 0, 0.6, 0, FLAT), HUE.dark]],
  lantern: (c) => [[cyl(0.1, 0.1, 0.03, 6, 0, 0.015, 0), c], [cyl(0.08, 0.08, 0.2, 6, 0, 0.13, 0), HUE.glow], [cone(0.13, 0.1, 6, 0, 0.28, 0), c], [ring(0.04, 0.01, 0, 0.36, 0), c]],
  tool: (c) => [[lean(cyl(0.02, 0.02, 1.0, 5, 0, 0.62, 0), 0.22), c], [lean(box(0.18, 0.24, 0.02, 0, 0.12, 0), 0.22), HUE.iron]],
  broom: (c) => [[lean(cyl(0.02, 0.02, 1.1, 5, 0, 0.7, 0), 0.22), c], [lean(cone(0.13, 0.32, 6, 0, 0.16, 0), 0.22), HUE.straw]],
  line: (c) => [[box(0.06, 1.7, 0.06, -1, 0.85, 0), HUE.wood], [box(0.06, 1.7, 0.06, 1, 0.85, 0), HUE.wood], [box(2, 0.012, 0.012, 0, 1.62, 0), HUE.rope], [box(0.36, 0.46, 0.02, -0.5, 1.38, 0), c], [box(0.3, 0.38, 0.02, 0.05, 1.42, 0), 0xe8c14a], [box(0.34, 0.5, 0.02, 0.55, 1.36, 0), 0x4a6a9c]],
  sign: (c) => [[box(0.07, 1.2, 0.07, 0, 0.6, 0), HUE.wood], [box(0.52, 0.38, 0.04, 0, 1.12, 0.06), c], [ball(0.07, 0, 1.08, 0.09, { sz: 0.3 }), HUE.dark], [ball(0.035, -0.07, 1.18, 0.09, { sz: 0.3 }), HUE.dark], [ball(0.035, 0, 1.2, 0.09, { sz: 0.3 }), HUE.dark], [ball(0.035, 0.07, 1.18, 0.09, { sz: 0.3 }), HUE.dark]],
  wheel: (c) => {
    /** @type {Part[]} */
    const out = [[ring(0.4, 0.045, 0, 0.42, 0), c], [cyl(0.07, 0.07, 0.12, 8, 0, 0.42, 0, FLAT), HUE.dark]];
    for (let k = 0; k < 4; k++) out.push([box(0.03, 0.78, 0.03, 0, 0.42, 0, { roll: (k * PI) / 4 }), c]);
    return out;
  },
  stool: (c) => {
    /** @type {Part[]} */
    const out = [[cyl(0.2, 0.2, 0.05, 10, 0, 0.45, 0), c]];
    for (let k = 0; k < 3; k++) { const a = (k * 2 * PI) / 3; out.push([cyl(0.025, 0.03, 0.44, 5, Math.cos(a) * 0.13, 0.22, Math.sin(a) * 0.13), HUE.dark]); }
    return out;
  },
  box: (c) => [[box(0.56, 0.02, 0.5, 0, 0.01, 0), c], [box(0.56, 0.26, 0.02, 0, 0.13, -0.24), c], [box(0.56, 0.26, 0.02, 0, 0.13, 0.24), c], [box(0.02, 0.26, 0.5, -0.27, 0.13, 0), c], [box(0.02, 0.26, 0.5, 0.27, 0.13, 0), c], [box(0.56, 0.02, 0.2, 0, 0.23, -0.33, { pitch: -0.4 }), HUE.card], [box(0.56, 0.02, 0.2, 0, 0.23, 0.33, { pitch: 0.4 }), HUE.card]], // open, and under 0.3 m: she climbs in (no collider, like the cardboard box)
  bale: (c) => [[box(1.0, 0.6, 0.62, 0, 0.3, 0), c], [box(1.02, 0.03, 0.64, 0, 0.18, 0), HUE.rope], [box(1.02, 0.03, 0.64, 0, 0.44, 0), HUE.rope]],
  logs: (c) => {
    /** @type {Part[]} */
    const out = [];
    for (const [x, y] of [[-0.24, 0.13], [0, 0.13], [0.24, 0.13], [-0.12, 0.35], [0.12, 0.35], [0, 0.56]]) out.push([cyl(0.12, 0.12, 0.9, 6, x, y, 0, FLAT), c], [cyl(0.1, 0.1, 0.92, 6, x, y, 0, FLAT), 0xd9b07a]);
    return out;
  },
  float: (c) => [[ball(0.16, 0, 0.16, 0), c], [ring(0.16, 0.02, 0, 0.16, 0, FLAT), 0xf0ece0]],
  net: (c) => [[box(1.1, 0.06, 0.8, 0, 0.03, 0, { roll: 0.05 }), c], [ball(0.09, -0.4, 0.08, 0.3), 0xd9452c], [ball(0.09, 0.42, 0.08, -0.28), 0xd9452c]],
  // the wall's and the roof's things: a back on the wall at z 0, out along +z
  hook: (c) => [[box(0.08, 0.08, 0.02, 0, 0, 0.01), c], [ring(0.05, 0.012, 0, -0.04, 0.06, { yaw: PI / 2 }), c]],
  bracket: (c) => [[box(0.04, 0.04, 0.38, 0, 0, 0.19), c], [box(0.04, 0.04, 0.44, 0, -0.15, 0.15, { pitch: -0.8 }), c], [box(0.12, 0.3, 0.02, 0, -0.12, 0.01), c]],
  pipe: (c) => [[cyl(0.05, 0.05, 2.4, 6, 0, 1.2, 0.08), c], [ring(0.06, 0.012, 0, 0.6, 0.08, FLAT), HUE.iron], [ring(0.06, 0.012, 0, 1.6, 0.08, FLAT), HUE.iron], [cyl(0.05, 0.06, 0.2, 6, 0, 0.12, 0.16, { pitch: 0.6 }), c]],
  vent: (c) => [[box(0.36, 0.24, 0.05, 0, 0, 0.025), c], [box(0.32, 0.025, 0.03, 0, -0.07, 0.06), HUE.dark], [box(0.32, 0.025, 0.03, 0, 0, 0.06), HUE.dark], [box(0.32, 0.025, 0.03, 0, 0.07, 0.06), HUE.dark]],
  gutter: (c) => [[cyl(0.07, 0.07, 2, 6, 0, 0, 0.1, { roll: PI / 2 }), c], [box(0.03, 0.12, 0.12, -0.6, 0.03, 0.05), HUE.iron], [box(0.03, 0.12, 0.12, 0.6, 0.03, 0.05), HUE.iron]],
  bolt: (c) => [[cyl(0.025, 0.025, 0.03, 6, 0, 0, 0.015, FLAT), c]],
  plate: (c) => [[box(0.3, 0.2, 0.015, 0, 0, 0.008), c], [box(0.035, 0.035, 0.02, -0.12, 0.07, 0.02), HUE.iron], [box(0.035, 0.035, 0.02, 0.12, 0.07, 0.02), HUE.iron], [box(0.035, 0.035, 0.02, -0.12, -0.07, 0.02), HUE.iron], [box(0.035, 0.035, 0.02, 0.12, -0.07, 0.02), HUE.iron]],
  hinge: (c) => [[box(0.2, 0.05, 0.02, 0.1, 0, 0.01), c], [cyl(0.025, 0.025, 0.07, 6, 0, 0, 0.02), c]],
  handle: (c) => [[ring(0.06, 0.012, 0, 0, 0.03, { sz: 0.5 }), c], [box(0.035, 0.035, 0.02, -0.06, 0, 0.01), HUE.iron], [box(0.035, 0.035, 0.02, 0.06, 0, 0.01), HUE.iron]],
  crack: (c) => [[box(0.02, 0.26, 0.008, 0, 0, 0.004, { roll: 0.4 }), c], [box(0.02, 0.2, 0.008, 0.07, -0.2, 0.004, { roll: -0.5 }), c], [box(0.015, 0.12, 0.008, -0.08, 0.14, 0.004, { roll: -0.9 }), c]],
  patch: (c) => [[box(0.52, 0.36, 0.012, 0, 0, 0.006), c]],
  tile: (c) => [[box(0.3, 0.03, 0.42, 0, 0, 0.2, { pitch: 0.12 }), c]],
  peg: (c) => [[cyl(0.02, 0.02, 0.14, 5, 0, 0, 0.07, FLAT), c], [box(0.22, 0.32, 0.015, 0, -0.17, 0.14), 0xc45a5a]],
  ...NATURAL_PIECES, // rock, pebbles, stump, tuft, flower, branch, shell, cactus, mound (naturalpieces.js)
};

/** The colour each piece has when a plan gives none. */
export const BASE = Object.freeze(/** @type {Record<string, number>} */ ({ crate: HUE.wood, barrel: HUE.wood, sack: HUE.cloth, basket: HUE.straw, rope: HUE.rope, bucket: HUE.tin, ladder: HUE.wood, plank: HUE.wood, pot: HUE.clay, jar: HUE.clay, lantern: HUE.brass, tool: HUE.wood, broom: HUE.wood, line: 0xc45a5a, sign: HUE.cloth, wheel: HUE.wood, stool: HUE.wood, box: HUE.card, bale: HUE.hay, logs: 0x7a5430, float: 0xd9452c, net: HUE.net, hook: HUE.iron, bracket: HUE.iron, pipe: HUE.tin, vent: HUE.iron, gutter: HUE.tin, bolt: HUE.iron, plate: HUE.iron, hinge: HUE.iron, handle: HUE.iron, crack: HUE.crack, patch: HUE.plaster, tile: HUE.tile, peg: HUE.wood, ...NATURAL_BASE }));

/** How tall each standing piece is at size 1 (a stack's top, a find's shelf); a wall piece is 0. */
export const TOP = Object.freeze(/** @type {Record<string, number>} */ ({ crate: 0.72, barrel: 0.8, sack: 0.55, basket: 0.3, rope: 0.22, bucket: 0.3, plank: 0.05, pot: 0.52, jar: 0.62, lantern: 0.37, stool: 0.48, box: 0.26, bale: 0.6, logs: 0.68, float: 0.32, net: 0.1, wheel: 0.84, ...NATURAL_TOP }));

/** The parts of one piece, sized, turned and set down at (x, y, z). */
export function pieceParts(/** @type {string} */ kind, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, { s = 1, yaw = 0, c = /** @type {number | undefined} */ (undefined) } = {}) {
  const fn = PIECES[kind];
  if (!fn) throw new Error(`lively: no piece called ${kind}`);
  return fn(c ?? BASE[kind]).map(([g, hex]) => /** @type {Part} */ ([place(g, x, y, z, { sx: s, sy: s, sz: s, yaw }), hex]));
}

/** The collider's radius of each piece that stands solid on the ground at size 1 (wider than 0.4 m and taller than 0.3 m): she walks round it, never into it. A box is open (she climbs in), a net lies flat, a wall piece hangs. */
export const SOLID_R = Object.freeze(/** @type {Record<string, number>} */ ({ crate: 0.45, barrel: 0.32, sack: 0.3, basket: 0.3, pot: 0.26, jar: 0.2, bale: 0.5, logs: 0.46, wheel: 0.3, stool: 0.22, ...NATURAL_SOLID_R }));
