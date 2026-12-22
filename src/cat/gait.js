// THE WALK AND THE TROT (cat walk and trot, round 1; 2026-12-07). Look only:
// a walking cat's legs, the bob of her back and her paws' track, after
// animator.js walkGait has swung the legs the old way. walkGait's stride (its
// frequency and amplitude for a speed, so how fast and how far a paw goes) is
// retuned in round 2 (the planted paws, below), but not anything that a bump, a carried thing or a person reads
// (the body's x, z, turn and roll, the head): only the legs' timing, the
// body's height and the legs' sideways lean. Cats with folds, in a walking
// 'follow' (and the shake, which walks as she does), only: the stalk, the
// wade, the swim, the fights and Hagrid keep today's.
// The plan, and what waits for round 2: docs/superpowers/specs/2026-12-07-cat-gait-design.md.
//
// ELDER CAT WALK (2026-12-18, behind ?oldcat=1): An elder cat's walk is stiffer, with less knee bend,
// no walking bob, and no trotting — she keeps the four-beat walk at all speeds.

import { oldCatOn } from '../oldcatflag.js';
import { OLD } from './oldcat.js';
//
//  * The footfalls. A walking cat sets her feet down left hind, left fore,
//    right hind, right fore (a lateral sequence: walkGait's phases already
//    do this). Trotting, she moves them in diagonal pairs: left fore with
//    right hind. The hind legs' phase slides a quarter stride later as the
//    speed goes from `trotFrom` to `trotTo` (m/s; strays wander at 1.4, her
//    full pace is 3.5), so the walk turns into the trot without a jump.
//  * The stride's clock. walkGait swings the legs on t x freq(speed): with
//    t the walk's clock (minutes, hours), the few frames in which she speeds
//    up or slows down spun the legs through hundreds of radians a frame, a
//    blur of legs every time she started or stopped. Here the phase runs on:
//    each frame it moves on by freq x dt. At a steady speed it is t x freq,
//    as before (its first frame, after a pause of more than `gap` s or when
//    the clock goes back, it starts from t x freq again).
//  * The back. A walking cat's back stays nearly level, highest as the front
//    legs pass under the shoulders (`walkBob`, m); a trotting cat's dips as
//    each diagonal pair takes her weight (`trotBob`, today's 2.8 cm bounce).
//  * The track. A cat sets her paws close under her midline: walking, each
//    leg leans in at the hip (`track`, rad: FL FR BL BR).
//  * The stop. Stopping, the legs settle from their last swing to standing
//    over `settle` s (they snapped there in one frame).
//  * The planted paws (round 2, items 1-2). A paw on the ground moves back at
//    the ground speed (it slid back at a third of it, so every cat skated),
//    and each leg spends longer on the ground than in the air: `duty`, the
//    share of the stride on the ground, is 0.65 walking and 0.5 trotting. The
//    stride's size comes from the speed: a swing of `amp` on a leg `leg` m long
//    carries the paw 2 x leg x sin(amp) in `duty` of a stride, so
//    freq = pi x duty x speed / (leg x sin amp). On the ground the paw's reach
//    runs back evenly; in the air the leg eases forward. Only the legs' phase
//    and swing move: the footstep sound's clock (avatar.js stepPhase) and the
//    body are not touched (the roll keeps walkGait's own clock).
// State: cat.userData.gaitClock = { t, ph, last[4] } (made on the first
// walking frame, reused). Allocates nothing after that.

export const GAIT = Object.freeze({
  trotFrom: 1.8, trotTo: 2.8, boundFrom: 2.8, boundTo: 3.5,
  walkBob: 0.008, trotBob: 0.028, boundBob: 0.045,
  boundPitch: 0.08,
  track: Object.freeze([0.1, 0.1, 0.08, 0.08]),
  gap: 0.25, settle: 0.18,
  duty: Object.freeze([0.65, 0.5]), leg: 0.35, ampMin: 0.2, ampRate: 0.32, ampMax: 0.6, minSpeed: 0.2,
  // kitten: shorter legs, higher bob, different track (splay)
  kitLeg: 0.175, kitTrotBob: 0.04, kitTrack: Object.freeze([-0.11, -0.11, -0.14, -0.14]),
});

