// =============================================================================
// THE NATURE KIT, ANIMALS (pose): how a body is bent. A pose (natureanimalmove.js writes one per animal per frame) becomes eleven bone matrices (hind, front,
// head, two tail bones, four legs, two ears), each turning about its pivot in the body, chained (the head rides the front, the front rides the hind);
// then every vertex is the mix of its two bones (natureanimalbody.js gave each one), written straight into the group's buffers. The rings that blend two
// bones bend smoothly, so a marmot sitting up or a heron's neck curving stays one skin. Plain numbers, no THREE, nothing allocated per frame.
// =============================================================================
import { BONE, BONE_COUNT } from './natureanimalparts.js';

/** One animal's pose: where it stands (x, y, z, yaw; pitch and roll follow the ground) and how it holds itself. Angles in radians; a positive pitch puts a nose down and swings a leg back. */
/** @typedef {{ x: number, y: number, z: number, yaw: number, pitch: number, roll: number, scale: number, rise: number, hindPitch: number, hindDy: number, frontPitch: number, frontYaw: number, frontDy: number, headYaw: number, headPitch: number, headIn: number, t1Yaw: number, t1Pitch: number, t2Yaw: number, t2Pitch: number, leg: Float32Array, fold: Float32Array, ear: Float32Array }} Pose */

/** A fresh pose, standing still at the origin. */
export function newPose() {
  return /** @type {Pose} */ ({ x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, scale: 1, rise: 0, hindPitch: 0, hindDy: 0, frontPitch: 0, frontYaw: 0, frontDy: 0, headYaw: 0, headPitch: 0, headIn: 0, t1Yaw: 0, t1Pitch: 0, t2Yaw: 0, t2Pitch: 0, leg: new Float32Array(4), fold: new Float32Array([1, 1, 1, 1]), ear: new Float32Array(2) });
}

// 3 x 4 affine matrices, row by row: [r00 r01 r02 tx, r10 r11 r12 ty, r20 r21 r22 tz]
/** out = a * b (out may not be a or b). */
function mul(/** @type {Float64Array} */ out, /** @type {Float64Array} */ a, /** @type {Float64Array} */ b) {
  for (let r = 0; r < 3; r++) {
    const a0 = a[r * 4], a1 = a[r * 4 + 1], a2 = a[r * 4 + 2];
    out[r * 4] = a0 * b[0] + a1 * b[4] + a2 * b[8];
    out[r * 4 + 1] = a0 * b[1] + a1 * b[5] + a2 * b[9];
    out[r * 4 + 2] = a0 * b[2] + a1 * b[6] + a2 * b[10];
    out[r * 4 + 3] = a0 * b[3] + a1 * b[7] + a2 * b[11] + a[r * 4 + 3];
  }
  return out;
}
/** out = T(p) * Ry(yaw) * Rx(pitch) * S(1, sy, 1) * T(-p) * T(d). */
function pivot(/** @type {Float64Array} */ out, /** @type {number[]} */ p, /** @type {number} */ yaw, /** @type {number} */ pitch, /** @type {number} */ sy, /** @type {number} */ dx, /** @type {number} */ dy, /** @type {number} */ dz) {
  const cy = Math.cos(yaw), sny = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  // R = Ry * Rx, then the scale on the second column
  out[0] = cy; out[1] = sny * sp * sy; out[2] = sny * cp;
  out[4] = 0; out[5] = cp * sy; out[6] = -sp;
  out[8] = -sny; out[9] = cy * sp * sy; out[10] = cy * cp;
  const qx = dx - p[0], qy = dy - p[1], qz = dz - p[2];
  out[3] = out[0] * qx + out[1] * qy + out[2] * qz + p[0];
  out[7] = out[4] * qx + out[5] * qy + out[6] * qz + p[1];
  out[11] = out[8] * qx + out[9] * qy + out[10] * qz + p[2];
  return out;
}

/** The working matrices of one group (allocated once, by the group). */
export function boneScratch() {
  return { local: new Float64Array(12), world: new Float64Array(12), tmp: new Float64Array(12), bones: Array.from({ length: BONE_COUNT }, () => new Float64Array(12)), fin: Array.from({ length: BONE_COUNT }, () => new Float64Array(12)) };
}
/** @typedef {ReturnType<typeof boneScratch>} Scratch */

const LEGS = [BONE.legFL, BONE.legFR, BONE.legHL, BONE.legHR];

/**
 * The eleven bone matrices of a pose, in the world (`sc.fin`), from a body's pivots and leg axes.
 * @param {Pose} p @param {number[][]} piv @param {('x' | 'y')[]} axes @param {boolean} legsOnHind every leg hangs from the hind bone (a bird) @param {Scratch} sc
 */
