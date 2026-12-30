// A CAT ON A HILL (cat motion, walking on slopes; 2026-12-22). Look only.
//
// The group already leans to the ground under it (ground.js groundTilt, eased at TILT_RATE, capped at TILT_MAX), but every leg
// stayed the same length and the pose did not know it was on a hill: on a bump, a step in the ground or a slope past the cap a paw
// floated or sank, and a cat on a slope stood as she does on the flat. Two layers, both parts only (never the group's position,
// heading or tilt, nothing a bump, the camera or a save reads):
//   posture  slopeBegin, where startStopCat runs (after the pose, before strideLegs): from the group's own lean (rotation x, z), eased
//            over about a quarter second (SLOPE.ease). Uphill: chest low, the fore legs reach as they come forward, the hind legs push
//            as they trail, the tail low. Downhill: weight back (the body's nose-up), the fore legs reach out and brace, the swing is
//            shorter, the haunches sink and the tail is a little up. Across: the back takes most of the roll back (nearly level).
//   contact  slopeEnd, where turnLegs runs (after planted.js's solve, so it sees the paw where it is drawn): the ground under each paw
//            is read (one sample at her centre and one per paw: five a frame, a few more for a leg that had to change a lot, none for a cat without folds or one the walk gave no
//            ground: crowd cats, den cats) and each leg's length is set so that its paw is where the standing paw would be over that ground:
//            a paw over higher ground is raised (a shorter leg), over lower ground it is lowered (a longer one), a bump moves it
//            no faster than SLOPE.slew. A paw the gait has in the air is left to its swing (never pulled down), and a sunk one is always raised.
// A cat on flat ground, or not walking ('follow'), or off the ground (a hop, a perch, a bridge: more than a hand from the ground the
// walk reads) is posed exactly as before: slopeGround (userData, set by the walk) is absent or flat, and the record decays to nothing.
// Allocates nothing after the first frame. Measured by test/slope.test.js.
import * as THREE from 'three';

export const SLOPE = Object.freeze({
  ease: 12, // 1/s: the posture settles in about a quarter second
  slew: 3, // m/s: how fast a planted paw's leg may change length to meet the ground (a 12 cm step in about a twentieth of a second: the group's own lean is what eases, over a quarter second); a paw in the air keeps its length, and one that lands is put on its ground at once
  full: 0.3, // rad of lean at which the slope pose is whole
  reach: 0.14, push: 0.16, // rad: uphill, the fore legs' extra swing forward and the hind legs' extra swing back
  brace: 0.16, shorter: 0.2, // rad, share: downhill, the fore legs reach out; the swing is this much shorter
  chest: 0.02, sink: 0.012, dip: 0.05, // m: uphill the chest is low; downhill the haunches sink; rad: uphill the shoulders dip (the nose-down share of the body)
  back: 0.07, // rad: downhill the body rocks back (nose-up)
  head: 0.1, // rad: uphill the head is carried forward (tip down); downhill it is level with the body
  tailLow: 0.1, tailUp: 0.15, // rad
  level: 0.75, levelMax: 0.16, // across: the share of the roll the back takes back, and the most (rad)
  short: 0.14, long: 0.26, // m: the most a paw is raised (shorter leg) or lowered (longer leg) for the ground
  scale: Object.freeze([0.5, 1.8]), // the leg's length, as a share of its own
  low: -0.03, high: 0.02, // m: the cat's drawn height over the ground the walk reads, within which she is walking on it
  gap: 0.25, // s: a gap longer than this starts the record afresh
});

/** @typedef {{ t: number, a: number, c: number, dt: number, follow: boolean, walk: boolean, begun: boolean, fresh: boolean, gcPrev: number, hasPrev: boolean, dw: number[], air: boolean[] }} SlopeRecord */

/** @param {number} x @param {number} lo @param {number} hi */
const clamp = (x, lo, hi) => (x < lo ? lo : x > hi ? hi : x);
const _l = new THREE.Matrix4(), _m = new THREE.Matrix4(), _p = new THREE.Vector3();

/** @param {THREE.Object3D} cat */
const record = (cat) => /** @type {SlopeRecord} */ (cat.userData.slope ??= { t: -1e9, a: 0, c: 0, dt: 0, follow: false, walk: false, begun: false, fresh: true, gcPrev: 0, hasPrev: false, dw: [0, 0, 0, 0], air: [false, false, false, false] });

