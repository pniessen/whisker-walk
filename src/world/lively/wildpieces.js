// LIVELY WORLDS: THE FAMILY PIECES. The small things a world that is not a market dresses itself with (docs/lively.md): the wild wood's boulders,
// mossy stones, stumps, snags, mushrooms, ferns, branches and cones; the water's reeds, driftwood and pebbles; the farm's pumpkins, milk cans, apple
// crates and nest boxes; the grove's bamboo poles; the desert's agave and cactus; the harbour's bollards; the snow's capped rocks; and the parcels
// (a taped card box, only where parcels make sense), the hollow log and the soft contact shadow under every piece. Same frame as pieces.js: a piece
// stands on y 0, faces +z, leans toward -z, and its first colour is the one a plan may change. Low in triangles on purpose (about 90 a piece).
import * as THREE from 'three';
import { place, blob } from '../hollowkit.js';

/** @typedef {import('./pieces.js').Part} Part */
/** @typedef {import('./pieces.js').PieceFn} PieceFn */
/** @typedef {import('./pieces.js').Turn} Turn */

const PI = Math.PI;
const box = (/** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ d, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {Turn} */ o = {}) => place(new THREE.BoxGeometry(w, h, d), x, y, z, o);
const cyl = (/** @type {number} */ rt, /** @type {number} */ rb, /** @type {number} */ h, /** @type {number} */ seg, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {Turn} */ o = {}) => place(new THREE.CylinderGeometry(rt, rb, h, seg, 1, true), x, y, z, o);
const shut = (/** @type {number} */ rt, /** @type {number} */ rb, /** @type {number} */ h, /** @type {number} */ seg, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {Turn} */ o = {}) => place(new THREE.CylinderGeometry(rt, rb, h, seg), x, y, z, o);
const cone = (/** @type {number} */ r, /** @type {number} */ h, /** @type {number} */ seg, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {Turn} */ o = {}) => place(new THREE.ConeGeometry(r, h, seg, 1, true), x, y, z, o);
const lump = (/** @type {number} */ r, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ salt, /** @type {number} */ squash, /** @type {Turn} */ o = {}) => place(blob(0, 0, 0, r, salt, { detail: 0, squash }), x, y, z, o);
const FLAT = { pitch: PI / 2 };
const SIDE = { roll: PI / 2 };

export const WILD_HUE = Object.freeze({ rock: 0x8a8578, moss: 0x5f7a3a, bark: 0x6b4a2e, cut: 0xc9a070, cap: 0xb5532e, stem: 0xe8dcc0, fern: 0x4f7a34, reed: 0x8c9a4a, seed: 0x6a4a2a, drift: 0xb8b0a0, pebble: 0x9a958a, pumpkin: 0xd9782a, tin: 0xb8c0c4, apple: 0xc0392b, crate: 0x9a6a3a, pole: 0xa8a860, tie: 0x7a6a40, agave: 0x6f8f6a, cactus: 0x5d8a4a, iron: 0x3e4246, snow: 0xf2f4f6, card: 0xc49a62, tape: 0xd9c08a, label: 0xf0ead8, wear: 0x8a6a40, straw: 0xd8b85a, inner: 0x3a2818, shade: 0x3c4a2a });

