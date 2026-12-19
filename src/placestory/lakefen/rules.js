// GLIM'S LIGHT, stages 1 and 2: the rules, pure (no THREE, no clock, no random number; index.js drives them, scene.js draws). Nothing here can fail, chase or take anything away.
//   CALL    she meows; a spark answers from far off.   ANSWER  it glides in and settles on a reed.   FETCH  she carries it to the big lantern, which glows.
//   PADS    three sparks rest on a ring of lily pads; each goes, in turn, to the next little lantern, and each lantern lights the stretch of boardwalk beyond it.   REST  this slice's end.
import { PAD_RING, PAD_R, FAR_SPARK, REED_SPARK } from './spots.js';

export const BEAT = Object.freeze({ CALL: 0, ANSWER: 1, FETCH: 2, PADS: 3, REST: 4 });
export const NUDGE_S = 90; // seconds with no progress before the story helps again (and again every 90 s)
export const ANSWER_S = 4; // the far spark's flight to the reed
export const HOP_MAX = 3.8, HOP_REACH = 2.4; // metres: the longest hop, and how near a pad she must be to hop
export const GLOW = Object.freeze({ floor: 0.16, lit: 0.42 }); // the boardwalk's glow: never under the floor, even before anything is lit

/** The beat that follows `beat` after `ev` ('meow' | 'arrived' | 'lit' | 'allLit'); any other pair leaves it where it is. */
export function beatAfter(/** @type {number} */ beat, /** @type {string} */ ev) {
  if (beat === BEAT.CALL && ev === 'meow') return BEAT.ANSWER;
  if (beat === BEAT.ANSWER && ev === 'arrived') return BEAT.FETCH;
  if (beat === BEAT.FETCH && ev === 'lit') return BEAT.PADS;
  if (beat === BEAT.PADS && ev === 'allLit') return BEAT.REST;
  return beat;
}
export const nudgeDue = (/** @type {number} */ idle) => idle >= NUDGE_S;

/** The answering spark `u` (0..1) of the way in: it winks on and off where it is for the first third, then glides to the reed, arcing a little. */
export function answerAt(/** @type {number} */ u, reduced = false) {
  const k = Math.min(1, Math.max(0, u)), g = Math.min(1, Math.max(0, (k - 0.34) / 0.66));
  const e = g * g * (3 - 2 * g);
  return {
    x: FAR_SPARK.x + (REED_SPARK.x - FAR_SPARK.x) * e, z: FAR_SPARK.z + (REED_SPARK.z - FAR_SPARK.z) * e,
    y: 1.5 - 1.1 * e + (reduced ? 0 : Math.sin(Math.PI * g) * 0.5),
    on: reduced || k > 0.34 || Math.floor(k * 18) % 2 === 0, // (reduced motion: no winking, it stays lit)
  };
}

/** How bright stretch `i` of the boardwalk glows when `lit` small lanterns are lit and the big one is (`big`). Never under GLOW.floor. */
export const glowOf = (/** @type {number} */ i, /** @type {number} */ lit, /** @type {boolean} */ big) => (big && i <= lit ? GLOW.lit : GLOW.floor);

/** The pad she would hop to from `from` facing `yaw` (the cat's nose is her -z), or null: a pad within HOP_REACH must be near her, and the target is the best lined-up one up to HOP_MAX away. */
export function pickHop(/** @type {{ x: number, z: number }} */ from, /** @type {number} */ yaw) {
  const fx = -Math.sin(yaw), fz = -Math.cos(yaw);
  if (!PAD_RING.some((p) => Math.hypot(p.x - from.x, p.z - from.z) <= HOP_REACH)) return null;
  /** @type {number | null} */ let best = null;
  let bestScore = -Infinity;
  PAD_RING.forEach((p, i) => {
    const dx = p.x - from.x, dz = p.z - from.z, d = Math.hypot(dx, dz);
    if (d < PAD_R || d > HOP_MAX) return; // (the one she stands on is not a target)
    const dot = (dx * fx + dz * fz) / d;
    if (dot < 0.35) return;
    const score = dot - d * 0.08;
    if (score > bestScore) { bestScore = score; best = i; }
  });
  return best;
}
