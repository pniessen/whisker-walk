// =============================================================================
// The Fairground's visitors at a ride (look only; the rules stay src/fairvisitors.js's): a visitor
// who stopped to watch shades their eyes, or points at the ride, and a balloon bobs on its string.
// Both are written into the pose's target rotations after kit.pose() and before kit.applyPose(), as a
// pure function of the walk's time and the person's seed: nothing is allocated, and under reduced
// motion the arm still goes up but nothing sways and the balloon hangs still. The hand that is
// free does it: the left when the right holds something.
// =============================================================================

// How far the arm has come to the watch pose, per second (an ease: 1 / this many seconds)
const EASE = 4;
// The upper arm's pitch, its sideways swing (the right arm's sign), and the forearm's bend, for each
// way of watching (found with the picture sheet, tools/verify/fair-visitors.html)
const SHADE = Object.freeze({ ua: 1.75, side: -0.15, fa: 2.25 });
const POINT = Object.freeze({ ua: 1.5, side: 0.25, fa: 0.1 });
// the balloon's bob: how far the hand tips (rad) and how fast
const BOB = Object.freeze({ side: 0.1, fore: 0.06, rate: 1.9 });

// armIndex(person) → where each arm's joints are in the pose's rotations (3 a joint, in the bones' order)
export function armIndex(/** @type {import('./types/people.js').Person} */ person) {
  const order = person.skeleton.bones;
  const at = (/** @type {import('./types/people.js').JointName} */ n) => order.indexOf(person.bones[n]) * 3;
  return { R: [at('upperArmR'), at('forearmR'), at('handR')], L: [at('upperArmL'), at('forearmL'), at('handL')] };
}

// What the watching visitor does with an arm: shade (the seed's low half) or point.
export const watchKind = (/** @type {number} */ seed) => (seed < 0.5 ? 'shade' : 'point');

// watching(rot, ix, w, kind, free, t, still): blend the free arm `w` (0..1) of the way to the watch pose.
// `free` is 'R' or 'L'. A shade sways a little; a point is held, with a small lift.
export function watching(/** @type {Float32Array} */ rot, /** @type {ReturnType<typeof armIndex>} */ ix, /** @type {number} */ w, /** @type {string} */ kind, /** @type {'R' | 'L'} */ free, /** @type {number} */ t, /** @type {boolean} */ still) {
  if (w <= 0.001) return;
  const a = ix[free];
  const sd = free === 'R' ? 1 : -1; // (the left arm swings the other way)
  const pose = kind === 'shade' ? SHADE : POINT;
  const sway = still ? 0 : 0.04 * Math.sin(t * 1.3);
  rot[a[0]] += (pose.ua + sway - rot[a[0]]) * w;
  rot[a[0] + 2] += (sd * pose.side - rot[a[0] + 2]) * w;
  rot[a[1]] += (pose.fa - rot[a[1]]) * w;
}

// bob(rot, ix, seed, t, still): the right hand tips a little on its wrist, as a balloon's string does in a breeze.
export function bob(/** @type {Float32Array} */ rot, /** @type {ReturnType<typeof armIndex>} */ ix, /** @type {number} */ seed, /** @type {number} */ t, /** @type {boolean} */ still) {
  if (still) return;
  const h = ix.R[2];
  const ph = t * BOB.rate + seed * 6.2832;
  rot[h + 2] += BOB.side * Math.sin(ph);
  rot[h] += BOB.fore * Math.sin(ph * 0.73 + 1.3);
}

// How far along to the watch pose: eased towards 1 while watching (not walking, not saying hello).
export function ease(/** @type {number} */ w, /** @type {boolean} */ on, /** @type {number} */ dt) {
  const k = Math.min(1, dt * EASE);
  return w + ((on ? 1 : 0) - w) * k;
}
