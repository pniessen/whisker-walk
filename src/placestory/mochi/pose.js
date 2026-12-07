// Mochi's poses (design 4.2 rule 7): pure functions of time that say how a kitten is drawn, as offsets to her walking
// position. Each sound has a pose that says the same thing, for a muted phone.
//
// A pose is { y, pitch, roll, yaw, squash, u, h }:
//   y       lift in metres      pitch  nose down (+) / up (-), radians      roll  over on her side
//   yaw     extra turn          squash scale of her height (1 = none)
//   u       0..1 how far toward the thing she is trying to climb (the try only)
//   h       0..1 how high up it she has got (the try only)

const TAU = Math.PI * 2;
/** @typedef {{ y: number, pitch: number, roll: number, yaw: number, squash: number, u: number, h: number }} Pose */
/** @returns {Pose} */
export const rest = () => ({ y: 0, pitch: 0, roll: 0, yaw: 0, squash: 1, u: 0, h: 0 });
const clamp01 = (/** @type {number} */ x) => Math.max(0, Math.min(1, x));
const ease = (/** @type {number} */ x) => { const k = clamp01(x); return k * k * (3 - 2 * k); };
export const tween = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ x) => a + (b - a) * ease(x);

// the play bow at the gate: front down, back up, a wiggle
export function bow(/** @type {number} */ t) {
  const p = rest();
  const k = 0.5 - 0.5 * Math.cos(clamp01((t % 3) / 1.2) * TAU);
  p.pitch = 0.45 * k; p.squash = 1 - 0.12 * k; p.roll = 0.18 * k * Math.sin(t * 16);
  return p;
}
// sitting (the "can't", the gate after an offer): a lowered rump, nose up
export function sit() { const p = rest(); p.pitch = -0.32; p.squash = 0.82; return p; }
// the crouch and wiggle she does while she watches a show
export function watching(/** @type {number} */ t) {
  const p = rest();
  p.pitch = 0.3; p.squash = 0.78; p.roll = 0.14 * Math.sin(t * 22);
  return p;
}
// "can't": sit, one paw up at the thing (a small nod)
export function cant(/** @type {number} */ t) { const p = sit(); p.pitch -= 0.1 * Math.sin(t * 5); return p; }
// "did it": a jump for joy and a turn on the spot
export function didIt(/** @type {number} */ t) {
  const p = rest();
  const k = clamp01(t / 0.9);
  p.y = 0.22 * Math.sin(Math.PI * k) * (1 - 0.3 * k); p.yaw = TAU * ease(k);
  return p;
}
// the greeting: a quick turn on the spot
export function circle(/** @type {number} */ t) { const p = rest(); p.yaw = TAU * ease(t / 1.2); p.y = 0.04 * Math.sin(t * 14); return p; }
// "look!": ears forward, a hop
export function lookAt(/** @type {number} */ t) { const p = rest(); p.y = 0.1 * Math.abs(Math.sin(t * 9)); p.pitch = -0.12; return p; }
// a trot's bob
export function trot(/** @type {number} */ t, /** @type {number} */ speed) { const p = rest(); p.y = Math.min(0.035, speed * 0.012) * Math.abs(Math.sin(t * (8 + speed * 1.5))); return p; }

