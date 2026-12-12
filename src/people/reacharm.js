// The person's arm for the head scratch (moved out of reach.js, unchanged): the
// shoulder and chest of the person being worked on, the two-bone solve with the
// elbow's way round her, and the clearance checks against her volumes. reach.js
// drives it; this module never imports reach.js.
import * as THREE from 'three';

// ---- tuning shared with reach.js ---------------------------------------------------
export const REACH_OUT = 0.985; // a reach is kept to this much of the arm's length (the elbow never quite locked)
export const FOLD_MIN = 0.03; // m: the wrist stays this much further from the shoulder than the tightest fold
const HAND_SIDE = 0.36; // the hand's half width with the thumb, over its length (parts.js: 0.62 hr and the thumb)
const GAP = 0.004; // m: each limb's surface stays this clear of her volumes
// the elbow's way (chest frame): out, down and back with the arm reaching
// far; out to the side, a little down, with it folded (a close head)
const POLE_FAR = Object.freeze([0.55, -1, 0.25]);
const POLE_NEAR = Object.freeze([1, -0.25, 0.3]);
const EAR_T = 12;
const PHI_MAX = 2.2; // rad: the elbow swings this far at most from its own way, up past out to the side
const PHI_N = 11;

export const UP = new THREE.Vector3(0, 1, 0);
export const smooth = (/** @type {number} */ k) => k * k * (3 - 2 * k);
export const clamp = (/** @type {number} */ x, /** @type {number} */ a, /** @type {number} */ b) => (x < a ? a : x > b ? b : x);

// ---- distances ---------------------------------------------------------------------
const _d1 = new THREE.Vector3();
const _d2 = new THREE.Vector3();
const _rr = new THREE.Vector3();
const _p1 = new THREE.Vector3();
const _p2 = new THREE.Vector3();

// The closest point's place along a-b (0..1) is left in SEG_K by both.
let SEG_K = 0;
function pointSeg(/** @type {THREE.Vector3} */ c, /** @type {THREE.Vector3} */ a, /** @type {THREE.Vector3} */ b) {
  _d1.subVectors(b, a);
  const L2 = _d1.lengthSq();
  const k = L2 > 1e-12 ? clamp(_rr.subVectors(c, a).dot(_d1) / L2, 0, 1) : 0;
  SEG_K = k;
  return _p1.copy(a).addScaledVector(_d1, k).distanceTo(c);
}

// the closest distance between segments p1-q1 and p2-q2 (Ericson, 5.1.9)
function segSeg(/** @type {THREE.Vector3} */ p1, /** @type {THREE.Vector3} */ q1, /** @type {THREE.Vector3} */ p2, /** @type {THREE.Vector3} */ q2) {
  _d1.subVectors(q1, p1);
  _d2.subVectors(q2, p2);
  _rr.subVectors(p1, p2);
  const a = _d1.lengthSq(), e = _d2.lengthSq(), f = _d2.dot(_rr);
  let s, t;
  if (a <= 1e-12 && e <= 1e-12) { SEG_K = 0; return p1.distanceTo(p2); }
  if (a <= 1e-12) { s = 0; t = clamp(f / e, 0, 1); }
  else {
    const c = _d1.dot(_rr);
    if (e <= 1e-12) { t = 0; s = clamp(-c / a, 0, 1); }
    else {
      const b = _d1.dot(_d2);
      const den = a * e - b * b;
      s = den > 1e-12 ? clamp((b * f - c * e) / den, 0, 1) : 0;
      t = (b * s + f) / e;
      if (t < 0) { t = 0; s = clamp(-c / a, 0, 1); }
      else if (t > 1) { t = 1; s = clamp((b - c) / a, 0, 1); }
    }
  }
  SEG_K = s;
  _p1.copy(p1).addScaledVector(_d1, s);
  _p2.copy(p2).addScaledVector(_d2, t);
  return _p1.distanceTo(_p2);
}

// ---- the person's arm --------------------------------------------------------------
// The numbers of the person being worked on (scratch, filled per call).
export const ARM = {
  a: 0, b: 0, hr: 0, ua0: 0, ua1: 0, fa0: 0, fa1: 0, rHand: 0,
  avail: 0, // the lean the chest has left (rad)
  S: new THREE.Vector3(), E: new THREE.Vector3(), W: new THREE.Vector3(), tip: new THREE.Vector3(),
  reached: false,
  folded: false, // the solve wanted a tighter fold than the arm goes
  person: /** @type {import('../types/people.js').Person | null} */ (null), // the person of the stepScratch call under way (armOf); let go at its end
  handK: 1, // the hand-off (see HANDOFF in reach.js): 1 = palm down, the solve's usual hand; set by stepScratch for its frame
  lean: 0, // the lean tryAt chose
};
export const _eul = new THREE.Euler(0, 0, 0, 'YXZ');
const _qc = new THREE.Quaternion();
export const _qcw = new THREE.Quaternion();
const _qpw = new THREE.Quaternion();
const _mc = new THREE.Matrix4();
const _n = new THREE.Vector3();
const _pole = new THREE.Vector3();
export const _u1 = new THREE.Vector3();
export const _u2 = new THREE.Vector3();

