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
import { giveLeg, giveLift } from './landgive.js';
import { rnd, seedOf } from './idlelife.js';
import { SALTS } from './salts.js';
import { turnHeadInPlace, primeHeadMid } from './turn.js';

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
// THE THREE KINDS (round 2): the jump's own rise and reach pick one (game/jumpclock.js jumpKind; the
// clock keeps it as cat.userData.jumpClock.kind); a plain pounce and a short level hop keep AIR and LAND.
// Each overrides only the channels it changes. Look only: the arcs and their timing are the game's.
/** @template {object} A @template {object} B @param {A} K @param {B} o @returns {Readonly<Omit<A, keyof B> & B>} */
const over = (K, o) => Object.freeze({ ...K, ...o });
// UP ONTO A LEDGE OR PERCH: steep, the body nearly upright off the hind legs' push; the forelegs reach UP,
// then hook down over the edge; the hind legs tuck up after. The landing is on the forelegs at the edge, the
// hind legs brought up under, the rump still low: no deep give.
export const HIGH = Object.freeze({
  air: over(AIR, {
    pitch: [[0, 0.4], [0.15, 0.6], [0.3, 0.6], [0.5, 0.45], [0.75, 0.18], [0.9, 0.04], [1, 0.02]],
    dy: [[0, 0.02], [0.3, 0.02], [0.7, 0.02], [1, 0.005]],
    sz: [[0, 1.06], [0.35, 1.06], [0.7, 0.97], [1, 0.97]],
    foreSwing: [[0, 0.5], [0.2, 1.3], [0.45, 1.75], [0.7, 1.2], [0.88, 0.75], [1, 0.45]],
    foreBend: [[0, 0.85], [0.15, 0.45], [0.35, 0.08], [0.6, 0.05], [0.8, 0.5], [0.92, 0.35], [1, 0.1]],
    hindSwing: [[0, -0.75], [0.2, -0.75], [0.4, -0.55], [0.6, -0.15], [0.8, 0.3], [1, 0.35]],
    hindBend: [[0, 0], [0.25, 0.05], [0.45, 0.4], [0.65, 0.85], [0.85, 0.95], [1, 0.85]],
    hindLen: [[0, 1], [0.25, 1.06], [0.45, 1], [1, 1]],
    headTip: [[0, -0.3], [0.4, -0.18], [0.8, 0.04], [1, 0.08]],
    tailX: [[0, 0.35], [0.4, 0.2], [0.7, -0.1], [1, -0.3]],
    tailWave: [[0, 0.5], [0.5, 0.2], [1, -0.3]],
  }),
  land: over(LAND, {
    pitch: [[0, 0.1], [0.4, 0.04], [1, 0]],
    dy: [[0, -0.01], [0.4, -0.025], [1, -0.005]],
    sy: [[0, 0.98], [0.4, 0.95], [1, 0.99]],
    sz: [[0, 0.97], [0.5, 0.99], [1, 1]],
    foreSwing: [[0, 0.15], [0.5, 0.05], [1, 0]],
    hindSwing: [[0, 0.45], [0.4, 0.25], [1, 0]],
    hindBend: [[0, 0.9], [0.4, 0.5], [1, 0]],
    headTip: [[0, 0.05], [1, 0]],
    tailX: [[0, -0.3], [0.5, -0.2], [1, 0]],
    tailWave: [[0, -0.3], [0.6, 0], [1, 0]],
  }),
});
// ACROSS A GAP: flatter (a leap's whole-cat pitch is traversallive.js LEAP_PITCH's, so the body's own stays
// small), at full stretch for longest, the forelegs out to the far side, the hind legs straight back and
// tucked late; a running landing, the hind legs passing close behind the forelegs.
export const LONG = Object.freeze({
  air: over(AIR, {
    pitch: [[0, 0.12], [0.3, 0.06], [0.6, 0], [0.85, 0.02], [1, 0.05]],
    dy: [[0, 0.01], [0.3, 0.02], [0.7, 0.02], [1, 0.04]],
    sz: [[0, 1.08], [0.2, 1.12], [0.6, 1.1], [0.85, 0.98], [1, 0.97]],
    foreSwing: [[0, 0.3], [0.15, 0.9], [0.3, 1.25], [0.6, 1.2], [0.85, 0.8], [1, 0.65]],
    foreBend: [[0, 0.9], [0.12, 0.6], [0.25, 0.05], [1, 0]],
    hindSwing: [[0, -0.9], [0.15, -1.1], [0.45, -1.15], [0.65, -0.9], [0.82, -0.2], [0.93, 0.15], [1, 0.2]],
    hindBend: [[0, 0], [0.55, 0.05], [0.75, 0.5], [0.9, 0.85], [1, 0.7]],
    hindLen: [[0, 1], [0.15, 1.06], [0.5, 1.05], [0.7, 1], [1, 1]],
    headTip: [[0, -0.05], [0.6, 0], [0.85, 0.1], [1, 0.12]],
    tailX: [[0, 0.1], [0.5, 0], [0.8, -0.2], [1, -0.35]],
    tailWave: [[0, 0.2], [0.5, 0], [0.85, -0.3], [1, -0.4]],
  }),
  land: over(LAND, {
    pitch: [[0, -0.1], [0.25, -0.08], [0.55, -0.02], [1, 0]],
    dy: [[0, -0.015], [0.25, -0.04], [0.55, -0.025], [1, -0.005]],
    sy: [[0, 0.97], [0.3, 0.92], [0.6, 0.97], [1, 0.995]],
    sz: [[0, 1.02], [0.3, 1.03], [1, 1]],
    foreSwing: [[0, 0.15], [0.3, 0.05], [1, 0]],
    hindSwing: [[0, 0.35], [0.3, 0.12], [0.6, -0.05], [1, 0]],
    hindBend: [[0, 0.7], [0.3, 0.35], [0.6, 0.05], [1, 0]],
  }),
});
// DOWN: no push; it leans out nose-down and the forelegs reach down early, straight; the hind legs stay back,
// the tail up high to balance the dropping front. The landing gives the most: the chest nearly down, then a settle.
export const DROP = Object.freeze({
  air: over(AIR, {
    pitch: [[0, -0.12], [0.2, -0.3], [0.5, -0.42], [0.8, -0.4], [1, -0.28]],
    dy: [[0, 0], [0.6, 0.02], [1, 0.07]],
    sy: [[0, 0.98], [1, 1]],
    sz: [[0, 1.02], [0.4, 1.05], [1, 1.02]],
    foreSwing: [[0, 0.45], [0.15, 0.55], [0.5, 0.45], [0.85, 0.38], [1, 0.4]],
    foreBend: [[0, 0.3], [0.12, 0], [1, 0]],
    hindSwing: [[0, -0.3], [0.3, -0.45], [0.7, -0.4], [1, -0.3]],
    hindBend: [[0, 0.1], [0.4, 0.3], [1, 0.35]],
    hindLen: [[0, 1], [1, 1]],
    headTip: [[0, 0.1], [0.5, 0.2], [1, 0.2]],
    tailX: [[0, -0.4], [0.4, -0.75], [1, -0.85]],
    tailWave: [[0, -0.3], [0.5, -0.6], [1, -0.6]],
  }),
  land: over(LAND, {
    pitch: [[0, -0.32], [0.3, -0.2], [0.65, -0.05], [1, 0]],
    dy: [[0, -0.03], [0.3, -0.085], [0.65, -0.06], [1, -0.01]],
    sy: [[0, 0.95], [0.35, 0.86], [0.7, 0.93], [1, 0.99]],
    sz: [[0, 1], [0.35, 1.04], [1, 1]],
    foreSwing: [[0, 0.15], [0.35, 0.1], [0.7, 0.02], [1, 0]],
    hindSwing: [[0, -0.1], [0.3, 0.12], [0.7, 0.04], [1, 0]],
    hindBend: [[0, 0.5], [0.3, 0.75], [0.65, 0.2], [1, 0]],
    headTip: [[0, 0.2], [0.4, 0.08], [1, 0]],
    tailX: [[0, -0.8], [0.5, -0.5], [1, 0]],
    tailWave: [[0, -0.6], [0.6, -0.1], [1, 0]],
  }),
});
/** @param {string | undefined} kind */
const KIND = (kind) => (kind === 'high' ? HIGH : kind === 'long' ? LONG : kind === 'drop' ? DROP : null);
// A tail link's share of tailWave (root to tip), and the steering sway (rad) and its rate.
export const TAIL_WAVE = Object.freeze([0, 0.08, 0.12, 0.14, 0.14]);
export const TAIL_STEER = Object.freeze({ amp: 0.06, rate: 3.2 });
// The chest's reach above and forward of the body centre: the head rides it (the landing's dip and pitch).
const CHEST = Object.freeze({ up: 0.12, fwd: 0.28 });

