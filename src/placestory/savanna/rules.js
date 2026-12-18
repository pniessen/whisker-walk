// ZURI AND THE DUST STORM: the beats, as pure functions (no THREE, no clock, no saved field: the arc lives for one walk). Nobody chases anyone, nothing hurts, and every beat waits for ever.
//   0 SNEAK  Zuri hides in the grass; creep up and she is found, rush and she tumbles to another hide (and she bounds out by herself in the end).
//   1 CLIMB  she follows to the kopje; the cat hops to the top, Zuri hops up after, and squeaks her first roar.
//   2 STORM  dust fills the plain; six animals follow the cat home to the bank, a glow over home always shows the way.   3 GOLDEN: the storm is over.
export const BEAT = Object.freeze({ SNEAK: 0, CLIMB: 1, STORM: 2, GOLDEN: 3 });
export const FIND_R = 2.2; // creeping this close finds her
export const SOFT = 1.6; // m/s: creeping or walking softly
export const SPOOK_R = 7; // a rush this close sends her tumbling
export const TUMBLE_S = 1.4;
export const PATIENCE_S = 14; // this long within PATIENCE_R and she bounds out by herself
export const PATIENCE_R = 14;
export const ON_TOP_Y = 2; // the cat stands this high on the lookout (the top rock is 2.4 m)
export const ROAR_S = 2.6; // the roar and a moment to look about before the dust comes
export const STORM_RAMP_S = 4;
export const GOLD_RAMP_S = 6;

export const softly = (/** @type {number} */ speed, /** @type {boolean} */ stalking) => stalking || speed <= SOFT;

/**
 * One step of the hide-and-find. `s` is { mode: 'hide' | 'tumble' | 'found', hide: index, calm, patience: seconds, left: seconds }; `cat` is { d: metres to Zuri, speed, stalking }.
 * @param {{ mode: string, hide: number, patience: number, left: number }} s
 * @param {{ d: number, speed: number, stalking: boolean }} cat
 * @param {number} dt @param {number} hides how many hides there are
 */
export function sneakStep(s, cat, dt, hides) {
  const n = { ...s };
  if (s.mode === 'found') return n;
  if (s.mode === 'tumble') {
    n.left = Math.max(0, s.left - dt);
    if (n.left === 0) n.mode = 'hide';
    return n;
  }
  n.patience = cat.d <= PATIENCE_R ? s.patience + dt : 0;
  if (cat.d <= FIND_R && softly(cat.speed, cat.stalking)) { n.mode = 'found'; return n; }
  if (n.patience >= PATIENCE_S) { n.mode = 'found'; return n; } // (never stuck: she gives herself up)
  if (cat.d <= SPOOK_R && !softly(cat.speed, cat.stalking)) { n.mode = 'tumble'; n.left = TUMBLE_S; n.hide = (s.hide + 1) % hides; n.patience = 0; }
  return n;
}

/** How far into a change (0 none .. 1 whole) after `t` seconds; `reduced` is at once. */
export const ramp = (/** @type {number} */ t, /** @type {number} */ over, reduced = false) => (reduced ? (t > 0 ? 1 : 0) : Math.max(0, Math.min(1, t / over)));
const mix = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ k) => a + (b - a) * k;
/** The fog the walk has at storm strength `k` (0..1) from `base`: a ring of about 17 m round the camera clears, the rest is dust. */
export const stormFog = (/** @type {{ near: number, far: number }} */ base, /** @type {number} */ k) => ({ near: mix(base.near, 4, k), far: mix(base.far, 24, k) });
/** The fog at golden-hour strength `k`: the plain's far end is back, glowing. */
export const goldFog = (/** @type {{ near: number, far: number }} */ base, /** @type {number} */ k) => ({ near: mix(4, base.near, k), far: mix(24, base.far, k) });
export const DUST = 0xc8a06a, GOLD = 0xf6b45e, GOLD_TOP = 0x8a6fa8;

/** Which beat comes next, given the facts: pure, so a test can step the whole story. */
export function beatAfter(/** @type {number} */ beat, /** @type {{ found: boolean, roared: boolean, home: boolean }} */ f) {
  if (beat === BEAT.SNEAK && f.found) return BEAT.CLIMB;
  if (beat === BEAT.CLIMB && f.roared) return BEAT.STORM;
  if (beat === BEAT.STORM && f.home) return BEAT.GOLDEN;
  return beat;
}
