// Scent Meadow: the great oak's wood (the plain-geometry part; its leaves are the nature kit's, scentmeadowplants.js). A broad old trunk on a flared foot, a few roots running into the grass
// (never toward the picnic rug, which lies on its south side), and five heavy limbs that leave the trunk low and reach out sideways, each ending under one of the crown's leaf masses, so the crown is wide and
// low (an old field oak), not a ball on a pole. Every number comes from the plan's OAK; nothing random. Lazy: stage b only (scentmeadowprops.js merges these into its lit paint).
import * as THREE from 'three';
import { hash01 } from './hashmath.js';
import * as P from './scentmeadowplan.js';

/** The limbs: out-angle (radians, 0 = east, the rug is at +z), the height they leave the trunk, how far out they reach and how high their tip is. */
export const OAK_LIMBS = Object.freeze([
  { a: -0.35, from: 3.3, out: 4.6, up: 6.1 }, { a: -1.55, from: 3.9, out: 4.2, up: 6.9 }, { a: -2.7, from: 3.5, out: 4.8, up: 6.0 },
  { a: 2.35, from: 4.2, out: 4.1, up: 6.6 }, { a: 0.9, from: 4.4, out: 3.9, up: 6.8 },
]);
const ROOTS = Object.freeze([-0.2, -1.1, -2.0, -2.9, 2.75]); // root angles: none between 0.4 and 2.4 (the rug's side)
const BARK = 0x5a4632, BARK_DARK = 0x4a3a2a;

/** Where a limb ends (world x, y, z): the kit's leaf masses sit here. @param {typeof OAK_LIMBS[number]} l */
export const limbTip = (l) => ({ x: P.OAK.x + Math.cos(l.a) * l.out, y: l.up, z: P.OAK.z + Math.sin(l.a) * l.out });

/** A tapering tube between two points (a CylinderGeometry turned onto the line). @param {THREE.Vector3} a @param {THREE.Vector3} b @param {number} r0 @param {number} r1 */
function limb(a, b, r0, r1, sides = 7) {
  const d = new THREE.Vector3().subVectors(b, a), len = d.length(), g = new THREE.CylinderGeometry(r1, r0, len, sides, 1);
  g.translate(0, len / 2, 0);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  g.translate(a.x, a.y, a.z);
  return g;
}

/** The oak's wood as painted geometry, handed to the caller's `paint` (scentmeadowprops.js). @param {(g: THREE.BufferGeometry, hex: number, jitter?: number) => THREE.BufferGeometry} paint */
export function oakWood(paint) {
  const O = P.OAK, out = /** @type {THREE.BufferGeometry[]} */ ([]);
  // the trunk: wide at the foot, fluted a little, 5 m up to where the crown takes over (the collider is r 1)
  const prof = [[1.02, -0.1], [0.98, 0.15], [0.82, 0.5], [0.72, 1.2], [0.66, 2.4], [0.62, 3.6], [0.5, 5.2], [0.3, 7]].map(([r, y]) => new THREE.Vector2(r, y));
  const trunk = new THREE.LatheGeometry(prof, 12), pos = trunk.attributes.position;
  for (let i = 0; i < pos.count; i++) { // a few shallow flutes and bumps, so it reads as old bark and not a turned post
    const x = pos.getX(i), z = pos.getZ(i), y = pos.getY(i), a = Math.atan2(z, x), k = 1 + 0.07 * Math.sin(a * 5 + y * 0.4) + 0.04 * (hash01(Math.round(a * 4), Math.round(y * 2), 7) - 0.5);
    pos.setXYZ(i, x * k + O.x, y, z * k + O.z);
  }
  trunk.computeVertexNormals();
  out.push(paint(trunk, BARK));
  // the roots: low tapering humps running out into the grass, half sunk (under 0.3 m high: a cat steps over them)
  ROOTS.forEach((a, i) => {
    const len = 1.5 + hash01(i, 2, 9) * 0.6, base = new THREE.Vector3(O.x + Math.cos(a) * 0.6, 0.02, O.z + Math.sin(a) * 0.6), tip = new THREE.Vector3(O.x + Math.cos(a) * (0.6 + len), -0.06, O.z + Math.sin(a) * (0.6 + len));
    out.push(paint(limb(base, tip, 0.25, 0.05, 6), BARK_DARK, i % 2));
  });
  // the limbs: each leaves the trunk, bends a little upward halfway and ends under a leaf mass
  OAK_LIMBS.forEach((l, i) => {
    const t = limbTip(l), a = new THREE.Vector3(O.x + Math.cos(l.a) * 0.35, l.from, O.z + Math.sin(l.a) * 0.35);
    const mid = new THREE.Vector3(O.x + Math.cos(l.a) * l.out * 0.5, l.from + (l.up - l.from) * 0.38, O.z + Math.sin(l.a) * l.out * 0.5), end = new THREE.Vector3(t.x, t.y - 0.6, t.z);
    out.push(paint(limb(a, mid, 0.36, 0.24), BARK, i % 3 - 1));
    out.push(paint(limb(mid, end, 0.24, 0.11), BARK, i % 3 - 1));
  });
  return out;
}