// The curve's value at x: cubic Hermite through the keys, the slopes from the neighbours, held
// between each pair of keys (no overshoot: a hind leg eased past 1 to 0.99 would read as a crouch).
/** @param {number[][]} keys @param {number} x */
export function at(keys, x) {
  const n = keys.length;
  if (x <= keys[0][0]) return keys[0][1];
  if (x >= keys[n - 1][0]) return keys[n - 1][1];
  let i = 0;
  while (x > keys[i + 1][0]) i++;
  const [x0, y0] = keys[i], [x1, y1] = keys[i + 1], h = x1 - x0;
  const slope = (/** @type {number} */ j) => (j <= 0 || j >= n - 1 ? 0 : (keys[j + 1][1] - keys[j - 1][1]) / (keys[j + 1][0] - keys[j - 1][0]));
  const m0 = slope(i) * h, m1 = slope(i + 1) * h, s = (x - x0) / h, s2 = s * s, s3 = s2 * s;
  const y = (2 * s3 - 3 * s2 + 1) * y0 + (s3 - 2 * s2 + s) * m0 + (-2 * s3 + 3 * s2) * y1 + (s3 - s2) * m1;
  return Math.min(Math.max(y, Math.min(y0, y1)), Math.max(y0, y1));
}

/** @param {number} x */
const clamp01 = (x) => (x > 1 ? 1 : x < 0 ? 0 : x);
// A landing's curve at x, its swing from where it comes to rest (its last key) scaled by DEPTH (landStep's depth).
// FADE (her own landing, which runs on into the walk): the curve's own small rest offset (the body 1 cm low, 1% squashed)
// fades out by the end, so the landing ends exactly standing (S: 1 for a scale, else 0) instead of stepping to it.
let DEPTH = 1, FADE = 0;
/** @param {number[][]} keys @param {number} x */
const atDeep = (keys, x) => {
  const r = keys[keys.length - 1][1], S = r > 0.5 ? 1 : 0, o = FADE ? S : r;
  return o + (at(keys, x) - (r - S) * x * FADE - o) * DEPTH;
};