// walkGait's phases (animator.js GAIT_PHASE), FL FR BL BR: the walk's lateral sequence
const WALK_PHASE = [0, Math.PI, Math.PI * 0.5, Math.PI * 1.5];
/** @param {number} x */
const smooth = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));

// How far the walk has turned into a trot at this speed, 0 .. 1.
/** @param {number} speed @param {boolean} [isElder] */
export function trotShare(speed, isElder) {
  if (isElder) return 0;
  return smooth((speed - GAIT.trotFrom) / (GAIT.trotTo - GAIT.trotFrom));
}

// How far the trot has turned into a bound at this speed, 0 .. 1.
/** @param {number} speed @param {boolean} [isElder] */
export function boundShare(speed, isElder) {
  if (isElder) return 0;
  return smooth((speed - GAIT.boundFrom) / (GAIT.boundTo - GAIT.boundFrom));
}

// The planted-paw stride at a ground speed (m/s): swing amplitude (rad), frequency (rad/s), share of the stride on the ground.
// For a kitten, pass the cat as the first parameter; for paw prints, pass undefined or null.
const _stride = { amp: 0, duty: 0, freq: 0 };
/** @param {import('three').Object3D | number | undefined} catOrSpeed @param {number | boolean} [speedOrIsElder] @returns {{ amp: number, duty: number, freq: number }} one reused object, valid until the next call: read it at once, never keep it */
export function strideFor(catOrSpeed, speedOrIsElder) {
  // Support both old and new calling conventions
  let s;
  let isElder = false;
  let leg = /** @type {number} */ (GAIT.leg);
  if (typeof catOrSpeed === 'number') {
    s = catOrSpeed;
    isElder = typeof speedOrIsElder === 'boolean' ? speedOrIsElder : false;
  } else if (catOrSpeed && typeof catOrSpeed === 'object' && catOrSpeed.userData?.kitten) {
    s = typeof speedOrIsElder === 'number' ? speedOrIsElder : 0;
    isElder = typeof speedOrIsElder === 'boolean' ? speedOrIsElder : false;
    leg = /** @type {number} */ (GAIT.kitLeg);
  } else {
    s = typeof speedOrIsElder === 'number' ? speedOrIsElder : 0;
    isElder = typeof speedOrIsElder === 'boolean' ? speedOrIsElder : false;
  }
  const duty = GAIT.duty[0] + (GAIT.duty[1] - GAIT.duty[0]) * trotShare(s, isElder);
  const amp = Math.min(GAIT.ampMax, GAIT.ampMin + s * GAIT.ampRate);
  _stride.amp = amp;
  _stride.duty = duty;
  _stride.freq = (Math.PI * duty * Math.max(s, GAIT.minSpeed)) / (leg * Math.sin(amp));
  return _stride;
}

// A leg at stride phase c: out[0] the sine of its angle from the hip (-1 behind .. 1 ahead), out[1] the phase
// the stride bend reads (cos > 0 while the leg travels forward). In the air the leg eases forward, centred on c = 0;
// on the ground its paw runs back evenly, centred on c = pi. out[2]: 1 while the leg is on the ground (cat/planted.js holds its paw there).
/** @param {number} c @param {number} duty @param {number[]} out */
function legPose(c, duty, out) {
  const h = Math.PI * (1 - duty), full = 2 * Math.PI;
  c = ((((c + h) % full) + full) % full) - h;
  if (c <= h) { const u = (c + h) / (2 * h); out[0] = -Math.cos(Math.PI * u); out[1] = Math.PI * (u - 0.5); out[2] = 0; } else { const w = (c - h) / (full - 2 * h); out[0] = 1 - 2 * w; out[1] = Math.PI * (w + 0.5); out[2] = 1; }
}
const _pose = [0, 0, 0];

