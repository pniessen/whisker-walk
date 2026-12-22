// ANDEAN TERRACES (beauty pass: wild animals): THE ROUNDED SHAPES. Smooth-shaded ellipsoids and tapered limbs painted in vertex colours (the kit's `paint`), in metres at full size, facing +z, standing on y = 0.
// Used for the llama (replacing the first slice's boxes; same pivots, so terraceslife.js and the story scene are unchanged), the vizcacha (in its hole and sitting out on the wall feet), a sunning lizard and a pool frog.
// No canvas, no random number: every number is written here.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { paint, place } from './hollowkit.js';

/** @typedef {{ yaw?: number, pitch?: number, roll?: number, w?: number, h?: number }} EllOpts */
const _a = new THREE.Color(), _b = new THREE.Color();
const merge = (/** @type {THREE.BufferGeometry[]} */ parts) => { const g = mergeGeometries(parts) ?? new THREE.BufferGeometry(); for (const p of parts) p.dispose(); return g; };

/** A smooth ellipsoid with radii (rx, ry, rz) centred at (x, y, z); `w` by `h` segments (few: it is low-poly, its normals are smooth). */
export function ell(/** @type {number} */ rx, /** @type {number} */ ry, /** @type {number} */ rz, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ hex, { yaw = 0, pitch = 0, roll = 0, w = 6, h = 4 } = {}) {
  return paint(place(new THREE.SphereGeometry(1, w, h), x, y, z, { sx: rx, sy: ry, sz: rz, yaw, pitch, roll }), hex);
}
/** A tapered limb from (ax, ay, az) with radius `r0` to (bx, by, bz) with radius `r1` (open at both ends: the ends lie inside the body or under a hoof). */
export function limb(/** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number} */ r0, /** @type {number} */ r1, /** @type {number} */ hex, seg = 5, open = true) {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const g = new THREE.CylinderGeometry(r1, r0, d.length(), seg, 1, open);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  return paint(g, hex);
}
/** Repaints a geometry's vertices from where they are: `fn(x, y, z)` returns a hex (the belly pale, a blanket's edge yellow, a nose dark). Vertex colours blend across a face, so a change reads as soft fur. */
export function tint(/** @type {THREE.BufferGeometry} */ g, /** @type {(x: number, y: number, z: number) => number} */ fn) {
  const p = g.attributes.position, c = g.attributes.color;
  for (let i = 0; i < p.count; i++) { _a.setHex(fn(p.getX(i), p.getY(i), p.getZ(i))); c.setXYZ(i, _a.r, _a.g, _a.b); }
  return g;
}
/** A blend of two hexes, `t` 0..1 (clamped). */
export const mix = (/** @type {number} */ h0, /** @type {number} */ h1, /** @type {number} */ t) => _a.setHex(h0).lerp(_b.setHex(h1), Math.max(0, Math.min(1, t))).getHex();

// ---- the llama: the same four parts and pivots as the first slice (the torso at the origin, the neck and head from the shoulder, each diagonal pair of legs from the hip) -------------------------------------------
const WOOL = 0xffffff, SOCK = 0xe3d8c6, FACE = 0xf0e4d2, DARK = 0x3f3129;

