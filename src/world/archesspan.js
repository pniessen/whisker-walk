// ARCHES beauty pass: landmark and walls. The stone arches were smooth round tubes; a real sandstone span is a thick slab of beds: a squarish section, a heavy foot that grows out of the ground,
// a thinner crown, shelves that stand out and soft beds worn back along its length. This swaps the tube for that, piece for piece (a foot, the crown, a foot: the same cuts, the same colliders,
// never thicker than the tube it replaces). Static: no clock, no random number (hash01 of the arch's own place).
import * as THREE from 'three';
import { hash01 } from './hashmath.js';

const sm = (/** @type {number} */ t) => t * t * (3 - 2 * t);
const RADIAL = 8; // points round a section (a squarish ring)

/** Section point at angle `a`: a rounded square (exponent 4), unit size. */
function squarish(/** @type {number} */ a) {
  const c = Math.cos(a), s = Math.sin(a);
  return [Math.sign(c) * Math.abs(c) ** 0.5, Math.sign(s) * Math.abs(s) ** 0.5];
}

/** A sweep of squarish beds along a half-ellipse (span `span`, height `h`): the arch's pieces (foot, crown, foot) with both feet on the ground at (cx, cz), `tube` the old tube's radius (the most it may be), `depth` how thick it stands along z. */
export function sweepArch(/** @type {number} */ cx, /** @type {number} */ cz, /** @type {number} */ span, /** @type {number} */ h, /** @type {number} */ tube, { depth = 1.4, yaw = 0 } = {}) {
  const salt = Math.round(hash01(cx, cz, 61) * 1000);
  const len = Math.PI * Math.sqrt((span * span + 4 * h * h) / 8), B = Math.max(10, Math.round(len / 0.5)); // beds of 0.4 to 0.5 m along the arch
  const FS = [0, 0.12]; // rows in a bed: the hard ledge's edge, then the drop under it (the soft bed flares back out to the next ledge)
  /** @type {number[]} */ const ts = [];
  for (let bd = 0; bd < B; bd++) for (const f of FS) ts.push(((bd + f) / B) * Math.PI);
  ts.push(Math.PI);
  const N = ts.length - 1;
  const pts = ts.map((t, i) => new THREE.Vector3(Math.cos(t) * span / 2, Math.max(-0.2, Math.sin(t) * h - (i === 0 || i === N ? 0.2 : 0)), 0));
  const k = pts.findIndex((p) => p.y >= 0.55 + tube);
  let k2 = N; for (let i = N; i >= 0; i--) if (pts[i].y >= 0.55 + tube) { k2 = i; break; }
  const cuts = k > 0 && k < k2 && k < N / 2 ? [[0, k], [k, k2], [k2, N]] : [[0, N]];
  const ring = (/** @type {number} */ i) => { // the section at row i: [centre, normal, thickness a (in the plane), width b (along z)]
    const t = ts[i] / Math.PI, th = ts[i], p = pts[i];
    const tx = -Math.sin(th) * span / 2, ty = Math.cos(th) * h, tl = Math.hypot(tx, ty) || 1;
    const foot = Math.abs(Math.cos(t * Math.PI)) ** 1.5; // 1 at the feet, 0 at the crown
    const bed = Math.min(B - 1, Math.floor(t * B)), f = i === N ? 1 : FS[i % 2];
    const soft = hash01(bed, salt, 2);
    const wornBack = f === 0 ? 1 : f < 0.5 ? 1 - 0.2 * (0.55 + 0.45 * soft) : 1 - 0.1 * (0.55 + 0.45 * soft); // the hard ledge stands full, drops at once, and the soft bed is worn back under the next ledge
    const lean = 0.94 + 0.06 * Math.sin(t * 5.1 + salt);
    const a = tube * (0.98 + 0.1 * foot) * wornBack * lean, b = tube * depth * (0.7 + 0.12 * foot) * (0.9 + 0.1 * wornBack) * (0.95 + 0.05 * Math.sin(t * 9 + salt));
    return { p, nx: -ty / tl, ny: tx / tl, a: Math.min(tube * 1.04, a), b: Math.min(tube * depth, b) };
  };
  return cuts.map(([from, to], pi) => {
    const grow = pi === 1 && cuts.length === 3 ? 1.04 : 1; // the crown a hair fatter: it caps the feet and shares no vertex with them
    /** @type {number[]} */ const pos = [];
    /** @type {number[]} */ const tri = [];
    for (let i = from; i <= to; i++) {
      const r = ring(i);
      for (let m = 0; m < RADIAL; m++) {
        const [u, v] = squarish((m / RADIAL) * Math.PI * 2);
        pos.push(r.p.x + r.nx * u * r.a * grow, r.p.y + r.ny * u * r.a * grow, v * r.b * grow);
      }
    }
    const rows = to - from + 1;
    for (let i = 0; i < rows - 1; i++) for (let m = 0; m < RADIAL; m++) {
      const p = i * RADIAL + m, q = i * RADIAL + ((m + 1) % RADIAL), s = (i + 1) * RADIAL + m, u = (i + 1) * RADIAL + ((m + 1) % RADIAL);
      tri.push(p, q, s, q, u, s);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(tri);
    g.computeVertexNormals();
    const m4 = new THREE.Matrix4().makeRotationY(yaw).setPosition(cx, 0, cz);
    g.applyMatrix4(m4);
    return g.toNonIndexed();
  });
}
