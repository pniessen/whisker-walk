// THE JUMP (cat jump round 1, 2026-12-07; docs/superpowers/specs/2026-12-07-cat-jump-design.md).
// The pounce was one held "superman" pose for its whole air window (stiff legs straight out front and
// back, a stretched body, a straight tail) and the landing one squash. A real cat's jump is a sequence:
// it leaves the ground nose-up with its hind legs straight out behind it (the push) and its forelegs
// folded up to the chest, reaches forward with the forelegs at the top, then gathers in the air: the
// hind legs swing forward and fold under the belly, the forelegs straighten and reach down for the
// ground, the body tips nose-down and the tail rises to balance it. It lands on the forelegs first, the
// hind paws coming down just behind them, and gives with the landing (the chest dips, then the rump)
// before it stands again. The head stays near level throughout, watching where it is going to land.
//
// LOOK ONLY. The arc, its timing and reach are player.js's (hopOffset) and game/interactactions.js's;
// this only poses the rig, given how far through the air window (`u`) or the landing beat (`v`) the
// cat is, 0 .. 1 (game/jumpclock.js works it out for the walk's own cat). A caller with no clock (the
// clan's kits, a co-walk cat) gets REST: the reach for the air, the settle for the landing.
//
// Cats with folds only (animator.js); Hagrid keeps his own pounce and landing. Loaded lazily, after
// start-up (game/jumpclock.js): until it is here the animator draws its old poses. No new triangles:
// the legs bend by the walk's own stride shape (stride.js, leg.userData.bend), the hips, head and
// tail root ride the pitched body. Allocates nothing.
//
// Each channel is a curve of [time, value] keys, eased between them (cubic, through the keys).
// Signs: body pitch + lifts the nose; a leg's swing + is forward; head tip + is nose-down; the tail
// root - lifts it, a tail link's + tips it down; bend 0 is the straight leg, 1 the stride's full bend.
export const AIR = Object.freeze({
  rest: 0.3,
  pitch: [[0, 0.3], [0.2, 0.24], [0.45, 0.05], [0.7, -0.12], [0.88, -0.18], [1, -0.1]],
  dy: [[0, 0], [0.3, 0.02], [0.7, 0.02], [1, 0.005]],
  sy: [[0, 0.95], [0.3, 0.96], [0.55, 0.99], [0.8, 1.01], [1, 1.01]],
  sz: [[0, 1.08], [0.3, 1.06], [0.55, 1], [0.8, 0.95], [1, 0.97]],
  foreSwing: [[0, 0.15], [0.15, 0.45], [0.35, 0.95], [0.55, 0.8], [0.8, 0.55], [1, 0.5]],
  foreBend: [[0, 1], [0.15, 0.9], [0.35, 0.3], [0.55, 0.05], [1, 0]],
  hindSwing: [[0, -0.85], [0.15, -0.9], [0.35, -0.8], [0.55, -0.4], [0.75, 0.1], [0.9, 0.25], [1, 0.2]],
  hindBend: [[0, 0], [0.2, 0.05], [0.4, 0.35], [0.6, 0.85], [0.8, 0.95], [1, 0.7]],
  hindLen: [[0, 1], [0.15, 1.06], [0.3, 1.04], [0.45, 1], [1, 1]],
  headDY: [[0, 0.02], [0.5, 0], [1, -0.01]],
  headDZ: [[0, -0.03], [0.5, -0.01], [1, 0]],
  headTip: [[0, -0.12], [0.4, 0], [0.75, 0.14], [1, 0.16]],
  tailX: [[0, 0.25], [0.3, 0.05], [0.55, -0.1], [0.8, -0.4], [1, -0.5]],
  tailWave: [[0, 0.6], [0.4, 0.1], [0.7, -0.5], [1, -0.6]],
});
export const LAND = Object.freeze({
  rest: 0.85,
  pitch: [[0, -0.12], [0.3, -0.1], [0.6, -0.03], [1, 0]],
  dy: [[0, -0.02], [0.3, -0.055], [0.6, -0.045], [1, -0.01]],
  sy: [[0, 0.97], [0.35, 0.9], [0.7, 0.95], [1, 0.99]],
  sz: [[0, 1], [0.35, 1.03], [1, 1]],
  foreSwing: [[0, 0.15], [0.35, 0.08], [0.7, 0.02], [1, 0]],
  hindSwing: [[0, 0.3], [0.35, 0.18], [0.7, 0.05], [1, 0]],
  hindBend: [[0, 0.8], [0.3, 0.45], [0.6, 0.1], [1, 0]],
  headTip: [[0, 0.15], [0.4, 0.05], [1, 0]],
  tailX: [[0, -0.5], [0.5, -0.4], [1, 0]],
  tailWave: [[0, -0.6], [0.6, 0], [1, 0]],
});
// A tail link's share of tailWave (root to tip), and the steering sway (rad) and its rate.
export const TAIL_WAVE = Object.freeze([0, 0.08, 0.12, 0.14, 0.14]);
export const TAIL_STEER = Object.freeze({ amp: 0.06, rate: 3.2 });
// The chest's reach above and forward of the body centre: the head rides it (the landing's dip and pitch).
const CHEST = Object.freeze({ up: 0.12, fwd: 0.28 });

