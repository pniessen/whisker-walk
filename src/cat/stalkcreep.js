// THE STALKING CREEP (lifelike cat motion: stalking; 2026-12-09). Look only. A stalking cat (state 'stalk': hunts, sneaks,
// the stalk errand, a hop's crouch) used to be the walk with the body lowered. Here she creeps like a hunting cat:
//  * each paw goes forward slowly (the swing is the longer part of its stride, `duty` of it on the ground), eases off the
//    ground, hovers for a beat (`hold`) and sets down softly: a small pause before it takes her weight;
//  * the belly stays low and level (no bob), and the shoulder blades roll: the side of a forepaw that is lifting rises
//    a little (body roll, `roll` rad, half that in reduced motion);
//  * the head is held low and does not bob (animator.js writes it; the aim of headaim.js rides on it, now in the stalk);
//  * the ears prick forward (`ears`, the droop eased toward upright);
//  * stopped just before a pounce, the hindquarters wiggle: the hind paws take a few quick small steps and the rump
//    shakes (`wiggle`), after a short beat, for a moment (not in reduced motion).
// Speed, distance and the stride's size are the old stalk's (the amplitude is passed in: STALK_SWING times the rig's reach).
// Cats with folds only (Hagrid keeps today's pose). State: cat.userData.creep, made on the first frame, reused: nothing
// is allocated after that. Its clock is the walk's t; a gap of a quarter second or more starts it afresh.
export const CREEP = Object.freeze({
  freq: 0.75, duty: 0.45, hold: 0.8, roll: 0.06, rollSoft: 0.025, ears: 0.8, earUp: 0.05,
  ease: 6,
  wiggle: Object.freeze({ after: 0.25, ramp: 0.25, last: 1.8, fade: 0.6, freq: 24, swing: 0.12, rump: 0.03, shake: 0.02 }),
});

const OFFSET = [0, 0.5, 0.25, 0.75]; // FL FR BL BR: the walk's lateral sequence, as shares of a stride
const smooth = (/** @type {number} */ x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));

/** @param {import('three').Object3D} cat @param {number} t the walk's clock @param {number} moveSpeed @param {boolean} reducedMotion @param {number} reach the swing's size, as a share of the walk's (animator.js STALK_SWING times the rig's reach) */
export function creepPose(cat, t, moveSpeed, reducedMotion, reach) {
  const { body, legs, earL, earR } = cat.userData.parts;
  const c = (cat.userData.creep ??= { t: NaN, ph: 0, w: 0, m: 0, still: 0, x: [0, 0, 0, 0], lift: [0, 0, 0, 0] });
  const dt = t - c.t, ok = dt > 0 && dt < 0.25, ds = ok ? dt : 0, freq = (4.5 + moveSpeed * 1.4) * CREEP.freq;
  if (!ok && dt !== 0) { // a first frame (cat.userData.creep is new: the pose is whole at once) or after a gap (it eases in again); the stride's phase starts from the clock, as gait.js's does
    const fresh = Number.isNaN(dt);
    c.ph = t * freq; c.w = c.m = fresh ? 1 : 0; c.still = 0;
  }
  c.t = t;
  const walking = moveSpeed > 0.1;
  c.w = Math.min(1, c.w + ds * CREEP.ease);
  c.m = walking ? Math.min(1, c.m + ds * CREEP.ease) : Math.max(0, c.m - ds * CREEP.ease);
  c.still = walking ? 0 : c.still + ds;
  const amp = Math.min(0.6 * reach, (0.25 + moveSpeed * 0.09) * reach);
  const duty = CREEP.duty, D = CREEP.wiggle;
  if (walking) c.ph += freq * ds;
  for (let i = 0; i < 4; i++) {
    const ud = legs[i].userData;
    if (walking) {
      const u = (((c.ph / (2 * Math.PI) + OFFSET[i]) % 1) + 1) % 1;
      let x, lift = 0, g;
      if (u < duty) { x = 1 - (2 * u) / duty; g = Math.PI * (u / duty + 0.5); } // on the ground: the paw runs back
      else {
        const s = Math.min(1, (u - duty) / ((1 - duty) * CREEP.hold)); // slow off the ground, then it hovers a beat
        x = -1 + 2 * smooth(s); lift = s < 1 ? Math.sin(Math.PI * s) : 0; g = Math.PI * (s - 0.5);
      }
      c.lift[i] = lift;
      ud.gait = g; ud.gaitAmp = amp;
      c.x[i] = x;
    }
    legs[i].rotation.x = c.x[i] * amp * c.m; c.lift[i] *= c.m; // starting and stopping ease the whole creep in and out
  }
  // the shoulder blades: the side of a lifting forepaw rises (+z rolls the cat's +x side up)
  const m = c.m * (reducedMotion ? CREEP.rollSoft : CREEP.roll);
  body.rotation.z = m * (legs[0].userData.hipX < 0 ? c.lift[1] - c.lift[0] : c.lift[0] - c.lift[1]);
  // the wiggle: stopped, a beat, a few quick small hind steps and a shake of the rump, then still again
  const wg = reducedMotion || walking ? 0 : smooth((c.still - D.after) / D.ramp) * (1 - smooth((c.still - D.last) / D.fade));
  if (wg > 0) {
    const s = Math.sin(t * D.freq);
    legs[2].rotation.x = wg * D.swing * s; legs[3].rotation.x = -wg * D.swing * s;
    body.rotation.y = wg * D.rump * Math.sin(t * D.freq * 0.5);
    body.rotation.z += wg * D.shake * s;
  }
  const e = CREEP.ears * c.w;
  earL.rotation.z += (CREEP.earUp - earL.rotation.z) * e;
  earR.rotation.z += (-CREEP.earUp - earR.rotation.z) * e;
}
