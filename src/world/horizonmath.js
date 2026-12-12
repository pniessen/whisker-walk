// The small pure maths under the horizon band and the ground's macro variation: a leaf both builder.js and the
// horizon*.js files import, so none of them has to import builder.js (no cycle).
import { hash01 } from './hashmath.js';

export const BAND_SINK = 0.03;

export function clamp01(/** @type {number} */ v) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

// Three broad plane waves drawn from `salt`, evaluated at world (x, z): the low-frequency field under both the
// ground's patches (builder.js, GROUND-PLANE MACRO VARIATION: why it is not a per-vertex hash) and the band's ridges.
export function macroField(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ salt, /** @type {number} */ wavelength) {
  let sum = 0;
  let wsum = 0;
  for (let i = 0; i < 3; i++) {
    const s = salt + i * 9;
    const theta = hash01(0, 0, s + 1) * Math.PI * 2; // wave direction, fixed per wave
    const wl = wavelength * (0.7 + 0.6 * hash01(0, 0, s + 2)); // +-30%, so 3 waves don't beat into a visible grid
    const phase = hash01(0, 0, s + 3) * Math.PI * 2;
    const weight = 0.5 + 0.5 * hash01(0, 0, s + 4); // 0.5-1
    const d = x * Math.cos(theta) + z * Math.sin(theta);
    sum += Math.sin((d / wl) * Math.PI * 2 + phase) * weight;
  }
  return sum; // weights sum to at most 3, so this is not normalised to [-1,1] — patchT() below owns the shaping and it doesn't need a tight bound.
}

// The unit square's perimeter at parameter u in [0, 1): four sides, corner to
// corner. A SQUARE ring rather than a circular one, because every area's
// ground plane and every area's `bounds` are squares — a circular band would
// come 22% closer at the sides than at the corners and there is no reason to
// pay for that asymmetry.
export function squarePoint(/** @type {number} */ u) {
  const s = Math.floor(u * 4) % 4;
  const f = u * 4 - Math.floor(u * 4);
  if (s === 0) return [1, -1 + 2 * f];
  if (s === 1) return [1 - 2 * f, 1];
  if (s === 2) return [-1, 1 - 2 * f];
  return [-1 + 2 * f, -1];
}

export function smoothstep(/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ x) {
  const t = clamp01((x - a) / (b - a || 1e-6));
  return t * t * (3 - 2 * t);
}

// Bigger areas: the ring round a RECTANGLE instead of the square. `rect` is
// { cx, cz, ex, ez }: the rectangle's centre and how much longer than the
// square each half-side is. A point `s` out along squarePoint (px, pz) lands
// at (cx + px * (s + ex), cz + pz * (s + ez)), so the corners stay mitred and
// the long sides are stretched evenly. With no rect every caller keeps its
// own px * s arithmetic, untouched.
export const rectAt = (/** @type {import('../types/builder.js').Rect} */ rect, /** @type {number} */ px, /** @type {number} */ pz, /** @type {number} */ s) => /** @type {[number, number]} */ ([rect.cx + px * (s + rect.ex), rect.cz + pz * (s + rect.ez)]);
// How far out (x, z) is, in the square's own measure (the `s` above).
export const rectOut = (/** @type {import('../types/builder.js').Rect} */ rect, /** @type {number} */ x, /** @type {number} */ z) => Math.max(Math.abs(x - rect.cx) - rect.ex, Math.abs(z - rect.cz) - rect.ez);
// The same point as the square ring would have it, for the side tints.
export function rectSquare(/** @type {import('../types/builder.js').Rect} */ rect, /** @type {number} */ x, /** @type {number} */ z) {
  const s = Math.max(rectOut(rect, x, z), 1e-6);
  return [((x - rect.cx) / (s + rect.ex)) * s, ((z - rect.cz) / (s + rect.ez)) * s];
}