export function armOf(/** @type {import('../types/people.js').Person} */ person) {
  ARM.person = person;
  const d = person.look.dims;
  ARM.a = d.upperArm;
  ARM.b = d.forearm;
  ARM.hr = d.hand * 0.5;
  ARM.ua0 = d.uaR[0] * 1.06; ARM.ua1 = d.uaR[1]; // the upper arm, shoulder (the deltoid) to elbow
  ARM.fa0 = d.faR[0]; ARM.fa1 = d.faR[1]; // the forearm, elbow to wrist
  ARM.rHand = 0.36 * ARM.hr; // the hand's half thickness (it lies palm down)
  person.bones.chest.parent.getWorldQuaternion(_qpw);
}

// The chest's world matrix and quaternion with `lean` more forward lean.
function chestAt(/** @type {number} */ lean) {
  const chest = /** @type {NonNullable<typeof ARM.person>} */ (ARM.person).bones.chest;
  _eul.set(chest.rotation.x - lean, chest.rotation.y, chest.rotation.z, chest.rotation.order);
  _qc.setFromEuler(_eul);
  _mc.compose(chest.position, _qc, chest.scale).premultiply(chest.parent.matrixWorld);
  _qcw.multiplyQuaternions(_qpw, _qc);
}

export function shoulderAt(/** @type {number} */ lean, /** @type {THREE.Vector3} */ out) {
  chestAt(lean);
  return out.copy(/** @type {NonNullable<typeof ARM.person>} */ (ARM.person).bones.upperArmR.position).applyMatrix4(_mc);
}

// the hand's heading on the ground (world yaw, 0 = +z) as a unit vector
export const dirOf = (/** @type {number} */ yaw, /** @type {THREE.Vector3} */ out) => out.set(Math.sin(yaw), 0, Math.cos(yaw));
export const yawOf = (/** @type {THREE.Vector3} */ v) => Math.atan2(v.x, v.z);

// The palm's place on the hand (hand frame): the mitten's middle (parts.js:
// 0.92 hr below the wrist, 0.004 out), on its palm side (-x, toward the thigh
// at rest), 0.36 hr from the middle.
export const palmLocal = (/** @type {number} */ hr, /** @type {THREE.Vector3} */ out) => out.set(0.004 - 0.36 * hr, -0.92 * hr, 0);

// The hand-off (see HANDOFF): for a moment at the start the hand is not yet
// palm down but turning to it from the pose's own turn (START_HQ, world), by
// ARM.handK (0..1, 1 = palm down: the solve's usual hand).
export const START_HQ = new THREE.Quaternion();
const _hq = new THREE.Quaternion();
const _hl = new THREE.Vector3();
const _hx = new THREE.Vector3();
const _hy = new THREE.Vector3();
const _hz = new THREE.Vector3();
const _hb = new THREE.Matrix4();
// the hand's world turn, palm down along f (its x up, its -y along f), turned
// back toward START_HQ while ARM.handK < 1
export function handQ(/** @type {THREE.Vector3} */ f, /** @type {THREE.Quaternion} */ out) {
  _hx.copy(UP);
  _hy.copy(f).negate();
  _hz.crossVectors(_hx, _hy);
  out.setFromRotationMatrix(_hb.makeBasis(_hx, _hy, _hz));
  if (ARM.handK < 1) out.slerpQuaternions(START_HQ, _hq2.copy(out), ARM.handK);
  return out;
}
const _hq2 = new THREE.Quaternion();

// The palm where the solved arm puts it (ARM.W), palm down along f.
export function palmOfArm(/** @type {THREE.Vector3} */ f, /** @type {THREE.Vector3} */ out) {
  const hr = ARM.hr;
  if (ARM.handK < 1) return out.copy(ARM.W).add(palmLocal(hr, _hl).applyQuaternion(handQ(f, _hq)));
  return out.copy(ARM.W).addScaledVector(UP, -(0.36 * hr - 0.004)).addScaledVector(f, 0.92 * hr);
}

