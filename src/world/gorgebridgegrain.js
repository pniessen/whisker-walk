import * as THREE from 'three';
import { mulberry32 } from '../rng.js';

// =============================================================================
// Grain for the Gorge's rope bridge (gorgebridge.js draws the bridge; this file only
// builds the pieces). Every plank is cut from boards laid along the walk: its top is three
// boards of uneven width, each a little lighter or darker than the next (the mean stays the
// plank's own colour, so the bridge is as bright as before), its east side in shade and
// its cut ends dark. The underside is gone (nobody sees it), which pays for the extra top
// boards. Rope strands take three tones round the rope, swapped every length, so a rope reads
// as twisted. All of it is vertex colour on the one bridge mesh: no new draw.
// =============================================================================

/** @typedef {number[]} P3 */
/** @typedef {(c: THREE.Color, ...pts: P3[]) => void} Tris */

const tint = new THREE.Color();

/**
 * One plank: three boards on top, shaded sides, dark ends. 12 triangles (as many as the plain box it replaces), no underside.
 * The tops lie on the line from (w, yw) to (e, ye), the walked surface.
 * @param {Tris} tris @param {THREE.Color} base @param {number} idx
 * @param {number} w @param {number} e @param {number} yw @param {number} ye
 * @param {number} zN @param {number} zS @param {number} drop
 */
export function plankTris(tris, base, idx, w, e, yw, ye, zN, zS, drop) {
  const rnd = mulberry32(7000 + idx * 31);
  const cut = [w, w + (e - w) * (0.22 + rnd() * 0.2), w + (e - w) * (0.58 + rnd() * 0.2), e];
  const tone = [0.74 + rnd() * 0.2, 1.0 + rnd() * 0.24, 0.74 + rnd() * 0.2];
  const mean = (tone[0] + tone[1] + tone[2]) / 3;
  /** @param {number} x */
  const y = (x) => yw + ((ye - yw) * (x - w)) / (e - w);
  for (let k = 0; k < 3; k++) {
    tint.copy(base).multiplyScalar(tone[k] / mean);
    const a = cut[k], b = cut[k + 1];
    const t0 = [a, y(a), zN], t1 = [b, y(b), zN], t2 = [b, y(b), zS], t3 = [a, y(a), zS];
    tris(tint, t0, t3, t2, t0, t2, t1);
  }
  const t0 = [w, yw, zN], t1 = [e, ye, zN], t2 = [e, ye, zS], t3 = [w, yw, zS];
  const b0 = [w, yw - drop, zN], b1 = [e, ye - drop, zN], b2 = [e, ye - drop, zS], b3 = [w, yw - drop, zS];
  tint.copy(base).multiplyScalar(0.72); // the cut ends (across the walk): dark end grain
  tris(tint, t0, t1, b1, t0, b1, b0, t2, t3, b3, t2, b3, b2);
  tint.copy(base).multiplyScalar(0.84); // the long side the walker sees across the gap, in its shade (the far one is hidden by the next plank)
  tris(tint, t1, t2, b2, t1, b2, b1);
}

const STRAND = [1.2, 0.96, 0.8];

/**
 * A three-strand rope's colour for one face: the three tones swap places every length.
 * @param {THREE.Color} out @param {THREE.Color} c @param {number} face 0..2 @param {number} length which length of the rope
 */
export function strandTone(out, c, face, length) {
  return out.copy(c).multiplyScalar(STRAND[(face + length) % 3]);
}
