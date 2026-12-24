// THE CANYON LAMP HAS GONE OUT (Rock Canyon's story, design section 8): the beats and the echo order, as pure functions (no THREE, no clock, no saved field: the story lives for one walk). Nobody chases anyone, nothing is lost,
// and every beat waits for ever (the nudge sees to it that none can stall).
//   1 WATER  three glints along the channel, then the cistern's rim      2 ECHO  three carved stones hum in an order, she touches them back      3 JAR  a clay jar from the potter's shelf up the stair
//   4 LAMP   the lamp on the wall is lit (alone, by her press: no friend is ever waited for)      5 TOLD  the lamp stays lit until the walk ends
export const BEAT = Object.freeze({ WATER: 1, ECHO: 2, JAR: 3, LAMP: 4, TOLD: 5 });
export const GLINTS = 3; // the glints along the channel
export const STONES = 3; // the echo stones
export const NUDGE_S = 90; // seconds without a step forward, and the story takes the next step itself
export const SHOW_STEP_S = 1.5; // (story-findable 3: 0.9 s, a newcomer missed the order) one stone's glow in the shown tune
export const SHOW_AGAIN_S = 6; // (story-findable 3: 10 s, she gave up waiting) the tune is shown again this long after it ended, while she waits near the stones
export const SHOW_R = 12; // metres from the middle stone: nearer than this, the stones show their tune (play-fix 17: from 8, so the whole terrace and the stair head see it)
export const BRIM_S = 2.2; // the cistern's brimming
export const LIGHT_S = 2.6; // the lamp's flame growing
export const PITCH = Object.freeze([0.75, 1, 1.26]); // each stone's own note (the repeat job's pitches, src/jobs/kindslive.js)

/**
 * The order the stones hum, from the story's own seeded stream (two draws): a permutation of 0..2.
 * @param {() => number} rng @returns {number[]}
 */
export function orderFrom(rng) {
  const o = [0, 1, 2];
  for (let i = o.length - 1; i > 0; i--) {
    const j = Math.min(i, Math.floor(rng() * (i + 1)));
    [o[i], o[j]] = [o[j], o[i]];
  }
  return o;
}

/**
 * What a touch on stone `i` does when `got` stones of `order` are already right: 'right' (the next one) or 'wrong' (the stones dim and show again), and `done` when it was the last.
 * @param {readonly number[]} order @param {number} got @param {number} i
 */
export function touch(order, got, i) {
  if (order[got] !== i) return { kind: /** @type {'wrong' | 'right'} */ ('wrong'), got: 0, done: false };
  return { kind: /** @type {'wrong' | 'right'} */ ('right'), got: got + 1, done: got + 1 === order.length };
}

/** The stone lit at `t` seconds into the shown tune, or -1 (a gap between notes, or the tune is over). */
export const shownAt = (/** @type {readonly number[]} */ order, /** @type {number} */ t) => {
  const k = Math.floor(t / SHOW_STEP_S);
  return t >= 0 && k < order.length && t - k * SHOW_STEP_S < SHOW_STEP_S * 0.7 ? order[k] : -1;
};
/** How long the shown tune lasts. */
export const showLength = (/** @type {readonly number[]} */ order) => order.length * SHOW_STEP_S;

/** The beat after this one, given what is done. */
export function beatAfter(/** @type {number} */ beat, /** @type {{ rimmed: boolean, door: boolean, jarred: boolean, lit: boolean }} */ d) {
  if (beat === BEAT.WATER && d.rimmed) return BEAT.ECHO;
  if (beat === BEAT.ECHO && d.door) return BEAT.JAR;
  if (beat === BEAT.JAR && d.jarred) return BEAT.LAMP;
  if (beat === BEAT.LAMP && d.lit) return BEAT.TOLD;
  return beat;
}
