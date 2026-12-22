// =============================================================================
// TULIP POLDER, THE STORKS' SHAPE (birds and insects pass). The kit's birds wander on their own rounds, but the Polder's storks fly the story's one long loop (polderlifemove.js storkPose), so
// they stay two instanced pieces that the life moves: this is their DRAWING and nothing else. A white stork facing +z, feet at y 0: a plump white body with a black-tipped tail, a long neck that
// rises in an S and ends in a small head with a long red bill, long red legs with feet. And its wings as their own piece, hinged at the middle (the life scales them across x to flap, and to
// fold them on the back when it is perched): a broad wing with white coverts in front and black flight feathers behind, the black tip slotted into four fingers.
// Pure drawing (no clock, no random). About 140 triangles the body and 32 the wings.
// =============================================================================

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { paint, place } from './hollowkit.js';

const WHITE = 0xf6f3ec, SHADE = 0xe4e0d6, BLACK = 0x24211f, RED = 0xc8352a, BILL = 0xd2402f, EYE = 0x15110e;
const UP = new THREE.Vector3(0, 1, 0), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _q = new THREE.Quaternion();

const merged = (/** @type {THREE.BufferGeometry[]} */ parts) => { const g = mergeGeometries(parts) ?? new THREE.BufferGeometry(); for (const p of parts) p.dispose(); return g; };
const ball = (/** @type {number} */ r, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ hex, o = {}, w = 8, h = 6) => paint(place(new THREE.SphereGeometry(r, w, h), x, y, z, o), hex, 0);
/** A tapered rod from a to b (radius r0 at a, r1 at b). */
function rod(/** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number} */ r0, /** @type {number} */ r1, /** @type {number} */ hex, sides = 6) {
  _a.set(a[0], a[1], a[2]); _b.set(b[0], b[1], b[2]);
  const d = _b.clone().sub(_a), len = d.length();
  const g = new THREE.CylinderGeometry(r1, r0, len, sides, 1);
  g.applyQuaternion(_q.setFromUnitVectors(UP, d.normalize()));
  g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  return paint(g, hex, 0);
}

/** The stork's body, head, neck, bill, legs and tail (a lean 140 triangles: the polder's life has a tight triangle cap). */
export function storkBodyGeo() {
  /** @type {THREE.BufferGeometry[]} */
  const p = [
    ball(0.27, 0, 0.95, -0.04, WHITE, { sy: 0.62, sz: 1.75 }, 6, 4), // the plump body
    paint(place(new THREE.ConeGeometry(0.13, 0.46, 4), 0, 0.97, -0.7, { pitch: -Math.PI / 2 - 0.1, sx: 1.4 }), WHITE, 0), // the tail
    paint(place(new THREE.ConeGeometry(0.1, 0.16, 4), 0, 0.96, -0.92, { pitch: -Math.PI / 2 - 0.1, sx: 1.4 }), BLACK, 0), // its dark tip
    rod([0, 1.05, 0.34], [0, 1.34, 0.42], 0.105, 0.075, WHITE, 4), rod([0, 1.34, 0.42], [0, 1.58, 0.56], 0.075, 0.055, WHITE, 4), // the neck, an S
    ball(0.065, 0, 1.62, 0.6, WHITE, { sz: 1.25 }, 5, 3), // the head
    rod([0, 1.6, 0.64], [0, 1.54, 1.06], 0.04, 0.008, BILL, 3), // the long red bill
    rod([-0.09, 0.88, -0.02], [-0.1, 0.02, 0.04], 0.028, 0.016, RED, 3), rod([0.09, 0.88, -0.02], [0.1, 0.02, 0.04], 0.028, 0.016, RED, 3), // the long red legs
  ];
  return merged(p);
}

/** One wing's outline across x (0 at the body to 1.3 at the tip): rows of [x, front z, colour split z, back z, height]. */
const ROWS = [
  [0, 0.3, 0.1, -0.3, 0], [0.6, 0.29, 0.08, -0.33, -0.01], [1.05, 0.18, 0.0, -0.32, -0.04], [1.2, 0.04, -0.05, -0.45, -0.055], [1.3, -0.1, -0.12, -0.46, -0.06],
];
/** The wings: both, one thin sheet (drawn from both sides), wide across x (2.6 m), hinged at the middle at the height of the back. */
export function storkWingsGeo() {
  const pos = /** @type {number[]} */ ([]), col = /** @type {number[]} */ ([]), nor = /** @type {number[]} */ ([]), c = new THREE.Color();
  const Y = 1.07;
  /** @param {number[]} a @param {number[]} b @param {number[]} d @param {number} hex @param {number} face */
  const tri = (a, b, d, hex, face) => {
    const t = face > 0 ? [a, b, d] : [a, d, b];
    const n = _a.set(t[1][0] - t[0][0], t[1][1] - t[0][1], t[1][2] - t[0][2]).cross(_b.set(t[2][0] - t[0][0], t[2][1] - t[0][1], t[2][2] - t[0][2])).normalize();
    c.setHex(hex);
    for (const v of t) { pos.push(v[0], v[1], v[2]); col.push(c.r, c.g, c.b); nor.push(n.x, n.y, n.z); }
  };
  for (const s of [-1, 1]) {
    for (let i = 0; i + 1 < ROWS.length; i++) {
      const [x0, f0, m0, b0, y0] = ROWS[i], [x1, f1, m1, b1, y1] = ROWS[i + 1];
      const P = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ y) => [s * x, Y + y, z];
      const white = i < 1 ? WHITE : SHADE;
      for (const face of [1]) { // the coverts (front), then the flight feathers (back): one sheet (the life draws it from both sides)
        tri(P(x0, f0, y0), P(x1, f1, y1), P(x1, m1, y1), white, face * s); tri(P(x0, f0, y0), P(x1, m1, y1), P(x0, m0, y0), white, face * s);
        tri(P(x0, m0, y0), P(x1, m1, y1), P(x1, b1, y1), BLACK, face * s); tri(P(x0, m0, y0), P(x1, b1, y1), P(x0, b0, y0), BLACK, face * s);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  return g;
}