// Pose `cat` in 'pounce' (u through the air) or 'land' (u through the landing beat). `c` is the tail's
// resting curl in this state (animator.js TAIL_CURL_BY_STATE), already laid by resetTail.
/** @param {import('three').Object3D} cat @param {string} state @param {number | undefined} u @param {number} t @param {boolean} reducedMotion @param {number} c */
export function poseJump(cat, state, u, t, reducedMotion, c) {
  const { body, head, tail, tailPivots, legs } = cat.userData.parts;
  const base = cat.userData.base;
  const [bsx, bsy, bsz] = base.bodyScale, [hx, hy, hz] = base.headPos;
  const air = state === 'pounce', clock = cat.userData.jumpClock, kind = KIND(clock?.kind);
  const K = /** @type {Record<string, number[][]> & { rest: number }} */ (/** @type {unknown} */ (air ? (kind?.air ?? AIR) : (kind?.land ?? LAND)));
  const k = clamp01(typeof u === 'number' && u === u ? u : K.rest);
  // Landing round 1: her own landing's depth, from how far she fell (landStep); a partner's or a kit's lands as deep as ever.
  const own = !air && !!clock && clock.T > 0;
  DEPTH = own ? clock.depth : 1; FADE = own ? 1 : 0;
  const ev = air ? at : atDeep;
  const p = ev(K.pitch, k), dy = ev(K.dy, k), sy = ev(K.sy, k), sz = ev(K.sz, k);
  const sx = air ? 1 : 1 + (1 - sy) * 0.6; // the landing widens as it gives
  body.position.y = base.bodyY + dy;
  body.scale.set(bsx * sx, bsy * sy, bsz * sz);
  body.rotation.x = p;
  const kh = own ? clamp01(k / LANDING.hind) : k; // her own landing's hind legs come down early in its span, then give
  const fore = ev(K.foreSwing, k), hind = ev(K.hindSwing, kh);
  const foreBend = air ? ev(K.foreBend, k) : 0, hindBend = ev(K.hindBend, kh);
  if (air) {
    // In the air the hips ride the pitched, stretched body (in the landing it barely pitches, and the
    // long-leg fit keeps the paws on the ground about the built hips).
    const cp = Math.cos(p), sp = Math.sin(p), cy = base.bodyY + dy, len = ev(K.hindLen, k);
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
    head.position.set(hx, cy + ry * cp - rz * sp + ev(K.headDY, k), ry * sp + rz * cp + ev(K.headDZ, k));
  } else {
    for (let i = 0; i < 4; i++) {
      legs[i].rotation.x = i < 2 ? fore : hind;
      legs[i].userData.bend = i < 2 ? foreBend : hindBend;
    }
    // the head goes down with the chest (the body's drop, its squash and its nose-down pitch there), but held: less far,
    // and kept near level (LANDING.head, .tip), so it does not bob or nod as the legs give
    head.position.set(hx, hy + LANDING.head * (dy - (1 - sy) * CHEST.up + Math.sin(p) * CHEST.fwd), hz);
  }
  head.rotation.x = ev(K.headTip, k) * (air ? 1 : LANDING.tip);
  // The landing's resting curl comes in as it settles: off the straight tail of the air at its touchdown.
  const curl = air ? 0 : c * (1 - k);
  tail.rotation.x = (air ? 0 : base.tailRotX * k) + ev(K.tailX, k) + c - curl;
  const wave = ev(K.tailWave, k);
  const steer = reducedMotion ? 0 : TAIL_STEER.amp;
  for (let i = 0; i < tailPivots.length; i++) {
    tailPivots[i].rotation.x += curl + wave * (TAIL_WAVE[i] ?? TAIL_WAVE[TAIL_WAVE.length - 1]);
    tailPivots[i].rotation.y = steer * Math.sin(t * TAIL_STEER.rate - i * 0.6);
  }
}