// Stage 1: ease the lean and lay the posture over the pose, before the stride.
/** @param {THREE.Object3D} cat @param {string} state @param {number} t @param {number} speed @param {boolean} reduced */
export function slopeBegin(cat, state, t, speed, reduced) {
  const ud = cat.userData, parts = ud.parts, legs = /** @type {THREE.Object3D[] | undefined} */ (parts?.legs);
  /** @type {SlopeRecord | undefined} */
  let r = ud.slope;
  if (ud.slopeOff || (!r && (!ud.slopeGround || ud.slopeGround.flat))) return; // slopeOff: the before pictures and their table switch it off
  if (!legs?.[0]?.userData.folds || legs[0].userData.stride?.steps) return; // cats with folds only; a crowd cat keeps its simple walk
  r ??= record(cat);
  const dt = t - r.t;
  r.fresh = !(dt >= 0 && dt <= SLOPE.gap);
  r.dt = dt >= 0 && dt <= SLOPE.gap ? dt : 0;
  r.t = t;
  const busy = (ud.jumpClock?.tau ?? -1) >= 0 || Math.abs(ud.stairClimb?.s ?? 0) > 0.02; // landing, or on a flight of stairs: they keep what they have
  const g = ud.slopeGround;
  r.follow = state === 'follow' && !busy && !!g && !g.flat;
  r.walk = speed > 0.1;
  r.begun = true;
  const ordered = cat.rotation.order === 'YXZ';
  const wa = r.follow && ordered ? cat.rotation.x : 0, wc = r.follow && ordered ? cat.rotation.z : 0; // the lean she is drawn with
  const k = r.fresh ? 1 : 1 - Math.exp(-SLOPE.ease * dt);
  r.a += (wa - r.a) * k;
  r.c += (wc - r.c) * k;
  if (Math.abs(r.a) < 1e-3 && Math.abs(r.c) < 1e-3) return;
  const { body, head, tail } = parts, S = SLOPE, m = reduced ? 0.5 : 1;
  const up = clamp(r.a / S.full, -1, 1), u = up > 0 ? up : 0, d = up < 0 ? -up : 0;
  for (let i = 0; i < 4; i++) {
    const leg = legs[i], lu = leg.userData, amp = lu.gaitAmp, sw = amp > 0 ? clamp(leg.rotation.x / amp, -1, 1) : 0;
    if (d > 0 && r.walk && !reduced) { leg.rotation.x *= 1 - S.shorter * d; if (amp > 0) lu.gaitAmp = amp * (1 - S.shorter * d); } // shorter steps downhill
    if (i < 2) leg.rotation.x += m * (u * S.reach * (reduced ? 0.5 : sw > 0 ? sw : 0) + d * (S.brace + 0.05 * (reduced ? 0.5 : sw > 0 ? sw : 0)));
    else leg.rotation.x -= m * u * S.push * (reduced ? 0.5 : sw < 0 ? -sw : 0);
  }
  body.position.y -= m * (S.chest * u + S.sink * d);
  body.rotation.x += m * (S.back * d - S.dip * u); // downhill she rocks back, uphill the shoulders dip
  body.rotation.z -= m * clamp(S.level * r.c, -S.levelMax, S.levelMax);
  head.rotation.x += m * S.head * u;
  tail.rotation.x += m * (S.tailLow * u - S.tailUp * d);
}

// Stage 2: the ground under each paw, and each leg's length so that the paw meets it.
/** @param {THREE.Object3D} cat */
export function slopeEnd(cat) {
  /** @type {SlopeRecord | undefined} */
  const r = cat.userData.slope;
  if (!r?.begun) return;
  r.begun = false;
  const ground = cat.userData.slopeGround, legs = cat.userData.parts.legs, live = r.follow && ground && !ground.flat;
  const dw = r.dw, S = SLOPE;
  let rest = false;
  for (let i = 0; i < 4; i++) if (Math.abs(dw[i]) > 1e-5) rest = true;
  if (!live && !rest) { r.hasPrev = false; return; }
  cat.updateMatrix();
  _m.copy(cat.matrix);
  const e = _m.elements, k = cat.scale.y, m11 = e[5], n11 = m11 / k, step = S.slew * r.dt;
  let ok = false, rel = 0;
  if (live) {
    const gc = ground.y(cat.position.x, cat.position.z);
    rel = cat.position.y - (r.hasPrev ? r.gcPrev : gc);
    r.gcPrev = gc; r.hasPrev = true;
    ok = rel > S.low * k && rel < S.high * k && n11 > 0.5;
    if (ok) e[13] = gc + rel; // where she will be drawn (her height is set after the pose)
  } else r.hasPrev = false;
  for (let i = 0; i < 4; i++) {
    const leg = legs[i], ud = leg.userData;
    let want = 0, air = false, h = 0;
    if (ok && ud.rest && ud.hipY0 !== undefined) {
      _l.compose(leg.position, leg.quaternion, leg.scale);
      _p.copy(ud.paw.position).applyMatrix4(_l).applyMatrix4(_m);
      h = ud.hipY0 + ud.rest.pos[ud.rest.paw].y; // the standing paw's height in her own frame
      const diff = ground.y(_p.x, _p.z) + rel + (k * h) / n11 - _p.y; // + : the paw is sunk (raise it), - : it floats (lower it)
      air = r.walk && (ud.stance === 0 || ud.stride.w > 0.02); // a paw the gait has in the air keeps its swing
      want = air ? dw[i] : clamp(diff, -S.long * k, S.short * k); // (diff < 0 in the air is the swing's own height)
      if (air && diff > 0) want = Math.max(want, clamp(diff, 0, S.short * k)); // but a paw never swings through the ground
    }
    dw[i] = r.fresh || (r.air[i] && !air) ? want : dw[i] + clamp(want - dw[i], -step, step);
    r.air[i] = air;
    if (Math.abs(dw[i]) < 1e-5) continue;
    const q = leg.quaternion, den = m11 * (1 - 2 * (q.x * q.x + q.z * q.z)) * ud.paw.position.y; // the paw's rise in the world per unit of the leg's length
    if (!(den < -1e-3)) continue;
    const was = leg.scale.y;
    leg.scale.y = clamp(was + dw[i] / den, S.scale[0], S.scale[1]);
    if (ok && !air && Math.abs((leg.scale.y - was) * ud.paw.position.y) > 0.02) { // a long leg moves its paw along the ground too: read the ground where the paw is now, up to twice more
      for (let again = 0; again < 2; again++) {
        _l.compose(leg.position, q, leg.scale);
        _p.copy(ud.paw.position).applyMatrix4(_l).applyMatrix4(_m);
        const more = clamp(ground.y(_p.x, _p.z) + rel + (k * h) / n11 - _p.y, -S.long * k, S.short * k);
        if (Math.abs(more) < 0.004) break;
        leg.scale.y = clamp(leg.scale.y + more / den, S.scale[0], S.scale[1]);
        dw[i] += more;
      }
    }
  }
}