/** @type {Record<string, PieceFn>} */
export const WILD_PIECES = {
  // the wild wood
  boulder: (c) => [[lump(0.5, 0, 0.3, 0, 7, 0.72), c], [lump(0.28, 0.42, 0.14, 0.18, 9, 0.7), c], [lump(0.22, 0.1, 0.58, -0.05, 4, 0.5, { sx: 1.3 }), WILD_HUE.moss]],
  mossrock: (c) => [[lump(0.32, 0, 0.2, 0, 5, 0.75), c], [lump(0.24, 0.02, 0.36, -0.03, 6, 0.45, { sx: 1.15, sz: 1.1 }), WILD_HUE.moss]],
  stone: (c) => [[lump(0.16, 0, 0.08, 0, 3, 0.6), c], [lump(0.1, 0.2, 0.05, 0.1, 8, 0.55), c]],
  stump: (c) => [[cyl(0.26, 0.32, 0.45, 8, 0, 0.225, 0), c], [shut(0.25, 0.25, 0.02, 8, 0, 0.455, 0), WILD_HUE.cut], [box(0.1, 0.1, 0.34, 0.24, 0.05, 0.12, { yaw: 0.9, pitch: 0.4 }), c], [box(0.1, 0.1, 0.3, -0.2, 0.05, -0.2, { yaw: -2.2, pitch: 0.4 }), c]],
  snag: (c) => [[cyl(0.2, 0.28, 0.7, 7, 0, 0.35, 0), c], [cone(0.2, 0.22, 7, 0, 0.81, 0, { roll: 0.25 }), c], [shut(0.03, 0.05, 0.5, 4, 0.22, 0.6, 0, { roll: -1.0 }), c], [box(0.16, 0.2, 0.02, 0, 0.3, 0.27), WILD_HUE.moss]],
  mushrooms: (c) => {
    /** @type {Part[]} */
    const out = [];
    for (const [x, z, s] of [[0, 0, 1], [0.12, 0.08, 0.7], [-0.09, 0.1, 0.55]]) out.push([cyl(0.018 * s, 0.024 * s, 0.12 * s, 4, x, 0.06 * s, z), WILD_HUE.stem], [shut(0.01, 0.07 * s, 0.05 * s, 6, x, 0.13 * s, z), c]);
    return out;
  },
  fern: (c) => {
    /** @type {Part[]} */
    const out = [];
    for (let k = 0; k < 5; k++) out.push([place(new THREE.BoxGeometry(0.1, 0.48, 0.01).translate(0, 0.24, 0).rotateX(0.7 + 0.12 * (k % 2)), 0, 0, 0, { yaw: (k * 2 * PI) / 5 + 0.3 }), c]);
    return out;
  },
  branch: (c) => [[shut(0.04, 0.055, 1.1, 5, 0, 0.05, 0, SIDE), c], [shut(0.02, 0.03, 0.4, 4, 0.2, 0.05, 0.14, { roll: PI / 2, yaw: -0.7 }), c]],
  stick: (c) => [[shut(0.03, 0.045, 1.1, 5, 0, 0.53, 0, { pitch: -0.32 }), c], [shut(0.015, 0.02, 0.3, 4, 0.06, 0.75, -0.2, { roll: -0.8 }), c]],
  cones: (c) => [[shut(0.05, 0.02, 0.13, 6, 0, 0.05, 0, SIDE), c], [shut(0.05, 0.02, 0.13, 6, 0.14, 0.05, 0.09, { roll: PI / 2, yaw: 1.2 }), c], [shut(0.04, 0.02, 0.11, 6, -0.1, 0.04, 0.12, { roll: PI / 2, yaw: -0.6 }), c]],
  // the wet edge
  reeds: (c) => {
    /** @type {Part[]} */
    const out = [];
    for (let k = 0; k < 6; k++) { const a = k * 2.4, r = 0.05 + 0.03 * (k % 3), h = 0.55 + 0.08 * (k % 4); out.push([box(0.025, h, 0.012, Math.cos(a) * r, h / 2, Math.sin(a) * r, { roll: 0.12 * Math.cos(a), pitch: 0.12 * Math.sin(a) }), c]); }
    out.push([shut(0.025, 0.025, 0.12, 5, 0.02, 0.7, 0.02), WILD_HUE.seed], [shut(0.022, 0.022, 0.1, 5, -0.06, 0.64, 0.04), WILD_HUE.seed]);
    return out;
  },
  driftwood: (c) => [[shut(0.05, 0.075, 1.2, 6, 0, 0.065, 0, SIDE), c], [shut(0.025, 0.04, 0.4, 4, 0.36, 0.06, 0.12, { roll: PI / 2, yaw: -0.6 }), c]],
  pebbles: (c) => [[lump(0.09, 0, 0.04, 0, 2, 0.5), c], [lump(0.07, 0.13, 0.03, 0.06, 5, 0.5), c], [lump(0.06, -0.1, 0.03, 0.1, 7, 0.5), WILD_HUE.rock], [lump(0.05, 0.05, 0.025, -0.12, 9, 0.5), c]],
  // the farm
  pumpkin: (c) => [[place(new THREE.SphereGeometry(0.26, 8, 5), 0, 0.18, 0, { sy: 0.7 }), c], [shut(0.025, 0.035, 0.1, 4, 0, 0.39, 0, { roll: 0.3 }), WILD_HUE.bark]],
  milkcan: (c) => [[shut(0.18, 0.18, 0.45, 7, 0, 0.225, 0), c], [cyl(0.18, 0.09, 0.12, 7, 0, 0.51, 0), c], [shut(0.09, 0.09, 0.1, 7, 0, 0.62, 0), c], [shut(0.1, 0.1, 0.03, 7, 0, 0.685, 0), WILD_HUE.iron]],
  applecrate: (c) => [[box(0.7, 0.08, 0.5, 0, 0.04, 0), c], [box(0.7, 0.12, 0.04, 0, 0.18, 0.23), c], [box(0.7, 0.12, 0.04, 0, 0.42, 0.23), c], [box(0.7, 0.12, 0.04, 0, 0.18, -0.23), c], [box(0.7, 0.12, 0.04, 0, 0.42, -0.23), c], [box(0.04, 0.56, 0.5, -0.33, 0.28, 0), WILD_HUE.wear], [box(0.04, 0.56, 0.5, 0.33, 0.28, 0), WILD_HUE.wear], [box(0.62, 0.1, 0.42, 0, 0.5, 0), WILD_HUE.apple]],
  nestbox: (c) => [[box(0.56, 0.03, 0.46, 0, 0.015, 0), c], [box(0.56, 0.2, 0.03, 0, 0.1, -0.22), c], [box(0.56, 0.12, 0.03, 0, 0.06, 0.22), c], [box(0.03, 0.2, 0.46, -0.27, 0.1, 0), c], [box(0.03, 0.2, 0.46, 0.27, 0.1, 0), c], [lump(0.22, 0, 0.06, 0, 4, 0.3, { sx: 1.1 }), WILD_HUE.straw]], // open, under 0.3 m: she climbs in
  // the grove
  poles: (c) => {
    /** @type {Part[]} */
    const out = [];
    for (const [x, y] of [[-0.3, 0.075], [0, 0.075], [0.3, 0.075], [-0.15, 0.215], [0.15, 0.215], [0, 0.355]]) out.push([shut(0.075, 0.075, 1.3, 6, x, y, 0, FLAT), c]);
    out.push([box(0.82, 0.05, 0.04, 0, 0.2, 0.42), WILD_HUE.tie], [box(0.82, 0.05, 0.04, 0, 0.2, -0.42), WILD_HUE.tie]);
    return out;
  },
  // the desert
  agave: (c) => {
    /** @type {Part[]} */
    const out = [];
    for (let k = 0; k < 6; k++) out.push([place(new THREE.ConeGeometry(0.06, 0.5, 4, 1).translate(0, 0.25, 0).rotateX(0.35 + 0.25 * (k % 2)), 0, 0, 0, { yaw: (k * 2 * PI) / 6 }), c]);
    return out;
  },
  cactus: (c) => [[shut(0.13, 0.15, 0.8, 7, 0, 0.4, 0), c], [shut(0.06, 0.07, 0.3, 5, 0.2, 0.42, 0, { roll: -0.3 }), c], [shut(0.05, 0.06, 0.28, 5, -0.17, 0.5, 0, { roll: 0.4 }), c]],
  // the harbour
  bollard: (c) => [[shut(0.16, 0.2, 0.5, 8, 0, 0.25, 0), c], [shut(0.22, 0.18, 0.1, 8, 0, 0.56, 0), c], [cyl(0.21, 0.21, 0.04, 8, 0, 0.12, 0), WILD_HUE.tape]],
  // the snow
  snowrock: (c) => [[lump(0.5, 0, 0.3, 0, 7, 0.72), c], [lump(0.4, 0.02, 0.52, 0, 3, 0.35, { sx: 1.1, sz: 1.05 }), WILD_HUE.snow]],
  // parcels: a taped card box (climbable, a stack's top), and an open one under 0.3 m she climbs into
  parcelc: (c) => [[box(0.9, 0.6, 0.62, 0, 0.3, 0), c], [box(0.92, 0.6, 0.1, 0, 0.3, 0), WILD_HUE.tape], [box(0.1, 0.62, 0.64, 0.18, 0.3, 0), WILD_HUE.tape], [box(0.26, 0.18, 0.01, -0.22, 0.36, 0.316), WILD_HUE.label], [box(0.91, 0.06, 0.63, 0, 0.03, 0), WILD_HUE.wear]],
  parcel: (c) => [[box(0.56, 0.02, 0.5, 0, 0.01, 0), c], [box(0.56, 0.26, 0.02, 0, 0.13, -0.24), c], [box(0.56, 0.26, 0.02, 0, 0.13, 0.24), c], [box(0.02, 0.26, 0.5, -0.27, 0.13, 0), c], [box(0.02, 0.26, 0.5, 0.27, 0.13, 0), c], [box(0.56, 0.02, 0.2, 0, 0.23, -0.33, { pitch: -0.4 }), c], [box(0.56, 0.02, 0.2, 0, 0.23, 0.33, { pitch: 0.4 }), c], [box(0.08, 0.262, 0.03, 0, 0.13, 0.25), WILD_HUE.tape], [box(0.18, 0.12, 0.01, -0.14, 0.13, 0.256), WILD_HUE.label], [box(0.03, 0.27, 0.03, 0.27, 0.13, 0.24), WILD_HUE.wear]],
  hollowlog: (c) => [[cyl(0.22, 0.24, 0.9, 8, 0, 0.05, 0, SIDE), c], [cyl(0.17, 0.17, 0.92, 8, 0, 0.05, 0, { roll: PI / 2, sx: -1 }), WILD_HUE.inner], [box(0.3, 0.02, 0.2, -0.1, 0.27, 0.04), WILD_HUE.moss]], // a lying log half sunk in the moss, under 0.3 m like the open parcel, that she climbs into (no collider)
  // the soft contact shadow: a flat disc, a little above the ground
  shade: (c) => [[place(new THREE.CircleGeometry(1, 8), 0, 0.014, 0, { pitch: -PI / 2 }), c]],
};