// THE KIND OF A JUMP (round 2), for game/jumpclock.js. A rise or fall of at least `rise` m, steep enough (at
// least `steep` of the reach), is a jump up or down; a level reach of at least `long` m is a long jump;
// anything else keeps the plain pounce's poses ('').
export const JUMP_KIND = Object.freeze({ rise: 0.3, steep: 0.4, long: 1.2 });
/** 'high', 'long', 'drop' or '' for a jump rising `rise` m (negative: falling) over `dist` m. @param {number} rise @param {number} dist */
export function jumpKind(rise, dist) {
  const up = rise >= JUMP_KIND.rise, down = -rise >= JUMP_KIND.rise, steep = Math.abs(rise) >= JUMP_KIND.steep * dist;
  if ((up || down) && (steep || !(dist >= JUMP_KIND.long))) return up ? 'high' : 'drop';
  return dist >= JUMP_KIND.long ? 'long' : '';
}
// A traversal hop (traversal.js: leap, climb, drop) by its own kind; a leap is a long jump unless it is steep.
/** @param {{ kind: string, dy: number, dist: number }} hop */
export const hopKind = (hop) => (hop.kind === 'climb' ? 'high' : hop.kind === 'drop' ? 'drop' : jumpKind(hop.dy, hop.dist) || 'long');
// A perch climb or hop down drawn as a jump (climbarc.js: dy is from - to).
/** @param {{ dx: number, dy: number, dz: number } | null | undefined} arc */
export const arcKind = (arc) => (arc ? jumpKind(-arc.dy, Math.hypot(arc.dx, arc.dz)) : '');