export function bonesOf(p, piv, axes, legsOnHind, sc) {
  const B = sc.bones, W = sc.world;
  // the world: place, turn, follow the ground, scale
  const cy = Math.cos(p.yaw), sy = Math.sin(p.yaw), cp = Math.cos(p.pitch), spp = Math.sin(p.pitch), cr = Math.cos(p.roll), sr = Math.sin(p.roll), k = p.scale;
  // Ry * Rx * Rz
  W[0] = (cy * cr + sy * spp * sr) * k; W[1] = (-cy * sr + sy * spp * cr) * k; W[2] = sy * cp * k; W[3] = p.x;
  W[4] = cp * sr * k; W[5] = cp * cr * k; W[6] = -spp * k; W[7] = p.y + p.rise;
  W[8] = (-sy * cr + cy * spp * sr) * k; W[9] = (sy * sr + cy * spp * cr) * k; W[10] = cy * cp * k; W[11] = p.z;
  pivot(B[BONE.hind], piv[BONE.hind], 0, p.hindPitch, 1, 0, p.hindDy, 0);
  mul(B[BONE.front], B[BONE.hind], pivot(sc.local, piv[BONE.front], p.frontYaw, p.frontPitch, 1, 0, p.frontDy, 0));
  mul(B[BONE.head], B[BONE.front], pivot(sc.local, piv[BONE.head], p.headYaw, p.headPitch, 1, 0, 0, -p.headIn));
  mul(B[BONE.tail1], B[BONE.hind], pivot(sc.local, piv[BONE.tail1], p.t1Yaw, p.t1Pitch, 1, 0, 0, 0));
  mul(B[BONE.tail2], B[BONE.tail1], pivot(sc.local, piv[BONE.tail2], p.t2Yaw, p.t2Pitch, 1, 0, 0, 0));
  for (let l = 0; l < 4; l++) {
    const bone = LEGS[l], parent = legsOnHind || l >= 2 ? BONE.hind : BONE.front, left = l % 2 === 0, sw = p.leg[l];
    if (axes[l] === 'y') pivot(sc.local, piv[bone], left ? -sw : sw, 0, p.fold[l], 0, 0, 0);
    else pivot(sc.local, piv[bone], 0, sw, p.fold[l], 0, 0, 0);
    mul(B[bone], B[parent], sc.local);
  }
  for (let e = 0; e < 2; e++) mul(B[BONE.earL + e], B[BONE.head], pivot(sc.local, piv[BONE.earL + e], 0, -p.ear[e], 1, 0, 0, 0));
  for (let b = 0; b < BONE_COUNT; b++) mul(sc.fin[b], W, B[b]);
  return sc.fin;
}

/**
 * Write a body's vertices and normals, bent by its bones, into `pos` and `nrm` from vertex `off`.
 * @param {{ pos: Float32Array, nor: Float32Array, bone: Uint8Array, wt: Float32Array }} t @param {Float64Array[]} fin @param {Float32Array} pos @param {Float32Array} nrm @param {number} off
 */
export function skinInto(t, fin, pos, nrm, off) {
  const P = t.pos, N = t.nor, bo = t.bone, wt = t.wt, n = P.length / 3;
  for (let v = 0; v < n; v++) {
    const j = v * 3, d = (off + v) * 3, A = fin[bo[v * 2]], Bm = fin[bo[v * 2 + 1]], w = wt[v], u = 1 - w;
    const x = P[j], y = P[j + 1], z = P[j + 2], a = N[j], b = N[j + 1], c = N[j + 2];
    pos[d] = u * (A[0] * x + A[1] * y + A[2] * z + A[3]) + w * (Bm[0] * x + Bm[1] * y + Bm[2] * z + Bm[3]);
    pos[d + 1] = u * (A[4] * x + A[5] * y + A[6] * z + A[7]) + w * (Bm[4] * x + Bm[5] * y + Bm[6] * z + Bm[7]);
    pos[d + 2] = u * (A[8] * x + A[9] * y + A[10] * z + A[11]) + w * (Bm[8] * x + Bm[9] * y + Bm[10] * z + Bm[11]);
    nrm[d] = u * (A[0] * a + A[1] * b + A[2] * c) + w * (Bm[0] * a + Bm[1] * b + Bm[2] * c);
    nrm[d + 1] = u * (A[4] * a + A[5] * b + A[6] * c) + w * (Bm[4] * a + Bm[5] * b + Bm[6] * c);
    nrm[d + 2] = u * (A[8] * a + A[9] * b + A[10] * c) + w * (Bm[8] * a + Bm[9] * b + Bm[10] * c);
  }
}