/** The torso: a rounded body with a pale belly, a woven blanket draped over the back (red, with yellow edges) and a tuft of tail. */
export function llamaTorso() {
  const body = tint(ell(0.27, 0.29, 0.54, 0, 1.0, 0, WOOL, { w: 8, h: 5 }), (_x, y) => mix(SOCK, WOOL, (y - 0.78) / 0.22));
  const blanket = tint(ell(0.29, 0.21, 0.19, 0, 1.1, 0.04, 0xc8503f, { w: 8, h: 4 }), (_x, _y, z) => (Math.abs(z - 0.04) > 0.11 ? 0xf1c04a : 0xc8503f));
  return merge([body, blanket, ell(0.05, 0.12, 0.06, 0, 1.17, -0.58, WOOL, { pitch: 0.5, w: 5, h: 3 })]);
}
/** The neck and head with the shoulder at the origin (its pivot): a tapered woolly neck, a rounded head with a soft muzzle, dark eyes and nose, banana ears and a topknot. */
export function llamaHead() {
  const muzzle = tint(ell(0.07, 0.065, 0.09, 0, 0.66, 0.42, FACE, { pitch: 0.2, w: 5, h: 3 }), (_x, _y, z) => (z > 0.47 ? DARK : FACE));
  return merge([
    limb([0, -0.05, -0.02], [0, 0.6, 0.2], 0.15, 0.085, WOOL, 6),
    ell(0.095, 0.12, 0.15, 0, 0.72, 0.28, FACE, { pitch: 0.25, w: 6, h: 4 }),
    muzzle,
    ell(0.022, 0.025, 0.02, -0.088, 0.76, 0.34, DARK, { w: 4, h: 2 }), ell(0.022, 0.025, 0.02, 0.088, 0.76, 0.34, DARK, { w: 4, h: 2 }),
    ell(0.03, 0.12, 0.04, -0.065, 0.92, 0.2, FACE, { roll: 0.3, pitch: -0.1, w: 3, h: 2 }), ell(0.03, 0.12, 0.04, 0.065, 0.92, 0.2, FACE, { roll: -0.3, pitch: -0.1, w: 3, h: 2 }),
    ell(0.1, 0.07, 0.1, 0, 0.86, 0.25, WOOL, { w: 4, h: 2 }),
  ]);
}
/** One diagonal pair of legs, hips at the origin: `side` 1 is front-left with hind-right, -1 is front-right with hind-left. Woolly above, a pale sock, a dark hoof. */
export function llamaLegs(/** @type {1 | -1} */ side) {
  const leg = (/** @type {number} */ x, /** @type {number} */ z) => [limb([x, -0.02, z], [x, -0.62, z + 0.01], 0.085, 0.05, SOCK, 4), limb([x, -0.62, z + 0.01], [x, -0.78, z + 0.025], 0.052, 0.058, DARK, 4)];
  return merge([...leg(-0.16 * side, 0.36), ...leg(0.16 * side, -0.36)]);
}

// ---- the vizcacha: a rabbit-like Andean rodent that sits upright on rock, with a long soft curled tail ------------------------------------------------------------------------------------------------------------------------
const FUR = 0x8f8474, PALE = 0xddd5c4, BROWN = 0x6f6252;
/** Sitting up, about 0.5 m tall: a rounded body (pale belly), haunches, a round head with big dark eyes and long ears, small front paws, and (full) a long tail curling up behind. `full` false is the peeping one (head and chest only). */
export function vizcachaGeometry(full = false) {
  const body = tint(ell(0.15, 0.19, 0.17, 0, 0.2, -0.03, FUR, { pitch: -0.22, w: full ? 7 : 6, h: full ? 5 : 4 }), (_x, y, z) => mix(FUR, PALE, (0.18 - y) * 5 + (z - 0.05) * 5));
  const parts = [
    body,
    ell(0.085, 0.085, 0.1, 0, 0.41, 0.07, FUR, { w: full ? 6 : 5, h: full ? 4 : 3 }),
    ell(0.03, 0.025, 0.03, 0, 0.395, 0.165, 0x30282a, { w: 4, h: 2 }),
    ell(0.018, 0.022, 0.015, -0.055, 0.44, 0.13, 0x1c1618, { w: 4, h: 2 }), ell(0.018, 0.022, 0.015, 0.055, 0.44, 0.13, 0x1c1618, { w: 4, h: 2 }),
    ell(0.028, 0.1, 0.02, -0.055, 0.55, 0.03, BROWN, { roll: 0.22, w: full ? 4 : 3, h: full ? 3 : 2 }), ell(0.028, 0.1, 0.02, 0.055, 0.55, 0.03, BROWN, { roll: -0.22, w: full ? 4 : 3, h: full ? 3 : 2 }),
  ];
  if (full) {
    parts.push(ell(0.07, 0.08, 0.13, -0.12, 0.1, -0.06, FUR, { w: 5, h: 3 }), ell(0.07, 0.08, 0.13, 0.12, 0.1, -0.06, FUR, { w: 5, h: 3 }));
    parts.push(ell(0.03, 0.025, 0.05, -0.06, 0.03, 0.14, PALE, { w: 4, h: 2 }), ell(0.03, 0.025, 0.05, 0.06, 0.03, 0.14, PALE, { w: 4, h: 2 }));
    parts.push(ell(0.05, 0.04, 0.11, 0, 0.05, -0.27, FUR, { w: 5, h: 3 }), ell(0.05, 0.04, 0.1, 0, 0.1, -0.42, FUR, { pitch: 0.5, w: 5, h: 3 }), ell(0.055, 0.04, 0.09, 0, 0.22, -0.5, BROWN, { pitch: 1.0, w: 5, h: 3 }));
  }
  return merge(parts);
}