// The wrist for the palm at P, palm down, fingers along f: the hand's x is up,
// its -y is f.
export function wristFor(/** @type {THREE.Vector3} */ P, /** @type {THREE.Vector3} */ f, /** @type {THREE.Vector3} */ out) {
  const hr = ARM.hr;
  if (ARM.handK < 1) return out.copy(P).sub(palmLocal(hr, _hl).applyQuaternion(handQ(f, _hq)));
  return out.copy(P).addScaledVector(UP, 0.36 * hr - 0.004).addScaledVector(f, -0.92 * hr);
}

const _s = new THREE.Vector3();
// The least lean (0..avail) that brings the wrist W within `len` of the
// shoulder, or -1.
export function leanFor(/** @type {THREE.Vector3} */ W, /** @type {number} */ len) {
  if (shoulderAt(0, _s).distanceTo(W) <= len) return 0;
  if (ARM.avail <= 0 || shoulderAt(ARM.avail, _s).distanceTo(W) > len) return -1;
  let lo = 0, hi = ARM.avail;
  for (let i = 0; i < 12; i++) {
    const mid = (lo + hi) / 2;
    if (shoulderAt(mid, _s).distanceTo(W) <= len) hi = mid; else lo = mid;
  }
  return hi;
}

const _ep = new THREE.Vector3();
// How clear a limb (a tapered tube a-b, radii r0 to r1) is of her volumes
// (rSide: its radius toward her ears, if more).
function limbClear(/** @type {THREE.Vector3} */ a, /** @type {THREE.Vector3} */ b, /** @type {number} */ r0, /** @type {number} */ r1, /** @type {import('../types/people.js').CatVolumes} */ vol, rSide = 0) {
  const h = vol.head;
  let m = pointSeg(h.center, a, b) - h.radius - (r0 + (r1 - r0) * SEG_K);
  const by = vol.body;
  m = Math.min(m, segSeg(a, b, by.a, by.b) - by.r - (r0 + (r1 - r0) * SEG_K));
  // an ear: a tapered capsule, so its nearest place is not always the
  // nearest pair of lines: along it at EAR_T places
  for (let i = 0; i < (vol.earN ?? 0); i++) {
    const e = vol.ears[i];
    for (let j = 0; j <= EAR_T; j++) {
      const t = j / EAR_T;
      _ep.lerpVectors(e.a, e.b, t);
      const d = pointSeg(_ep, a, b);
      let rl = r0 + (r1 - r0) * SEG_K;
      if (rSide > rl && d > 1e-6) {
        // a flat limb (the palm-down hand): an ellipse across, rl up and
        // down, rSide to the sides; its radius toward the ear's place
        const sn = Math.abs(_ep.y - _p1.y) / d;
        const cs2 = 1 - sn * sn;
        rl = 1 / Math.sqrt(cs2 / (rSide * rSide) + (sn * sn) / (rl * rl));
      }
      m = Math.min(m, d - rl - (e.r0 + (e.r1 - e.r0) * t));
    }
  }
  return m;
}

const _q1 = new THREE.Vector3();
export const _p0 = new THREE.Vector3();
const _ref = new THREE.Vector3();
// The elbow for pole direction p (unit, perpendicular to n): ARM.E.
function elbowAt(/** @type {THREE.Vector3} */ p, /** @type {number} */ ca, /** @type {number} */ sa) {
  ARM.E.copy(ARM.S).addScaledVector(_n, ARM.a * ca).addScaledVector(p, ARM.a * sa);
}
// the pole turned phi round the shoulder-wrist line, from _p0 toward _q1
function poleAt(/** @type {number} */ phi, /** @type {THREE.Vector3} */ out) {
  return out.copy(_p0).multiplyScalar(Math.cos(phi)).addScaledVector(_q1, Math.sin(phi));
}
const elbowClear = (/** @type {import('../types/people.js').CatVolumes} */ vol) => Math.min(limbClear(ARM.S, ARM.E, ARM.ua0, ARM.ua1, vol), limbClear(ARM.E, ARM.W, ARM.fa0, ARM.fa1, vol)) - GAP;

