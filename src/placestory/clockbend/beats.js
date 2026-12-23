// CLOCKBEND's story "The Quiet Clock" (design docs/superpowers/specs/2026-12-09-london-design.md section 7): the beats and their numbers. Pure: no THREE, no clock, no random number.
// Four beats, one verb each, no waiting and no danger. Nothing is saved (walk-scoped: the reserved id's record stays empty), so the story plays again on every walk.
//   1 The Quiet Landing  say hello to Tuppence, who points at the tower: its hands are still, at five to four
//   2 The Raven Saw It   at the keep, the oldest raven turns toward the river and flaps off to the foreshore
//   3 Low Tide           three shiny things on the pebbles; the one with the Twinkle is the brass key (a china chip and a button may be taken too, and are simply kept)
//   4 Five to Four       carry the key over the footbridge to Clock Court and hang it on the key hook: the hands move, the clock chimes a tune of our own, a rainbow
// (The red bus ride of the spec's beat 2 waits for the bus to be rideable: here she walks to the keep.)

export const BEAT = Object.freeze({ HELLO: 1, RAVEN: 2, KEY: 3, HOOK: 4, TOLD: 5 });
export const NUDGE_S = 90; // seconds with no step forward: the story takes the next one itself, so no walk can stall
export const FLY_S = 6; // the oldest raven's flight from the keep to the foreshore
export const SWEEP_S = 3; // the minute hand's way from five to four to four
export const CHIME_GAP = 0.6; // seconds between the three notes of the clock's tune
export const RAINBOW_S = 3; // the rainbow fades in
export const HELLO_REACH = 4.2;
export const RAVEN_REACH = 4.2;
export const HOOK_REACH = 2.4;
export const FIND_REACH = 2;
export const KEY_REACH = 2.6; // E picks up the lying brass key from a step away (play-test 15: the walk's own pick-up wanted her on top of it)

/** @param {number} beat @param {{ greeted: boolean, flown: boolean, keyTaken: boolean, hung: boolean }} done */
export function beatAfter(beat, done) {
  if (beat === BEAT.HELLO && done.greeted) return BEAT.RAVEN;
  if (beat === BEAT.RAVEN && done.flown) return BEAT.KEY;
  if (beat === BEAT.KEY && done.keyTaken) return BEAT.HOOK;
  if (beat === BEAT.HOOK && done.hung) return BEAT.TOLD;
  return beat;
}

/** 0..1 after `t` of `s` seconds (reduced motion: straight to the end once begun). */
export const ramp = (/** @type {number} */ t, /** @type {number} */ s, /** @type {boolean} */ reduced) => (reduced ? (t > 0 ? 1 : 0) : Math.min(1, Math.max(0, t / s)));

/** The hands, as turns clockwise from twelve (radians): five to four (k 0), then four (k 1). */
export function handAngles(/** @type {number} */ k) {
  const mins = 55 + 5 * Math.min(1, Math.max(0, k)); // the minute hand's count past three
  return { minute: (mins / 60) * Math.PI * 2, hour: ((3 + mins / 60) / 12) * Math.PI * 2 };
}

/** The raven's place k of the way (0..1) from `a` to `b`, with its lift (a smooth arc: 0 at both ends). */
export function flightAt(/** @type {{ x: number, z: number }} */ a, /** @type {{ x: number, z: number }} */ b, /** @type {number} */ k) {
  const e = k * k * (3 - 2 * k);
  return { x: a.x + (b.x - a.x) * e, z: a.z + (b.z - a.z) * e, lift: Math.sin(Math.PI * e) * 3.2 };
}