// A PARTNER'S JUMP (co-walk, remote and couch cats: remotecats.js through game/jumpclock.js partnerJump). The
// wire says 'pounce' and maybe 'land', never how far through, so the clock runs from when the pose began.
// `rise` is the change in her sent height then (a perch climb, a hop down). A pounce the wire leaves for a
// standing pose lands first (STANDS), as her own cat does. `lifts`: her height on the wire leaves the hop out
// (a remote cat; the couch's cat two sends its own), so `lift` draws one; under reduced motion it stays down
// and holds the reach. Leaves `drawn` and `lift` on the clock; returns the progress to pose with.
export const PARTNER_JUMP = Object.freeze({ air: 0.3, land: 0.12, hop: 0.35 });
const STANDS = /^(follow|perch|stalk|requestPet|groom|sniff)$/;
/** @param {{ pose: string, len: number, el: number, kind: string, drawn: string, lift: number }} clock @param {string} pose @param {number} dt @param {number} rise @param {boolean} lifts @param {boolean} reducedMotion @returns {number | undefined} */
export function partnerStep(clock, pose, dt, rise, lifts, reducedMotion) {
  const step = dt > 0 ? dt : 0;
  clock.lift = 0;
  const beat = STANDS.test(pose) && (clock.pose === 'pounce' || (clock.pose === 'land' && clock.el + step < clock.len));
  const drawn = (clock.drawn = beat ? 'land' : pose);
  if (drawn !== 'pounce' && drawn !== 'land') { clock.pose = ''; clock.kind = ''; return undefined; }
  if (clock.pose !== drawn) {
    if (drawn === 'pounce') clock.kind = jumpKind(rise, 0);
    clock.pose = drawn; clock.el = 0; clock.len = drawn === 'pounce' ? PARTNER_JUMP.air : PARTNER_JUMP.land;
  } else clock.el += step;
  const u = Math.min(1, clock.el / clock.len);
  if (drawn === 'pounce' && lifts && reducedMotion) return undefined;
  if (drawn === 'pounce' && lifts) clock.lift = PARTNER_JUMP.hop * 4 * u * (1 - u);
  return u;
}

// THE LANDING FROM A DROP (cat landing round 1, 2026-12-07). The forelegs reach and touch first (the air's last
// frames and LAND's first), then the body takes the load: the elbows and hocks bend (cat/landgive.js) as the shoulders
// and hips come down, the spine shortens a little, the head comes down less and stays near level, and the cat
// recovers into whatever it does next. LOOK ONLY: the landing beat (s.landTime 0.12 s, a hop's land phase), the
// controls and the physics are as before; the give runs on for a moment AFTER the beat, laid over the walk or the
// stand (landGive), so the player moves on at once and the cat recovers as it goes.
//   * How far she fell (landStep): a pounce's highest hop (player.hopY), a perch climb's or a traversal hop's arc
//     from its top down to where it lands (fallOf).
//   * The depth (landDepth): `deep` at most, nearly 1 for a Spring Paws pounce (0.9 m: the depth round 1's landing
//     was drawn at); a tiny step barely shows (`min`, also the flat reduced-motion pounce's). Reduced motion keeps
//     `rm` of it (a minimal give).
//   * The span (landSpan): the whole landing, touchdown to recovered, `span` + `per` x depth seconds. The beat draws
//     its first part ('land' at span progress), landGive the rest over 'follow'. A new jump, or any other pose, ends it.
// head / tip: how much of the chest's drop the head follows, and of the landing's nod it keeps. hind: by this share
// of the span the hind paws are down (a cat's hind paws land a beat after its forepaws, then the hocks give).
export const LANDING = Object.freeze({ fall: 0.55, deep: 1.25, rm: 0.35, min: 0.1, span: 0.14, per: 0.2, head: 0.8, tip: 0.35, hind: 0.25 });

/** The height (m) from the top of an arc to where it lands: y = D (1 - s) + 4 apex s (1 - s) above the landing, D how far above it the arc starts. @param {number} D @param {number} apex */
export function fallOf(D, apex) {
  const a = apex > 0 ? apex : 0, d = D === D ? D : 0;
  const s = a > 0 ? clamp01((4 * a - d) / (8 * a)) : 0;
  return Math.max(0, (1 - s) * (d + 4 * a * s));
}
/** A traversal hop's fall (traversal.js: dy = y1 - y0, its own apex). @param {{ dy: number, apex?: number }} hop */
export const hopFall = (hop) => fallOf(-hop.dy, hop.apex ?? 0);
/** A perch climb's or hop down's (climbarc.js: dy = from - to). @param {{ dy: number, apex: number } | null | undefined} arc */
export const arcFall = (arc) => (arc ? fallOf(arc.dy, arc.apex) : 0);
/** @param {number} fall @param {boolean} reducedMotion */
export const landDepth = (fall, reducedMotion) => Math.max(LANDING.min, LANDING.deep * (1 - Math.exp(-Math.max(0, fall || 0) / LANDING.fall)) * (reducedMotion ? LANDING.rm : 1));
/** @param {number} depth */
export const landSpan = (depth) => LANDING.span + LANDING.per * depth;