// The back's height over its standing height at stride phase `ph` (radians, FL's).
// Optional cat parameter for kitten bob boost, or isElder boolean for elder cats (no bob).
/** @param {number} ph @param {number} trot @param {import('three').Object3D | boolean} [catOrIsElder] @param {number} [bound] */
export function gaitBob(ph, trot, catOrIsElder, bound = 0) {
  const isElder = typeof catOrIsElder === 'boolean' ? catOrIsElder : false;
  if (isElder) return 0;
  const s = Math.abs(Math.sin(ph));
  const trotBob = (catOrIsElder && typeof catOrIsElder === 'object' && catOrIsElder.userData?.kitten) ? GAIT.kitTrotBob : GAIT.trotBob;
  const effectiveTrotBob = (1 - bound) * trotBob + bound * GAIT.boundBob;
  return (1 - trot) * GAIT.walkBob * (1 - s) + trot * effectiveTrotBob * s;
}

// The body's pitch (nose-down rotation) while bounding at stride phase `ph`.
// The pitch rocks with the stride as the spine flexes and extends.
/** @param {number} ph @param {number} bound */
export function gaitPitch(ph, bound) {
  if (bound <= 0) return 0;
  return Math.sin(ph) * GAIT.boundPitch * bound;
}

// The legs, swung on the running clock at the planted-paw stride for `speed`
// (userData.gaitAmp its amplitude), the hind legs `trot` of a quarter stride
// later, and leaned in. Returns the stride's phase (FL's, radians).
/** @param {import('three').Object3D} cat @param {number} t @param {number} speed @param {number} trot */
export function walkTrot(cat, t, speed, trot) {
  const isElder = cat.userData.elder === true && oldCatOn();
  const { amp, duty, freq } = strideFor(cat, speed);
  const legs = cat.userData.parts.legs;
  const g = (cat.userData.gaitClock ??= { t: NaN, ph: 0, last: [0, 0, 0, 0] });
  const dt = t - g.t;
  if (dt !== 0) g.ph = dt > 0 && dt < GAIT.gap ? g.ph + freq * dt : t * freq;
  g.t = t;
  const lag = trot * Math.PI * 0.5;
  const track = cat.userData.kitten ? GAIT.kitTrack : GAIT.track;
  for (let i = 0; i < 4; i++) {
    const leg = legs[i], ud = leg.userData;
    legPose(g.ph + WALK_PHASE[i] + (i > 1 ? lag : 0), duty, _pose);
    ud.gaitAmp = amp;
    ud.gait = _pose[1];
    ud.stance = _pose[2];
    leg.rotation.x = g.last[i] = Math.asin(_pose[0] * Math.sin(amp));
    leg.rotation.z = (ud.hipX < 0 ? 1 : -1) * track[i];
    if (isElder) ud.bendK = i < 2 ? OLD.bendForeLeg : OLD.bendHindLeg;
  }
  return g.ph;
}

// Standing in a 'follow' just after a walk: the legs ease from their last
// swing and lean to standing over GAIT.settle s. A no-op otherwise.
/** @param {import('three').Object3D} cat @param {number} t */
export function settleLegs(cat, t) {
  const g = cat.userData.gaitClock;
  const s = g ? (t - g.t) / GAIT.settle : 1;
  if (!(s > 0 && s < 1)) return;
  const k = 1 - smooth(s);
  const legs = cat.userData.parts.legs;
  for (let i = 0; i < 4; i++) {
    legs[i].rotation.x = g.last[i] * k;
    legs[i].rotation.z = (legs[i].userData.hipX < 0 ? 1 : -1) * GAIT.track[i] * k;
  }
}