/** The colour each family piece has when a plan gives none. */
export const WILD_BASE = Object.freeze(/** @type {Record<string, number>} */ ({ boulder: WILD_HUE.rock, mossrock: WILD_HUE.rock, stone: WILD_HUE.rock, stump: WILD_HUE.bark, snag: 0x5a4632, mushrooms: WILD_HUE.cap, fern: WILD_HUE.fern, branch: WILD_HUE.bark, stick: WILD_HUE.bark, cones: 0x7a5530, reeds: WILD_HUE.reed, driftwood: WILD_HUE.drift, pebbles: WILD_HUE.pebble, pumpkin: WILD_HUE.pumpkin, milkcan: WILD_HUE.tin, applecrate: WILD_HUE.crate, nestbox: 0xa07a4a, poles: WILD_HUE.pole, agave: WILD_HUE.agave, cactus: WILD_HUE.cactus, bollard: WILD_HUE.iron, snowrock: WILD_HUE.rock, parcelc: WILD_HUE.card, parcel: WILD_HUE.card, hollowlog: WILD_HUE.bark, shade: WILD_HUE.shade }));

/** How tall each family piece is at size 1 (a stack's top). */
export const WILD_TOP = Object.freeze(/** @type {Record<string, number>} */ ({ boulder: 0.68, mossrock: 0.5, stone: 0.16, stump: 0.47, snag: 0.9, mushrooms: 0.16, fern: 0.42, branch: 0.1, cones: 0.1, reeds: 0.8, driftwood: 0.14, pebbles: 0.08, pumpkin: 0.4, milkcan: 0.7, applecrate: 0.6, nestbox: 0.2, poles: 0.43, agave: 0.45, cactus: 0.8, bollard: 0.62, snowrock: 0.78, parcelc: 0.6, parcel: 0.26, hollowlog: 0.28 }));

/** The collider's radius of each family piece that stands solid at size 1 (wider than 0.4 m and taller than 0.3 m). */
export const WILD_SOLID = Object.freeze(/** @type {Record<string, number>} */ ({ boulder: 0.48, mossrock: 0.3, stump: 0.3, snag: 0.3, pumpkin: 0.26, milkcan: 0.2, applecrate: 0.42, poles: 0.55, agave: 0.3, cactus: 0.2, bollard: 0.2, snowrock: 0.48, parcelc: 0.5 }));
