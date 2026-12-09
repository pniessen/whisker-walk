// THE WADE (cat motion, wading steps; 2026-12-09). Look only. Belly-deep, a
// cat picks her way: a slow diagonal walk (front left, back right, front right,
// back left), each paw lifting out of the water, hanging a beat with the wrist
// bent, and planting where it began. The body leans a little toward the lifted
// diagonal and dips as a paw goes down; the head stays level, a touch lower and
// forward, looking at the water ahead, and never follows the body's bob. Cats
// with folds only: Hagrid keeps today's wade line for line (animator.js).
// A planted paw stays at its standing height whatever the leg's angle (the hip
// gives by what the swing would raise it), so a paw's rise is the lift alone.
export const WADE = Object.freeze({
  freqK: 0.55, amp: 0.3, ampRate: 0.06, swing: 0.4, // the stride's pace; the leg's swing (rad); the share of a stride a paw is up
  lift: 0.025, lean: 0.035, dip: 0.012, // m the hip rises; rad of roll; m the body dips as a paw sets down
  head: Object.freeze({ dy: 0.018, dz: 0.015, tip: 0.02 }), // today's head is +0.03 high, tipped -0.08; walking it sits lower, forward, level
  tailRate: 3.4, // the raised tail sways quicker stepping than standing in the water (2.6)
});
const ORDER = [0, 0.5, 0.75, 0.25]; // FL FR BL BR: the share of a stride each paw is lifted from
const TAU = Math.PI * 2;

/** @param {import('three').Object3D} cat @param {number} t @param {number} speed @param {boolean} still @param {number} hy */
export function wadePose(cat, t, speed, still, hy) {
  const { body, head, legs } = cat.userData.parts;
  const walking = speed > 0.1;
  const freq = (4.5 + speed * 1.4) * WADE.freqK, amp = Math.min(0.45, WADE.amp + speed * WADE.ampRate);
  let roll = 0, dip = 0;
  legs.forEach((/** @type {import('three').Object3D} */ leg, /** @type {number} */ i) => {
    if (!walking || still) return;
    let s = (t * freq / TAU + ORDER[i]) % 1; if (s < 0) s += 1;
    const up = s < WADE.swing, u = up ? s / WADE.swing : 0;
    const a = up ? amp * (2 * u * u * (3 - 2 * u) - 1) : amp * (1 - 2 * (s - WADE.swing) / (1 - WADE.swing)); // forward through the lift, back along the ground
    const lift = up ? Math.pow(Math.sin(Math.PI * u), 0.7) : 0;
    const p = leg.userData.folds?.stand.paw ?? leg.userData.paw.position; // the paw's standing place in the leg's frame
    leg.rotation.x = a;
    leg.position.y += p.y * (1 - Math.cos(a)) + p.z * Math.sin(a) + lift * WADE.lift;
    leg.userData.bend = lift;
    leg.userData.air = true; // the long-leg fit (animator.js) stretches a swung leg to the ground: this leg's length is its own
    roll += (i === 0 || i === 3 ? lift : -lift) * WADE.lean;
    if (up && u > 0.6) dip += Math.sin(Math.PI * (u - 0.6) / 0.4) * WADE.dip;
  });
  body.rotation.z = roll;
  body.position.y -= dip;
  if (walking) {
    head.position.y = hy + 0.03 - WADE.head.dy; head.position.z += WADE.head.dz; head.rotation.x = -0.08 + WADE.head.tip;
  } else { head.position.y = hy + 0.03; head.rotation.x = -0.08; }
}
