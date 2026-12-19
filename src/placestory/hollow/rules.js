// BURDOCK'S LONG SLEEP, the first half (stages 1 and 2): the beats and the shake-a-tree verb, as pure functions (no THREE, no clock, no saved field: the story lives for one walk). Nobody chases anyone, nothing is
// lost, and every beat waits for ever (the nudge below sees to it that none can stall).
//   Stage 1, The Apples:   0 SHAKE  a hop beside the apple tree's trunk drops three apples      1 CART  she carries them to the cart      2 BELL  a first red leaf drifts down and the cart gets a bell
//   Stage 2, The Pantry:   3 PANTRY she carries four acorns, one at a time, to the shelf         4 NUT   the squirrel leaves a nut on the shelf                5 TOLD  the first half is told
export const BEAT = Object.freeze({ SHAKE: 0, CART: 1, BELL: 2, PANTRY: 3, NUT: 4, TOLD: 5 });
export const APPLES = 3; // what a shaken tree drops
export const ACORNS = 4; // what fills the pantry shelf
export const HOP_MIN_S = 0.15; // a hop is in the air at least this long (the pounce's own is 0.3 s: player.js POUNCE_HOP_TIME)
export const SHAKE_R = 2.4; // metres from the trunk's middle: a hop that lands this near shakes the tree
export const NUDGE_S = 90; // seconds without a step forward, and the story takes the next step for her (a gust, Burdock's own paws)
export const FALL_S = 0.7; // an apple's fall
export const LEAF_S = 3.2; // the red leaf's drift down to the cart
export const BELL_S = 2.4; // the bell's ring before the second stage opens
export const WALK_MPS = 1.7; // Burdock's pace to the pantry
export const WATCH_S = 3; // the squirrel watches the full shelf this long
export const RUN_S = 2.4; // its run from the branch to the shelf, and back
export const LEAVE_S = 1.6; // it stays at the shelf this long, to set the nut down

/**
 * One frame of hop-watching. `h` is { air: seconds in the air so far, 0 on the ground }; `pouncing` says the hop button's pounce is under way (session.pounceTime > 0).
 * Returns the next h and, on the frame the paws come down, `landed`: how long the hop lasted (else 0).
 * @param {{ air: number }} h @param {boolean} pouncing @param {number} dt
 */
export function hopStep(h, pouncing, dt) {
  if (pouncing) return { air: h.air + dt, landed: 0 };
  return { air: 0, landed: h.air };
}

/**
 * The shake-a-tree verb: how many apples a hop drops. A pure function of the hop and the tree: three when the hop lasted long enough (a real hop, not a step) and came down within SHAKE_R of the trunk,
 * and only while the tree still holds them (`fallen` false); never otherwise.
 * @param {{ x: number, z: number }} tree @param {{ x: number, z: number, air: number }} hop where the paws came down, and how long the hop lasted @param {boolean} fallen
 */
export const shakeApples = (tree, hop, fallen) => (!fallen && hop.air >= HOP_MIN_S && Math.hypot(hop.x - tree.x, hop.z - tree.z) <= SHAKE_R ? APPLES : 0);

/** An apple's height and bounce at `t` seconds after it let go: it falls from `top` and settles with one small bounce. */
export function applePose(/** @type {number} */ t, /** @type {number} */ top, /** @type {number} */ ground) {
  if (t <= 0) return top;
  if (t < FALL_S) return ground + (top - ground) * (1 - (t / FALL_S) ** 2);
  const b = (t - FALL_S) / 0.35;
  return b < 1 ? ground + Math.sin(b * Math.PI) * 0.1 : ground;
}

/** How far into a change (0 none .. 1 whole) after `t` seconds; `reduced` is at once. */
export const ramp = (/** @type {number} */ t, /** @type {number} */ over, reduced = false) => (reduced ? (t > 0 ? 1 : 0) : Math.max(0, Math.min(1, t / over)));

/** Which beat comes next, given the facts: pure, so a test can step the whole story. */
export function beatAfter(/** @type {number} */ beat, /** @type {{ shaken: boolean, carted: boolean, belled: boolean, shelved: boolean, nutted: boolean }} */ f) {
  if (beat === BEAT.SHAKE && f.shaken) return BEAT.CART;
  if (beat === BEAT.CART && f.carted) return BEAT.BELL;
  if (beat === BEAT.BELL && f.belled) return BEAT.PANTRY;
  if (beat === BEAT.PANTRY && f.shelved) return BEAT.NUT;
  if (beat === BEAT.NUT && f.nutted) return BEAT.TOLD;
  return beat;
}
/** The stage a beat belongs to: 1 the apples, 2 the pantry, 0 told. */
export const stageOf = (/** @type {number} */ beat) => (beat <= BEAT.BELL ? 1 : beat <= BEAT.NUT ? 2 : 0);

/** The squirrel's errand at `t` seconds after the shelf filled: `way` 0 on its branch .. 1 at the shelf (the nut goes down while it is there), `done` when it is home again. */
export function squirrelWay(/** @type {number} */ t) {
  const t1 = WATCH_S, t2 = t1 + RUN_S, t3 = t2 + LEAVE_S, t4 = t3 + RUN_S;
  if (t < t1) return { way: 0, nut: false, done: false };
  if (t < t2) return { way: (t - t1) / RUN_S, nut: false, done: false };
  if (t < t3) return { way: 1, nut: t - t2 > LEAVE_S * 0.5, done: false };
  if (t < t4) return { way: 1 - (t - t3) / RUN_S, nut: true, done: false };
  return { way: 0, nut: true, done: true };
}
