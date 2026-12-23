// Himalayan Trail, the near mountains (the look pass): each one a ridged peak, not a six-sided drum.
// A ring of spurs runs down from an off-centre summit, the flanks fall away concave (steep at the top, wide at the foot), and every face takes its colour from
// its height and its slope: olive scrub and dun scree at the foot, grey-brown rock above, and on the tall ones snow that lies on the gentle faces and leaves the
// steep ones bare, so the cap is streaked like a real one. The footprint never grows past the old drum's radius, so nothing new reaches into the place.
// Plain geometry with vertex colours, flat-shaded (non-indexed), for hollowkit's 'massif' bucket. No random number, no clock: every bump is a hash of where it is.
import * as THREE from 'three';
import { hash01 } from './hashmath.js';

const SIDES = 11, RINGS = 6;
const SCRUB = new THREE.Color(0x6f7350), SCREE = new THREE.Color(0x8e8070), ROCK = new THREE.Color(0x7d7168), HIGH = new THREE.Color(0x96908c);
const SNOW = new THREE.Color(0xf0f3f6), SNOW_SHADE = new THREE.Color(0xc6d0dc);

/**
 * One mountain on the gorge floor `base`, foot radius `r`, height `h` above the floor.
 * @param {number} x @param {number} z @param {number} r @param {number} h @param {number} base @param {number} salt
 * @returns {THREE.BufferGeometry}
 */
export function massif(x, z, r, h, base, salt) {
  const yaw = hash01(salt, 1, 81) * Math.PI * 2, px = (hash01(salt, 2, 81) - 0.5) * 0.3 * r, pz = (hash01(salt, 3, 81) - 0.5) * 0.3 * r;
  const snowy = h > 30, snowLine = h * (0.55 + 0.1 * hash01(salt, 4, 81));
  /** @type {number[][][]} */ const grid = [];
  for (let k = 0; k <= RINGS; k++) {
    const t = k / RINGS, fall = Math.pow(1 - t, 1.35), y = base + h * t;
    /** @type {number[][]} */ const ring = [];
    for (let j = 0; j < SIDES; j++) {
      const a = yaw + (j / SIDES) * Math.PI * 2, spur = j % 2 ? 0.8 : 1; // spurs and gullies, every other side
      const rr = r * fall * spur * (0.86 + 0.14 * hash01(j + salt * 13, k, 82)) * (k === 0 ? 1 : 0.97);
      const cx = x + px * t, cz = z + pz * t; // the summit sits off-centre, so each peak leans its own way
      ring.push([cx + Math.cos(a) * rr, y + (k && k < RINGS ? (hash01(j, k + salt * 7, 83) - 0.5) * h * 0.06 : 0), cz + Math.sin(a) * rr]);
    }
    grid.push(ring);
  }
  /** @type {number[]} */ const pos = []; const col = /** @type {number[]} */ ([]);
  const c = new THREE.Color(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3();
  const tri = (/** @type {number[]} */ A, /** @type {number[]} */ B, /** @type {number[]} */ C, /** @type {number} */ n) => {
    e1.set(B[0] - A[0], B[1] - A[1], B[2] - A[2]); e2.set(C[0] - A[0], C[1] - A[1], C[2] - A[2]); e1.cross(e2).normalize();
    if (e1.x * ((A[0] + B[0] + C[0]) / 3 - x) + e1.z * ((A[2] + B[2] + C[2]) / 3 - z) < 0) { e1.negate(); const s = B; B = C; C = s; } // every face turned outward
    const ny = e1.y; // the slope: 1 flat, 0 a wall
    const my = (A[1] + B[1] + C[1]) / 3 - base, t = my / h, w = hash01(n, salt, 84) - 0.5;
    if (snowy && my > snowLine + w * h * 0.12 && ny > 0.42 - (my - snowLine) / h) c.copy(SNOW).lerp(SNOW_SHADE, Math.max(0, 0.75 - ny) * 1.3);
    else if (t < 0.18) c.copy(SCRUB).lerp(SCREE, Math.min(1, t / 0.18 + w));
    else c.copy(ROCK).lerp(HIGH, Math.min(1, Math.max(0, t * 0.9 + w * 0.6)));
    c.offsetHSL(w * 0.02, 0, w * 0.07 + (ny - 0.6) * 0.06);
    for (const P of [A, B, C]) { pos.push(P[0], P[1], P[2]); col.push(c.r, c.g, c.b); }
  };
  for (let k = 0; k < RINGS; k++) for (let j = 0; j < SIDES; j++) {
    const a = grid[k][j], b = grid[k][(j + 1) % SIDES], d = grid[k + 1][(j + 1) % SIDES], e = grid[k + 1][j];
    if (k === RINGS - 1) { tri(a, e, b, k * SIDES + j); continue; } // the top ring all meets at the summit
    tri(a, e, b, k * SIDES + j); tri(b, e, d, k * SIDES + j + 999);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  g.computeVertexNormals();
  return g;
}
