import * as THREE from 'three';
import { LEGS, seamNormals, keepFacing } from './torso.js';
import { LEG_SHAPE, LIMB_SEG, FOLD_BEND, tubeArrays, attachFolds, placePaw } from './limbs.js';
import { oldCatOn } from '../oldcatflag.js';
import { OLD } from './oldcat.js';

// THE STRIDE (cat realism round 4, bending legs; 2026-12-06). A walking leg
// swung stiff about its hip like a pendulum, its paw sweeping the ground at
// mid-swing. Now, while a leg swings forward, it bends: the front leg at the
// elbow and the wrist (the paw folds back and hangs, toes down), the hind leg
// at the knee and the hock (the heel comes up, the paw lifts), and it
// straightens again before it lands. A leg's swing shape is baked once
// (STRIDE, in the standing leg's frame and stretched with it to the cat's leg
// length, as the standing limb is), and each frame its limb is the blend
// stand -> swing by the stride's lift (strideLift): the same vertex order,
// the same seams into the torso as standing. The paw, and any boot, sock or
// stripe hung after it, rides the blend (limbs.js placePaw). No triangles,
// no draw calls: about 110 points per leg re-sent while it bends.
// Crowd cats (strays, clan cats, rivals; a simple build), cat look round 2
// (2026-12-06): they bend too, in `crowd` steps (0, a half and the whole
// bend), so a crowd leg is written only when it changes step, a few times a
// stride, not every frame. setCrowdStride(false) keeps the crowd's legs
// stiff (the walk does so on the low quality rungs, the older iPads).
//   points  the swing curve's control points (leg-local: hip pivot 0, -y down,
//           -z forward), the radii the standing leg's (LEG_SHAPE)
//   paw     the paw's centre [y, z] in the swing; pawRotX its tip (- is toes down)
//   lead    the bend peaks this far (rad of gait phase) before the leg passes
//           under its hip: a cat picks its paw up early in the swing
//   power   the lift's shape over the forward half of the cycle (cos^power)
//   full    the stride amplitude (rad) at which the bend is whole: a slow
//           amble barely lifts its paws
//   shod    the paw's tip in a boot, shoe or sock (a feet item), as a share of
//           the bare paw's: the longer shell would put its toe in the ground
//   crowd   a crowd cat's bend in this many steps (2: 0, 0.5, 1)
export const STRIDE = Object.freeze({
  front: Object.freeze({
    points: Object.freeze([[0, -0.045, 0.06], [0, -0.11, 0.02], [0, -0.19, 0.012], [0, -0.262, -0.006], [0, -0.287, 0.004]]),
    paw: Object.freeze([-0.296, 0.004]), pawRotX: -1.25,
  }),
  hind: Object.freeze({
    points: Object.freeze([[0, -0.02, 0.02], [0, -0.095, -0.07], [0, -0.165, 0.03], [0, -0.212, 0.066], [0, -0.272, 0.045]]),
    paw: Object.freeze([-0.284, 0.04]), pawRotX: -1.0,
  }),
  lead: 0.35, power: 1.5, full: 0.4, shod: 0.6, crowd: 2,
});

// A leg's swing shape for a limb of length `len`: its points stretched as
// limbGeometry stretches the standing ones, its normals seamed into the torso
// against the standing pose (the swing keeps the standing leg's top), its box
// the union with the standing one. Shared read-only by every leg alike.
const strideCache = new Map();
/** @param {boolean} hind @param {boolean} simple @param {number} len @param {{ box: THREE.Box3 }} stand @param {Parameters<typeof attachLeg>[1]['seam']} seam @param {ArrayLike<number>} idx */ function bakedStride(hind, simple, len, stand, seam, idx) {
  const key = `${+hind}|${+simple}|${len}|${seam?.key ?? ''}`;
  let out = strideCache.get(key);
  if (out) return out;
  const S = STRIDE[hind ? 'hind' : 'front'];
  const k = len / LEGS.LEN;
  const end = S.points[S.points.length - 1][1];
  const { pos, nor } = tubeArrays(S.points.map(([x, y, z]) => [x, y < 0 ? y * k : y, z]), LEG_SHAPE[hind ? 'hind' : 'front'].radii, LIMB_SEG[simple ? 'simple' : 'full'], FOLD_BEND);
  let n = nor;
  if (seam) {
    const m = seam.pose('stand');
    n = keepFacing(pos, seamNormals(pos, nor.slice(), m.matrix, m.scale), nor, idx);
  }
  out = Object.freeze({
    pos, nor: n, box: new THREE.Box3().setFromArray(pos).union(stand.box),
    // the paw keeps its place below the stretched curve's end
    paw: new THREE.Vector3(0, end * k + S.paw[0] - end, S.paw[1]), pawRotX: S.pawRotX,
  });
  strideCache.set(key, out);
  return out;
}