// Her own landing's clock (game/jumpclock.js, every frame, before the pose's own): the fall through the air, then at
// touchdown the depth and span, and the time since (tau) through the beat and on into 'follow' until the span is over.
// Returns the landing's progress over its span in 'land', else undefined. Writes only the clock.
/** @param {{ pose: string, kind: string, fall: number, tau: number, T: number, depth: number, lk: string, k0: number }} clock @param {{ climbT?: number, reducedMotion?: boolean, traversal?: { pose?: string | null, hop?: { dy: number, apex?: number } | null } | null }} s @param {string} pose @param {number} dt @param {{ hopY?: number, climbArc?: { dx: number, dy: number, dz: number, apex?: number } | null }} [player] */
export function landStep(clock, s, pose, dt, player) {
  const step = dt > 0 ? dt : 0;
  if (pose === 'pounce') {
    if (clock.pose !== 'pounce') clock.fall = 0;
    const hop = s.traversal?.pose === 'pounce' ? s.traversal.hop : null, arc = player?.climbArc;
    const f = hop ? hopFall(hop) : (s.climbT ?? 0) > 0 ? (arc ? fallOf(arc.dy, arc.apex ?? 0) : 0) : (player?.hopY ?? 0);
    clock.fall = Math.max(clock.fall, f || 0);
    clock.tau = -1;
    return undefined;
  }
  if (pose === 'land') {
    if (clock.pose !== 'land') {
      clock.depth = landDepth(clock.fall, !!s.reducedMotion);
      clock.T = landSpan(clock.depth); clock.tau = 0; clock.lk = clock.kind; clock.fall = 0;
    } else clock.tau += step;
    return Math.min(1, clock.tau / clock.T);
  }
  if (clock.pose === 'land') clock.k0 = clock.tau / clock.T; // where the beat left off (the tail's curl eases on from there)
  clock.tau = pose === 'follow' && clock.tau >= 0 && clock.tau + step < clock.T ? clock.tau + step : -1;
  return undefined;
}

// THE GIVE, every frame of a landing (animator.js, after the stride): in the beat ('land') the body is poseJump's;
// after it ('follow', walking or standing) the landing's swing from standing at the same progress is laid over the
// pose (body, head, legs' swing, tail), so the two meet without a jump. Then each planted leg bends (landgive.js) by
// the drop of the body at its hip, and its hip comes down as far, so its paw stays where it was. Leaves
// userData.landRide for the animator (the tail root rides the lowered body). Her own cat only (a clock with a span),
// cats with folds; nothing once the span is over.
// A landing curve's swing from standing at x, at DEPTH.
/** @param {number[][]} keys @param {number} x */
const swingOf = (keys, x) => atDeep(keys, x) - (keys[keys.length - 1][1] > 0.5 ? 1 : 0);
/** @param {import('three').Object3D} cat @param {string} state @param {boolean} reducedMotion */
export function landGive(cat, state, reducedMotion) {
  const ud = cat.userData, clock = ud.jumpClock, legs = ud.parts.legs;
  ud.landRide = false;
  const land = state === 'land';
  if (!clock || !(clock.T > 0) || !(clock.tau >= 0) || (!land && state !== 'follow') || !legs[0].userData.stride) return;
  const k = clock.tau / clock.T;
  if (!(k < 1)) return;
  const { body, head, tail, tailPivots } = ud.parts, base = ud.base, K = KIND(clock.lk)?.land ?? LAND, dv = (/** @type {number[][]} */ keys) => swingOf(keys, k);
  DEPTH = clock.depth; FADE = 1;
  let p = body.rotation.x, dy = body.position.y - base.bodyY, sy = body.scale.y / base.bodyScale[1];
  if (!land) {
    p = dv(K.pitch); dy = dv(K.dy); sy = 1 + dv(K.sy);
    body.position.y += dy; body.rotation.x += p;
    body.scale.x *= 1 + (1 - sy) * 0.6; body.scale.y *= sy; body.scale.z *= 1 + dv(K.sz);
    head.position.y += LANDING.head * (dy - (1 - sy) * CHEST.up + Math.sin(p) * CHEST.fwd);
    head.rotation.x += dv(K.headTip) * LANDING.tip;
    for (let i = 0; i < 4; i++) legs[i].rotation.x += i < 2 ? dv(K.foreSwing) : swingOf(K.hindSwing, clamp01(k / LANDING.hind));
    if (!reducedMotion) {
      const c = base.tailCurl ?? 0, wave = dv(K.tailWave);
      // the landing's tail root, from where the beat left it (its curl easing out over what is left of the span)
      tail.rotation.x += (k - 1) * base.tailRotX + c * k * (1 - k) / (1 - Math.min(clock.k0, 0.95)) + dv(K.tailX);
      for (let i = 0; i < tailPivots.length; i++) tailPivots[i].rotation.x += c * (1 - k) + wave * (TAIL_WAVE[i] ?? TAIL_WAVE[TAIL_WAVE.length - 1]);
    }
    ud.landRide = true;
  }
  const bend = swingOf(K.hindBend, clamp01(k / LANDING.hind));
  for (let i = 0; i < 4; i++) {
    const leg = legs[i], lu = leg.userData, hind = i >= 2;
    if (lu.fold !== 'stand' || !lu.stride || !lu.folds) continue;
    // this end of the body's drop: its own drop, its squash about the centre, and the pitch at its hip
    const drop = -(dy + ((lu.hipY0 ?? leg.position.y) - base.bodyY) * (sy - 1) - (lu.hipZ ?? leg.position.z) * Math.sin(p));
    const lift = giveLift(leg, hind), g = clamp01(drop / lift);
    const w = hind && !land ? Math.max(lu.stride.w || 0, clamp01(bend)) : lu.stride.w || 0;
    if (!(g > 0) && w === lu.stride.w) continue;
    leg.position.y -= g * lift;
    giveLeg(leg, hind, g, w);
  }
}