// ---- the lizard (a Liolaemus: a stout, olive-and-ochre lizard of the high stony ground) and the frog (a stocky Andean pool frog) ------------------------------------------------------------------------
const OLIVE = 0x7d7a4a, SAND = 0xb7a46a;
/** About 0.3 m long with its tail: a flat body striped olive and sand, a blunt head, four splayed legs and a tapering tail. */
export function lizardGeometry() {
  const body = tint(ell(0.045, 0.028, 0.11, 0, 0.03, 0, OLIVE, { w: 6, h: 3 }), (x, _y, z) => (Math.abs(x) < 0.012 && z > -0.08 ? SAND : OLIVE));
  const leg = (/** @type {number} */ x, /** @type {number} */ z) => ell(0.035, 0.012, 0.016, x, 0.014, z, OLIVE, { yaw: x > 0 ? 0.5 : -0.5, w: 4, h: 2 });
  return merge([
    body,
    ell(0.034, 0.024, 0.05, 0, 0.032, 0.125, SAND, { w: 5, h: 3 }),
    ell(0.008, 0.006, 0.006, -0.026, 0.045, 0.15, 0x1c1c18, { w: 4, h: 2 }), ell(0.008, 0.006, 0.006, 0.026, 0.045, 0.15, 0x1c1c18, { w: 4, h: 2 }),
    leg(-0.07, 0.07), leg(0.07, 0.07), leg(-0.07, -0.06), leg(0.07, -0.06),
    limb([0, 0.026, -0.09], [0, 0.012, -0.3], 0.03, 0.006, OLIVE, 5),
  ]);
}
/** About 0.22 m long: a plump green-brown body, a broad head with two raised eyes, folded hind legs, pale throat. */
export function frogGeometry() {
  const SKIN = 0x6f7d45, PALEG = 0xc9cfa0;
  const body = tint(ell(0.1, 0.075, 0.12, 0, 0.07, -0.02, SKIN, { w: 7, h: 4 }), (_x, y) => mix(PALEG, SKIN, (y - 0.03) * 14));
  const hind = (/** @type {number} */ s) => ell(0.04, 0.045, 0.1, 0.11 * s, 0.05, -0.07, SKIN, { yaw: -0.35 * s, w: 5, h: 3 });
  return merge([
    body,
    ell(0.075, 0.05, 0.07, 0, 0.1, 0.09, SKIN, { w: 6, h: 3 }),
    ell(0.026, 0.026, 0.026, -0.05, 0.16, 0.1, 0xd7c25a, { w: 4, h: 3 }), ell(0.026, 0.026, 0.026, 0.05, 0.16, 0.1, 0xd7c25a, { w: 4, h: 3 }),
    ell(0.01, 0.014, 0.01, -0.05, 0.17, 0.12, 0x151410, { w: 4, h: 2 }), ell(0.01, 0.014, 0.01, 0.05, 0.17, 0.12, 0x151410, { w: 4, h: 2 }),
    hind(-1), hind(1),
    ell(0.018, 0.02, 0.04, -0.07, 0.025, 0.1, SKIN, { w: 4, h: 2 }), ell(0.018, 0.02, 0.04, 0.07, 0.025, 0.1, SKIN, { w: 4, h: 2 }),
  ]);
}