// A built leg's folds (limbs.js attachFolds) and its stride:
// leg.userData.stride = { pos, nor, box, paw, pawRotX, w, steps } (w the bend
// it wears now; steps 0 a detailed cat's, smooth, else the crowd's). The
// limb's bounding sphere grows to hold the swing.
/** @param {THREE.Group} leg @param {{ hind: boolean, simple: boolean, hipY: number, len: number, seam?: { key: string, pose: (kind: string) => { matrix: ArrayLike<number>, scale: number[] } } | null }} opts */
export function attachLeg(leg, opts) {
  attachFolds(leg, opts);
  if (!leg.userData.folds) return;
  const geo = leg.children[0].geometry;
  const stride = bakedStride(opts.hind, opts.simple, opts.len, leg.userData.folds.stand, opts.seam ?? null, geo.index.array);
  const s = new THREE.Sphere(), v = new THREE.Vector3();
  stride.box.getCenter(s.center);
  for (let i = 0; i < stride.pos.length; i += 3) s.radius = Math.max(s.radius, s.center.distanceTo(v.fromArray(stride.pos, i)));
  geo.boundingSphere?.union(s);
  // a feet item swaps the foot for the plain paw (limbs.js plainPawGeometry)
  const shod = leg.userData.paw.geometry.type === 'SphereGeometry';
  leg.userData.stride = { ...stride, pawRotX: stride.pawRotX * (shod ? STRIDE.shod : 1), w: 0, steps: opts.simple ? STRIDE.crowd : 0 };
}

// The bend at gait phase `phase` (walkGait's: the leg's swing is sin(phase)
// x amp, so it travels forward while cos(phase) > 0), 0 .. 1.
/** @param {number} phase @param {number} amp */ export function strideLift(phase, amp) {
  const c = Math.cos(phase + STRIDE.lead);
  return c > 0 ? Math.pow(c, STRIDE.power) * Math.min(1, amp / STRIDE.full) : 0;
}

// Blend a standing leg toward its swing shape by w (0 is the standing leg
// exactly). A no-op on a leg without a stride (Hagrid, a rig without folds), on a
// folded leg (applyFold set w back to 0 when it wrote the fold), or when w has
// not changed. Allocates nothing.
const _move = new THREE.Vector3();
/** @param {THREE.Object3D} leg @param {number} w */ export function applyStride(leg, w) {
  const ud = leg.userData, s = ud.stride;
  if (!s || ud.fold !== 'stand' || s.w === w) return;
  const st = ud.folds.stand;
  const geo = leg.children[0].geometry;
  const p = geo.attributes.position, n = geo.attributes.normal;
  if (w === 0) {
    p.array.set(st.pos);
    n.array.set(st.nor);
  } else {
    const P = p.array, N = n.array, a = st.pos, b = s.pos, na = st.nor, nb = s.nor;
    for (let i = 0; i < P.length; i += 3) {
      P[i] = a[i] + (b[i] - a[i]) * w; P[i + 1] = a[i + 1] + (b[i + 1] - a[i + 1]) * w; P[i + 2] = a[i + 2] + (b[i + 2] - a[i + 2]) * w;
      const x = na[i] + (nb[i] - na[i]) * w, y = na[i + 1] + (nb[i + 1] - na[i + 1]) * w, z = na[i + 2] + (nb[i + 2] - na[i + 2]) * w;
      const L = Math.sqrt(x * x + y * y + z * z) || 1;
      N[i] = x / L; N[i + 1] = y / L; N[i + 2] = z / L;
    }
  }
  p.needsUpdate = true;
  n.needsUpdate = true;
  geo.boundingBox?.copy(w ? s.box : st.box);
  placePaw(leg, _move.subVectors(s.paw, st.paw).multiplyScalar(w), s.pawRotX * w, false);
  s.w = w;
}

// The crowd's bend on or off (on as loaded); off, a crowd leg stands straight.
let crowdOn = true;
export function setCrowdStride(/** @type {boolean} */ on) { crowdOn = !!on; }

// After a pose: each leg the walk gait swung this frame (animator.js walkGait
// leaves its phase and amplitude in userData.gait / gaitAmp) bends by its
// lift, a crowd leg's in steps; every other leg is put back straight. A pose
// may instead say a leg's bend outright (userData.bend, 0..1: the jump's tucked
// legs, cat/jumppose.js). Clears the gait and the bend for the next frame.
/** @param {THREE.Object3D[]} legs */ export function strideLegs(legs) {
  for (const leg of legs) {
    const ud = leg.userData, n = ud.stride?.steps;
    let w = n && !crowdOn ? 0 : ud.bend != null ? ud.bend : ud.gait == null ? 0 : strideLift(ud.gait, ud.gaitAmp);
    const bendK = ud.bendK ?? 1;
    w *= bendK;
    if (n) w = Math.round(w * n) / n;
    applyStride(leg, w);
    ud.gait = null;
    ud.bend = null;
  }
}
