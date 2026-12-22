// ARCHES beauty pass: landmark and walls. The stone arches were smooth round tubes; a real sandstone span is a thick slab of beds: a squarish section, a heavy foot that grows out of the ground,
// a thinner crown, shelves that stand out and soft beds worn back along its length. This swaps the tube for that, piece for piece (a foot, the crown, a foot: the same cuts, the same colliders,
// never thicker than the tube it replaces). Static: no clock, no random number (hash01 of the arch's own place).
import * as THREE from 'three';
import { hash01 } from './hashmath.js';

const sm = (/** @type {number} */ t) => t * t * (3 - 2 * t);
const RADIAL = 12; // points round a section (a squarish ring)

/** Section point at angle `a`: a rounded square (exponent 4), unit size. */
function squarish(/** @type {number} */ a) {
  const c = Math.cos(a), s = Math.sin(a);
  return [Math.sign(c) * Math.abs(c) ** 0.5, Math.sign(s) * Math.abs(s) ** 0.5];
}

/** A sweep of squarish beds along a half-ellipse (span `span`, height `h`): the arch's pieces (foot, crown, foot) with both feet on the ground at (cx, cz), `tube` the old tube's radius (the most it may be), `depth` how thick it stands along z. */
export function sweepArch(/** @type {number} */ cx, /** @type {number} */ cz, /** @type {number} */ span, /** @type {number} */ h, /** @type {number} */ tube, { depth = 1.4, yaw = 0 } = {}) {
  const salt = Math.round(hash01(cx, cz, 61) * 1000);
  const len = Math.PI * Math.sqrt((span * span + 4 * h * h) / 8), N = Math.max(26, Math.min(54, Math.round(len / 0.5)));
  const pts = [];
  for (let i = 0; i <= N; i++) { const t = (i / N) * Math.PI; pts.push(new THREE.Vector3(Math.cos(t) * span / 2, Math.max(-0.2, Math.sin(t) * h - (i === 0 || i === N ? 0.2 : 0)), 0)); }
  const k = pts.findIndex((p) => p.y >= 0.55 + tube);
  const cuts = k > 0 && k < N / 2 ? [[0, k], [k, N - k], [N - k, N]] : [[0, N]];
  const band = Math.max(0.5, len / 22); // a bed of rock every band metres along the arch
  const ring = (/** @type {number} */ i) => { // the section at point i: [centre, normal, thickness a (in the plane), width b (along z)]
    const p = pts[i], q = pts[Math.min(N, i + 1)], o = pts[Math.max(0, i - 1)];
    const tx = q.x - o.x, ty = q.y - o.y, tl = Math.hypot(tx, ty) || 1, t = i / N;
    const foot = Math.abs(Math.cos(t * Math.PI)) ** 1.5; // 1 at the feet, 0 at the crown
    const bed = Math.floor((i * len) / N / band), f = (i * len) / N / band - bed;
    const soft = hash01(bed, salt, 2), wornBack = f < 0.22 ? 1 : 1 - 0.3 * soft * sm(Math.min(1, (f - 0.22) * 5)); // a hard shelf stands full, then the soft bed is worn back until the next shelf: a ledged outline
    const lean = 0.9 + 0.1 * Math.sin(t * 5.1 + salt) + 0.06 * (hash01(i, salt, 3) - 0.5);
    const a = tube * (1 + 0.32 * foot) * wornBack * lean, b = tube * depth * (0.84 + 0.16 * foot) * (1 - 0.1 * soft * Math.sin(Math.PI * f)) * (0.95 + 0.05 * Math.sin(t * 9 + salt));
    return { p, nx: -ty / tl, ny: tx / tl, a: Math.min(tube * 1.3, a), b: Math.min(tube * depth, b) };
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
      tri.push(p, s, q, q, s, u);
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