// The try, `t` seconds in, of the given kind: wiggle, jump at it, then what comes of it. Every kind starts alike.
//   early: front paws on the edge, back legs paddling, slide, sit, shake of the head
//   near:  her belly gets onto the edge, she hangs, plops back and rolls
//   win:   scrabble, up; the trill and the turn follow in didIt
/** @param {number} t @param {import('./lesson.js').TryKind} kind @returns {Pose} */
export function tryPose(kind, t) {
  const p = rest();
  const wig = clamp01(t / 0.7); // wiggle, crouch
  if (t < 0.7) { p.pitch = 0.3 * wig; p.squash = 1 - 0.22 * wig; p.roll = 0.14 * Math.sin(t * 24) * wig; return p; }
  const peak = kind === 'win' ? 1 : kind === 'near' ? 0.85 : 0.5; // how high up she gets
  const jump = clamp01((t - 0.7) / 0.5); // the leap at it
  p.u = ease(jump); p.h = peak * ease(jump); p.pitch = -0.5 * Math.sin(Math.PI * jump);
  if (t < 1.2) return p;
  const rest1 = t - 1.2;
  if (kind === 'win') { // scrabble the last bit, then up on the top
    p.u = 1; p.h = peak; p.y = 0.03 * Math.sin(rest1 * 30) * clamp01(1 - rest1 / 1.2); p.pitch = -0.2 * clamp01(1 - rest1 / 0.8);
    return p;
  }
  if (kind === 'near') { // hangs on the edge, then plops back and rolls
    const hang = clamp01(rest1 / 0.9);
    p.u = 1 - 0.1 * ease((rest1 - 0.9) / 0.5); p.h = peak * (1 - ease((rest1 - 0.9) / 0.4));
    p.y = 0.02 * Math.sin(rest1 * 28) * (1 - hang); p.roll = TAU * 0.75 * ease((rest1 - 1.0) / 0.9) * (rest1 > 1.0 ? 1 : 0);
    if (rest1 > 2.1) { p.roll = 0; p.squash = 0.85; p.pitch = -0.25; }
    return p;
  }
  // early: slides down, sits, shakes her head
  p.h = peak * (1 - ease(rest1 / 0.5)); p.u = 1 - 0.4 * ease(rest1 / 0.6);
  if (rest1 > 0.6) { p.u = 0.6 - 0.6 * ease((rest1 - 0.6) / 0.4); p.h = 0; p.squash = 0.82; p.pitch = -0.3; p.roll = 0.25 * Math.sin((rest1 - 1.0) * 22) * (rest1 > 1.0 ? 1 : 0); }
  return p;
}

// ---- slice 2: the Hayloft's hops and the Hush lesson ------------------------------------------------------------------

// a hop up a landing: nose up on the way up, level at the top (the lift is the arc the caller draws)
export function leap(/** @type {number} */ k) { const p = rest(); p.pitch = -0.45 * Math.sin(Math.PI * clamp01(k)); p.squash = 1 + 0.08 * Math.sin(Math.PI * clamp01(k)); return p; }
// into the soft hay: head over tail, then lying in it
export function tumble(/** @type {number} */ t) {
  const p = rest();
  const k = clamp01(t / 0.7);
  p.roll = TAU * ease(k); p.pitch = 0.3 * Math.sin(Math.PI * k); p.squash = k < 1 ? 1 : 0.8;
  return p;
}
// shaking the straw off her head
export function shake(/** @type {number} */ t) { const p = sit(); p.roll = 0.3 * Math.sin(t * 26) * clamp01(1 - t / 0.9); return p; }
// flat to the ground, tail still: how she creeps once she has learned Hush
export function creep(/** @type {number} */ t) { const p = rest(); p.pitch = 0.12; p.squash = 0.68; p.roll = 0.03 * Math.sin(t * 3); return p; }
// "can't" for Hush: a dash at the mouse and a skid (the mouse is gone), then a sit
export function rush(/** @type {number} */ t) { const p = rest(); p.pitch = 0.35 * Math.sin(clamp01(t / 0.5) * Math.PI); p.y = 0.05 * Math.abs(Math.sin(t * 16)) * (t < 0.6 ? 1 : 0); return p; }

// The Hush try, `t` seconds in, of the given kind. u (0..1) is how far toward the prey she has got.
//   early: rushes after two steps and the prey is gone
//   near:  creeps nearly all the way, her tail lashes, and the pounce lands short
//   win:   a perfect creep and a pounce that lands beside it
/** @param {number} t @param {import('./lesson.js').TryKind} kind @returns {Pose} */
export function hushTry(kind, t) {
  const p = creep(t);
  if (kind === 'early') { // two quick steps, then she is up and off at it and stops, cross
    const k = clamp01(t / 0.5);
    p.u = 0.5 * ease(k); p.squash = 1; p.pitch = 0.3 * Math.sin(Math.PI * k);
    if (t > 0.9) { p.u = 0.5; p.squash = 0.82; p.pitch = -0.28; }
    return p;
  }
  const reach = kind === 'win' ? 1 : 0.88;
  p.u = reach * ease(clamp01(t / 2.2));
  if (kind === 'near') p.roll = 0.22 * Math.sin(t * 20) * clamp01((t - 1.2) / 0.5); // the tail lashes: it shows in her whole back
  const pounce = clamp01((t - 2.3) / 0.6);
  if (pounce > 0) { p.y = 0.2 * Math.sin(Math.PI * pounce); p.pitch = -0.4 * Math.sin(Math.PI * pounce); p.squash = 1; p.u = reach + (kind === 'win' ? 0 : 0.0); }
  return p;
}