// The arm's joints for the palm at P, fingers along f, the chest leaned by
// `lean`: ARM.S, E, W, tip (and _u1, _u2 for the rotations). The elbow goes
// its own way (out, down, a little back); if that puts the upper arm or the
// forearm in her, it swings round the shoulder-wrist line, up through out to
// the side, as little as clears her.
export function solveArm(/** @type {THREE.Vector3} */ P, /** @type {THREE.Vector3} */ f, /** @type {number} */ lean, /** @type {import('../types/people.js').CatVolumes | null} */ vol) {
  shoulderAt(lean, ARM.S);
  wristFor(P, f, ARM.W);
  const { a, b } = ARM;
  _n.subVectors(ARM.W, ARM.S);
  let d = _n.length();
  if (d < 1e-6) { _n.set(0, -1, 0); d = 1e-6; } else _n.divideScalar(d);
  const dMax = REACH_OUT * (a + b);
  // reached: neither past the arm's length nor folded tighter than it goes
  // (the wrist at least FOLD_MIN past the forearm's tuck against the upper arm)
  const dMin = Math.abs(a - b) + FOLD_MIN;
  ARM.folded = d < dMin - 1e-9;
  ARM.reached = d <= dMax + 1e-9 && !ARM.folded;
  d = clamp(d, dMin, dMax);
  ARM.W.copy(ARM.S).addScaledVector(_n, d);
  if (ARM.handK < 1) ARM.tip.copy(ARM.W).add(_hl.set(0, -1.92 * ARM.hr, 0).applyQuaternion(handQ(f, _hq)));
  else ARM.tip.copy(ARM.W).addScaledVector(f, 1.92 * ARM.hr);
  const k = smooth(clamp((d / (a + b) - 0.55) / 0.35, 0, 1));
  _p0.set(POLE_NEAR[0] + (POLE_FAR[0] - POLE_NEAR[0]) * k, POLE_NEAR[1] + (POLE_FAR[1] - POLE_NEAR[1]) * k,
    POLE_NEAR[2] + (POLE_FAR[2] - POLE_NEAR[2]) * k).applyQuaternion(_qcw);
  _p0.addScaledVector(_n, -_p0.dot(_n));
  if (_p0.lengthSq() < 1e-8) _p0.set(1, 0, 0).applyQuaternion(_qcw).addScaledVector(_n, -_n.x);
  _p0.normalize();
  const ca = clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1);
  const sa = Math.sqrt(1 - ca * ca);
  elbowAt(_p0, ca, sa);
  if (vol && elbowClear(vol) < 0) {
    // the other way round the line: the one that goes up (out to the side first)
    _q1.crossVectors(_n, _p0);
    _ref.set(0.5, 1, 0).applyQuaternion(_qcw);
    if (_q1.dot(_ref) < 0) _q1.negate();
    let lo = 0, hi = -1, best = -Infinity, bestPhi = 0;
    for (let i = 1; i <= PHI_N; i++) {
      const phi = (i / PHI_N) * PHI_MAX;
      elbowAt(poleAt(phi, _pole), ca, sa);
      const m = elbowClear(vol);
      if (m >= 0) { hi = phi; break; }
      if (m > best) { best = m; bestPhi = phi; }
      lo = phi;
    }
    if (hi < 0) hi = bestPhi;
    else {
      for (let i = 0; i < 5; i++) {
        const mid = (lo + hi) / 2;
        elbowAt(poleAt(mid, _pole), ca, sa);
        if (elbowClear(vol) >= 0) hi = mid; else lo = mid;
      }
    }
    elbowAt(poleAt(hi, _pole), ca, sa);
  }
  _u1.subVectors(ARM.E, ARM.S).divideScalar(a);
  _u2.subVectors(ARM.W, ARM.E).divideScalar(b);
}

// How clear the solved arm is of her volumes (m; < 0 is too near).
export function clearOf(/** @type {import('../types/people.js').CatVolumes | null} */ vol) {
  if (!vol) return Infinity;
  // the hand is wider than it is thick (and has a thumb): to the side, where
  // her ears are, it is HAND_SIDE of its length across
  return Math.min(elbowClear(vol), limbClear(ARM.W, ARM.tip, ARM.rHand, ARM.rHand, vol, HAND_SIDE * 2 * ARM.hr) - GAP);
}

const _wr = new THREE.Vector3();
// The arm solved for P (fingers f), the chest leaning as little as reaches it
// (all it has when it cannot): its clearance. Leaves the lean in ARM.lean.
export function tryAt(/** @type {THREE.Vector3} */ P, /** @type {THREE.Vector3} */ f, /** @type {import('../types/people.js').CatVolumes | null} */ vol) {
  wristFor(P, f, _wr);
  const lean = leanFor(_wr, REACH_OUT * (ARM.a + ARM.b));
  ARM.lean = lean < 0 ? ARM.avail : lean;
  solveArm(P, f, ARM.lean, vol);
  return clearOf(vol);
}
