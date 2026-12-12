// What a person holds in the right hand, and a face-paint mark (a look's `carry` and `facePaint`: only
// dressed by hand, as the Fairground's visitors are, src/fairdress.js; never from the spot's hash, so
// the town's people are as before). Shapes only, in the figure's rest frame, for parts.js to bind to
// the right hand (and the head). Each thing is a few small solids: the far build keeps the fewest.
import * as THREE from 'three';
import { ellipsoid, jawTaper, onFace } from './shapes.js';

/** What a hand can hold, by kind. */
export const CARRY_KINDS = Object.freeze(['balloon', 'floss', 'popcorn', 'plush']);
const STICK = 0xe8d8b8;
const POP = 0xfbf0c8;
const BAG = 0xd8503a;
const WHITE = 0xf4f0e8;
// A balloon's string leans out this far (rad), so it floats clear of the head
const LEAN = 0.3;

const tube = (/** @type {number} */ r0, /** @type {number} */ r1, /** @type {number} */ h, /** @type {number} */ n) => new THREE.CylinderGeometry(r0, r1, h, n, 1, false);
// A thin string or stick: no end caps (its ends are in the hand and in what it holds)
const rod = (/** @type {number} */ r, /** @type {number} */ h) => new THREE.CylinderGeometry(r, r, h, 3, 1, true);

// A balloon's string (m): longer on a taller body, and short on a child, so the balloon's top stays
// under the straight arm held up (what a child could still hold).
export function balloonString(/** @type {import('../types/people.js').PersonLook} */ look) {
  return (look.kind === 'child' ? 0.52 : 0.72) * look.dims.s;
}

// carryShapes(look, near) → [{ geo, color }]: `look.carry` ({ kind, color }) held in the right hand, in the figure's
// rest frame (the hand hangs at its side). Sizes follow the body's own scale, so a child's is a child's size.
export function carryShapes(/** @type {import('../types/people.js').PersonLook} */ look, /** @type {boolean} */ near) {
  const c = look.carry;
  const out = /** @type {{ geo: THREE.BufferGeometry, color: number }[]} */ ([]);
  if (!c) return out;
  const d = look.dims;
  const s = d.s;
  const gx = d.shoulderX; // the right hand's x
  const gy = d.shoulderY - d.upperArm - d.forearm - d.hand * 0.45; // the fist's middle
  const w = near ? 6 : 4;
  const h = near ? 4 : 3;
  if (c.kind === 'balloon') {
    const len = balloonString(look);
    const ry = 0.16 * s;
    const lean = (/** @type {THREE.BufferGeometry} */ g) => g.rotateZ(-LEAN).translate(gx, gy, 0);
    out.push({ geo: lean(rod(0.004, len).translate(0, len / 2, 0)), color: WHITE });
    out.push({ geo: lean(ellipsoid(0.125 * s, ry, 0.125 * s, near ? 8 : 6, h).translate(0, len + ry * 0.92, 0)), color: c.color });
  } else if (c.kind === 'floss') {
    // a stick held up, and a cloud of floss on it
    out.push({ geo: rod(0.006 * s, 0.3 * s).translate(gx, gy + 0.12 * s, 0), color: STICK });
    out.push({ geo: ellipsoid(0.09 * s, 0.1 * s, 0.09 * s, w, h).translate(gx, gy + 0.3 * s, 0), color: c.color });
    if (near) out.push({ geo: ellipsoid(0.06 * s, 0.05 * s, 0.06 * s, 5, 3).translate(gx, gy + 0.39 * s, 0), color: WHITE });
  } else if (c.kind === 'popcorn') {
    // a paper bag, wide at the top, with the corn heaped over it
    out.push({ geo: tube(0.075 * s, 0.05 * s, 0.17 * s, near ? 6 : 4).translate(gx, gy + 0.07 * s, 0), color: BAG });
    out.push({ geo: ellipsoid(0.07 * s, 0.05 * s, 0.07 * s, w, h).translate(gx, gy + 0.17 * s, 0), color: POP });
  } else if (c.kind === 'plush') {
    // a small bear held up by the hand: a body, a head, two ears
    out.push({ geo: ellipsoid(0.07 * s, 0.09 * s, 0.065 * s, w, h).translate(gx, gy + 0.1 * s, 0), color: c.color });
    out.push({ geo: ellipsoid(0.06 * s, 0.055 * s, 0.055 * s, w, h).translate(gx, gy + 0.23 * s, 0), color: c.color });
    if (near) for (const sd of [-1, 1]) out.push({ geo: ellipsoid(0.02 * s, 0.02 * s, 0.015 * s, 4, 3).translate(gx + sd * 0.045 * s, gy + 0.275 * s, 0), color: c.color });
  }
  return out;
}

// The highest point of what is held (m, from the ground), the hand at its side; -Infinity when nothing is held.
export function carryTop(/** @type {import('../types/people.js').PersonLook} */ look) {
  let top = -Infinity;
  for (const p of carryShapes(look, true)) {
    p.geo.computeBoundingBox();
    top = Math.max(top, /** @type {THREE.Box3} */ (p.geo.boundingBox).max.y);
    p.geo.dispose();
  }
  return top;
}

// The highest a person can hold something: the straight arm up (m, from the ground).
export function reachTop(/** @type {import('../types/people.js').PersonLook} */ look) {
  const d = look.dims;
  return d.shoulderY + d.upperArm + d.forearm + d.hand;
}

// facePaintShape(d, color) → a small round mark on the right cheek (head-centre frame, as the cheeks are).
export function facePaintShape(/** @type {import('../types/people.js').BodyDims} */ d, /** @type {number} */ color) {
  const cx = d.headXr * 0.5;
  const cy = -d.headYr * 0.22;
  const r = d.headXr * 0.13;
  const thin = r * 0.2;
  const cz = onFace(d, cx, cy, -thin * 0.4);
  const jt = jawTaper(cy, d.headYr);
  const n = new THREE.Vector3(cx / (d.headXr * jt.x) ** 2, cy / d.headYr ** 2, cz / (d.headZr * jt.z) ** 2).normalize();
  const geo = ellipsoid(r, r, thin, 6, 3).rotateX(Math.asin(n.y)).rotateY(Math.atan2(-n.x, -n.z)).translate(cx, cy, cz);
  const nn = geo.getAttribute('normal');
  for (let i = 0; i < nn.count; i++) nn.setXYZ(i, n.x, n.y, n.z);
  return { geo, color };
}