// The curve's value at x: cubic Hermite through the keys, the slopes from the neighbours, held
// between each pair of keys (no overshoot: a hind leg eased past 1 to 0.99 would read as a crouch).
export function at(keys, x) {
  const n = keys.length;
  if (x <= keys[0][0]) return keys[0][1];
  if (x >= keys[n - 1][0]) return keys[n - 1][1];
  let i = 0;
  while (x > keys[i + 1][0]) i++;
  const [x0, y0] = keys[i], [x1, y1] = keys[i + 1], h = x1 - x0;
  const slope = (j) => (j <= 0 || j >= n - 1 ? 0 : (keys[j + 1][1] - keys[j - 1][1]) / (keys[j + 1][0] - keys[j - 1][0]));
  const m0 = slope(i) * h, m1 = slope(i + 1) * h, s = (x - x0) / h, s2 = s * s, s3 = s2 * s;
  const y = (2 * s3 - 3 * s2 + 1) * y0 + (s3 - 2 * s2 + s) * m0 + (-2 * s3 + 3 * s2) * y1 + (s3 - s2) * m1;
  return Math.min(Math.max(y, Math.min(y0, y1)), Math.max(y0, y1));
}

const clamp01 = (x) => (x > 1 ? 1 : x < 0 ? 0 : x);

// Pose `cat` in 'pounce' (u through the air) or 'land' (u through the landing beat). `c` is the tail's
// resting curl in this state (animator.js TAIL_CURL_BY_STATE), already laid by resetTail.
export function poseJump(cat, state, u, t, reducedMotion, c) {
  const { body, head, tail, tailPivots, legs } = cat.userData.parts;
  const base = cat.userData.base;
  const [bsx, bsy, bsz] = base.bodyScale, [hx, hy, hz] = base.headPos;
  const air = state === 'pounce';
  const K = air ? AIR : LAND;
  const k = clamp01(typeof u === 'number' && u === u ? u : K.rest);
  const p = at(K.pitch, k), dy = at(K.dy, k), sy = at(K.sy, k), sz = at(K.sz, k);
  const sx = air ? 1 : 1 + (1 - sy) * 0.6; // the landing widens as it gives
  body.position.y = base.bodyY + dy;
  body.scale.set(bsx * sx, bsy * sy, bsz * sz);
  body.rotation.x = p;
  const fore = at(K.foreSwing, k), hind = at(K.hindSwing, k);
  const foreBend = air ? at(AIR.foreBend, k) : 0, hindBend = at(K.hindBend, k);
  if (air) {
    // In the air the hips ride the pitched, stretched body (in the landing it barely pitches, and the
    // long-leg fit keeps the paws on the ground about the built hips).
    const cp = Math.cos(p), sp = Math.sin(p), cy = base.bodyY + dy, len = at(AIR.hindLen, k);
    for (let i = 0; i < 4; i++) {
      const leg = legs[i], ud = leg.userData;
      const ry = (ud.hipY0 - base.bodyY) * sy, rz = ud.hipZ * sz;
      leg.position.y = cy + ry * cp - rz * sp;
      leg.position.z = ry * sp + rz * cp;
      leg.rotation.x = i < 2 ? fore : hind;
      if (i >= 2) leg.scale.y = len;
      ud.bend = i < 2 ? foreBend : hindBend;
      ud.air = true; // its own length, off the ground (animator.js fitLongLegs)
    }
    const ry = (hy - base.bodyY) * sy, rz = hz * sz;
    head.position.set(hx, cy + ry * cp - rz * sp + at(AIR.headDY, k), ry * sp + rz * cp + at(AIR.headDZ, k));
  } else {
    for (let i = 0; i < 4; i++) {
      legs[i].rotation.x = i < 2 ? fore : hind;
      legs[i].userData.bend = i < 2 ? foreBend : hindBend;
    }
    // the head goes down with the chest: the body's drop, its squash and its nose-down pitch there
    head.position.set(hx, hy + dy - (1 - sy) * CHEST.up + Math.sin(p) * CHEST.fwd, hz);
  }
  head.rotation.x = at(K.headTip, k);
  // The landing's resting curl comes in as it settles: off the straight tail of the air at its touchdown.
  const curl = air ? 0 : c * (1 - k);
  tail.rotation.x = (air ? 0 : base.tailRotX * k) + at(K.tailX, k) + c - curl;
  const wave = at(K.tailWave, k);
  const steer = reducedMotion ? 0 : TAIL_STEER.amp;
  for (let i = 0; i < tailPivots.length; i++) {
    tailPivots[i].rotation.x += curl + wave * (TAIL_WAVE[i] ?? TAIL_WAVE[TAIL_WAVE.length - 1]);
    tailPivots[i].rotation.y = steer * Math.sin(t * TAIL_STEER.rate - i * 0.6);
  }
}
