// THE FIRST WATER, the rules as pure functions (no THREE, no clock, no saved field: the story lives for one walk). Nobody chases anyone, nothing is lost, nothing is timed against her.
//   Chapter 1, the dry pool    0 MEET Mosey in the shade   1 TO_POOL walk with her to the rock pool   2 EMPTY look in: it is dry
//   Chapter 2, the first water 3 SKITTER follow Skitter to where the wash starts   4 SHELTER sit in the juniper's shade   5 RAIN a far shower   6 BOW the rainbow   7 RUN run the high bank beside the water   8 SPLASH the pool is full: splash
//   Chapter 3, the windows     9 GAP through the long shadows   10 RUSK meet Rusk   11 WREN follow to the wren   12 PEEK the little window and the herd   13 POTHOLE sit by a full pothole   14 FRAME sit on the worn stone   15 SUN the sun sets in the arch   16 TOLD the stars
// The water front never touches her: it waits while she is in the dry bed (Mosey's "Up on the bank!") and while she is far behind, so there is nothing to lose and nothing to hurry for.

export const BEAT = Object.freeze({ MEET: 0, TO_POOL: 1, EMPTY: 2, SKITTER: 3, SHELTER: 4, RAIN: 5, BOW: 6, RUN: 7, SPLASH: 8, GAP: 9, RUSK: 10, WREN: 11, PEEK: 12, POTHOLE: 13, FRAME: 14, SUN: 15, TOLD: 16 });
export const CHAPTER_START = Object.freeze([BEAT.MEET, BEAT.SKITTER, BEAT.GAP]); // the beats that open a chapter
export const chapterOf = (/** @type {number} */ beat) => (beat >= BEAT.GAP ? 3 : beat >= BEAT.SKITTER ? 2 : 1);
export const GUIDE_MPS = 1.7; // Mosey's and Rusk's walking pace beside her
export const RUNNER_MPS = 3.2; // Skitter's pace (she waits at each leg for the cat)
export const FADE_S = 3; // a change (the rainbow, the shadows, the water in the pool) comes over this long
export const DUSK_S = 9; // the sky takes the evening over this long

const dist = (/** @type {{ x: number, z: number }} */ a, /** @type {{ x: number, z: number }} */ b) => Math.hypot(a.x - b.x, a.z - b.z);

/** The length of a route. */
export const routeLength = (/** @type {readonly { x: number, z: number }[]} */ r) => r.reduce((t, p, i) => (i ? t + dist(r[i - 1], p) : 0), 0);

/** Where a route is after `s` metres: { x, z, yaw (facing the way it goes) }; a distance past the end is the end. */
export function routePoint(/** @type {readonly { x: number, z: number }[]} */ r, /** @type {number} */ s) {
  let left = Math.max(0, s);
  for (let i = 1; i < r.length; i++) {
    const d = dist(r[i - 1], r[i]);
    if (left <= d || i === r.length - 1) {
      const k = d > 0 ? Math.min(1, left / d) : 1;
      return { x: r[i - 1].x + (r[i].x - r[i - 1].x) * k, z: r[i - 1].z + (r[i].z - r[i - 1].z) * k, yaw: Math.atan2(r[i].x - r[i - 1].x, r[i].z - r[i - 1].z) };
    }
    left -= d;
  }
  return { x: r[0].x, z: r[0].z, yaw: 0 };
}

/**
 * A guide's next distance along its route: it walks on while she is within `near` metres of it, and waits for her otherwise (so nobody is ever left behind, and nothing is lost by dawdling).
 * `reduced`: it is at the end at once.
 */
export function guideStep(/** @type {number} */ s, /** @type {number} */ dt, /** @type {number} */ len, /** @type {number} */ speed, /** @type {number} */ catGap, /** @type {number} */ near, reduced = false) {
  if (reduced) return len;
  if (catGap > near) return s;
  return Math.min(len, s + speed * dt);
}

/** Whether a point is inside the dry bed: within `r` metres of the wash line. */
export function inBed(/** @type {readonly { x: number, z: number }[]} */ wash, /** @type {number} */ r, /** @type {{ x: number, z: number }} */ p) {
  for (let i = 1; i < wash.length; i++) {
    const a = wash[i - 1], b = wash[i], l2 = (b.x - a.x) ** 2 + (b.z - a.z) ** 2;
    const t = Math.max(0, Math.min(1, ((p.x - a.x) * (b.x - a.x) + (p.z - a.z) * (b.z - a.z)) / l2));
    if (Math.hypot(p.x - (a.x + (b.x - a.x) * t), p.z - (a.z + (b.z - a.z) * t)) < r) return true;
  }
  return false;
}

/**
 * The water front's next distance down the wash. It holds when she is in the dry bed, and when she is farther than `waitR` from it (it waits for her to catch up);
 * otherwise it goes on at `speed`. `reduced`: it has come all the way at once. Never past `len`.
 */
export function frontStep(/** @type {number} */ s, /** @type {number} */ dt, /** @type {number} */ len, /** @type {number} */ speed, /** @type {{ inBed: boolean, gap: number }} */ cat, /** @type {number} */ waitR, reduced = false) {
  if (reduced) return len;
  if (cat.inBed || cat.gap > waitR) return s;
  return Math.min(len, s + speed * dt);
}

/** How far into a change (0 none .. 1 whole) after `t` seconds; `reduced` is at once. */
export const ramp = (/** @type {number} */ t, /** @type {number} */ over, reduced = false) => (reduced ? (t > 0 ? 1 : 0) : Math.max(0, Math.min(1, t / over)));

/** Mixes two 0xRRGGBB colours (k 0 is `a`, 1 is `b`). */
export function mix(/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ k) {
  const ch = (/** @type {number} */ s) => Math.round(((a >> s) & 255) * (1 - k) + ((b >> s) & 255) * k);
  return (ch(16) << 16) | (ch(8) << 8) | ch(0);
}

/** The sky's evening in twelfths (so it is painted at most thirteen times): 0 the afternoon .. 1 the stars' sky. */
export const duskTwelfths = (/** @type {number} */ k) => Math.round(Math.max(0, Math.min(1, k)) * 12) / 12;

/** The icon in the speaker's bubble at each beat (a picture, never a word). */
export const ICON_AT = Object.freeze(/** @type {Record<number, 'drop' | 'cloud' | 'bow' | 'window' | 'sun' | 'wren' | 'pool'>} */ ({
  [BEAT.MEET]: 'drop', [BEAT.TO_POOL]: 'pool', [BEAT.EMPTY]: 'drop', [BEAT.SKITTER]: 'cloud', [BEAT.SHELTER]: 'cloud', [BEAT.RAIN]: 'cloud', [BEAT.BOW]: 'bow', [BEAT.RUN]: 'drop', [BEAT.SPLASH]: 'pool',
  [BEAT.GAP]: 'pool', [BEAT.RUSK]: 'window', [BEAT.WREN]: 'wren', [BEAT.PEEK]: 'window', [BEAT.POTHOLE]: 'pool', [BEAT.FRAME]: 'sun', [BEAT.SUN]: 'sun',
}));