// THE LOOK OVER THE EDGE (cat motion round 3, look only). Before a drop from a roof (>= 0.6 m),
// her head dips and slides out, one fore paw lifts and tests the air with a small wave, the tail
// lowers, all during the crouch phase. The look is seeded and time-gated; reduced motion skips it.
export const EDGE = Object.freeze({
  headTip: [[0, 0], [1, -0.3]],
  headOut: [[0, 0], [1, 0.04]],
  pawLift: [[0, 0], [0.5, 0.04], [1, 0]],
  pawSwing: [[0, 0], [1, 0.6]],
  pawWave: [[0, 0], [0.3, 0.05], [0.7, -0.05], [1, 0]],
  tailLower: [[0, 0], [1, -0.15]],
});

/** On a crouch's first frame (traversalrun.js), decide whether this drop shows the look: half her drops of 0.6 m or more, seeded, at most once in 150 s. @param {import('three').Object3D} cat @param {{ kind?: string, dy: number, apex?: number }} hop @param {number} t @param {boolean} reducedMotion */
export function pickLookOverEdge(cat, hop, t, reducedMotion) {
  const ud = cat.userData;
  ud.lookOverEdgeShow = false;
  if (reducedMotion || hop.kind !== 'drop' || !ud.walkOf || ud.breed === 'hagrid' || hopFall(hop) < 0.6) return;
  const seed = (ud.idleSeed ??= seedOf(cat));
  const dropCount = (ud.lookOverEdgeDropCount ?? 0) + 1;
  ud.lookOverEdgeDropCount = dropCount;
  if (rnd(seed, SALTS.lookOverEdge, (dropCount - 1) * 2) >= 0.5 || t - (ud.lookOverEdgeLastTime ?? -Infinity) < 150) return;
  ud.lookOverEdgeShow = true;
  ud.lookOverEdgeLastTime = t;
}

/** Animate the look over edge during crouch (option A: 0.12s). @param {import('three').Object3D} cat @param {number} tau @param {boolean} reducedMotion */
export function lookOverEdge(cat, tau, reducedMotion) {
  const ud = cat.userData, parts = ud.parts;
  if (reducedMotion || !ud.lookOverEdgeShow) return;
  if (!parts?.legs?.[0]?.userData.folds) return;
  const env = Math.sin(Math.PI * tau);
  const headTip = -0.3 * env;
  const headOut = 0.04 * env;
  primeHeadMid(cat, parts.head);
  turnHeadInPlace(cat, parts.head, headTip, 0, 0);
  parts.head.position.z += headOut;
  const leg = parts.legs[0];
  leg.position.y += at(EDGE.pawLift, tau);
  const swing = at(EDGE.pawSwing, tau), wave = at(EDGE.pawWave, tau);
  leg.rotation.x -= swing + wave * 0.1 * Math.sin(2 * Math.PI * 2 * tau);
  parts.tail.rotation.x += at(EDGE.tailLower, tau);
}
