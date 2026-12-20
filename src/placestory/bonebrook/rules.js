// DOTTIE FINDS HER HERD, the first half (stages 1 and 2): the beats, as pure functions (no THREE, no clock, no saved field: the story lives for one walk). Nobody chases anyone, nothing is lost, and every beat
// waits for ever (the nudge below sees to it that none can stall).
//   Stage 1, The Bone Map:       0 SNIFF  she sniffs the cliff, a glint      1 DIG  she digs a heap of dust and finds a toe bone      2 CARRY  she carries it to the museum frame      3 CLICK  it clicks in and a glow runs along the frame
//   Stage 2, Big Footprints:     4 PRINTS she sniffs the first big footprint and follows them      5 SHADOW a long shadow slides over the mud and stops      6 WAIT  Dottie's head rises as she sits still
//                                7 EMERGE Dottie steps out from behind the tree      8 TOLD the first half is told
export const BEAT = Object.freeze({ SNIFF: 0, DIG: 1, CARRY: 2, CLICK: 3, PRINTS: 4, SHADOW: 5, WAIT: 6, EMERGE: 7, TOLD: 8 });
export const SNIFF_S = 1.6; // her nose-down sniff (session.sniffTime)
export const DIG_S = 2.2; // the dig
export const GLOW_S = 2.4; // the glow's run along the frame
export const NUDGE_S = 90; // seconds without a step forward, and the story takes the next step for her
export const SHADOW_S = 3.6; // the long shadow's slide
export const STILL_NEED_S = 6; // seconds of sitting still near the tree before Dottie's head is all the way up
export const STILL_SPEED = 0.15; // metres a second: slower than this she is "sitting still"
export const EMERGE_S = 3.2; // Dottie's step out from behind the tree
export const PRINTS_NEEDED = 8; // prints lit before the shadow comes (of ten)

/** The stage a beat belongs to: 1 the bone map, 2 the footprints, 0 told. */
export const stageOf = (/** @type {number} */ beat) => (beat <= BEAT.CLICK ? 1 : beat <= BEAT.EMERGE ? 2 : 0);

/** Which beat comes next, given the facts: pure, so a test can step the whole story. */
export function beatAfter(/** @type {number} */ beat, /** @type {{ sniffed: boolean, dug: boolean, fitted: boolean, glowed: boolean, prints: number, shadowed: boolean, still: number, out: boolean }} */ f) {
  if (beat === BEAT.SNIFF && f.sniffed) return BEAT.DIG;
  if (beat === BEAT.DIG && f.dug) return BEAT.CARRY;
  if (beat === BEAT.CARRY && f.fitted) return BEAT.CLICK;
  if (beat === BEAT.CLICK && f.glowed) return BEAT.PRINTS;
  if (beat === BEAT.PRINTS && f.prints >= PRINTS_NEEDED) return BEAT.SHADOW;
  if (beat === BEAT.SHADOW && f.shadowed) return BEAT.WAIT;
  if (beat === BEAT.WAIT && f.still >= STILL_NEED_S) return BEAT.EMERGE;
  if (beat === BEAT.EMERGE && f.out) return BEAT.TOLD;
  return beat;
}

/** How far into a change (0 none .. 1 whole) after `t` seconds; `reduced` is at once. */
export const ramp = (/** @type {number} */ t, /** @type {number} */ over, reduced = false) => (reduced ? (t > 0 ? 1 : 0) : Math.max(0, Math.min(1, t / over)));

/** Dottie's head while she waits: 1 bowed behind the trunk .. 0 all the way up over the tree, for `still` seconds of sitting still. A smooth rise, never below the start. */
export const headBowed = (/** @type {number} */ still) => 1 - 0.9 * Math.min(1, Math.max(0, still / STILL_NEED_S)) ** 0.8;

/** Whether she sat still this frame: she moved less than STILL_SPEED metres a second (`moved` metres in `dt` seconds). */
export const sittingStill = (/** @type {number} */ moved, /** @type {number} */ dt) => dt > 0 && moved / dt < STILL_SPEED;

/** The long shadow at `t` seconds: how far along its way (0..1), slowing to a stop; and how long it is drawn (it shrinks to a soft patch when it stops). */
export function shadowWay(/** @type {number} */ t) {
  const k = Math.max(0, Math.min(1, t / SHADOW_S));
  return { way: 1 - (1 - k) ** 2, done: t >= SHADOW_S };
}

/** Which prints she has lit so far, given the nearest print she is within reach of (-1: none): lighting one lights every one before it too (a printed trail, never a gap). */
export const litAfter = (/** @type {number} */ lit, /** @type {number} */ near) => (near >= lit ? near + 1 : lit);
