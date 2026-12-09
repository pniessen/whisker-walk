// The cue language's palette and switch (docs/superpowers/specs/2026-12-08-cue-language-design.md): the one place the colours of the marks are written.
// Start-up code, tiny (the corner map's pin reads it). The builders that draw the marks are in cuemarks.js. Behind ?cues=1 (cuesOn).
export const CUE = Object.freeze({ take: 0xffc83c, go: 0xffd466, call: 0xe7f3ff, trail: 0x35d3e6 });
/** The palette as CSS, for 2D canvases (the map pin). */
export const cueCss = (/** @type {number} */ n) => '#' + n.toString(16).padStart(6, '0');

/** @type {boolean | null} */ let forced = null;
export const setCuesForced = (/** @type {boolean | null | undefined} */ v) => { forced = v === null || v === undefined ? null : !!v; };
/** ?cues=1 turns the cue language on; default off. Read at call time. */
export function cuesOn() {
  if (forced !== null) return forced;
  try { return new URLSearchParams(globalThis.location?.search ?? '').get('cues') === '1'; } catch { return false; }
}

/** The decoration rule: a thing that is only for looks takes `on` instead of its own colour with the flag on (never the cue gold). @template T @param {T} off @param {T} on @returns {T} */
export const deco = (off, on) => (cuesOn() ? on : off);
/** A colour near enough to the cue gold to be taken for it: a warm, saturated yellow. */
export function isCueGold(/** @type {number} */ c) {
  const r = c >> 16, g = (c >> 8) & 255, b = c & 255, d = r - Math.min(g, b), l = (r + Math.min(g, b)) / 510;
  if (r < g || g < b || d === 0) return false; // (only reds-to-yellows can be gold)
  const hue = (60 * (g - b)) / d, sat = d / 255 / (1 - Math.abs(2 * l - 1));
  return hue >= 33 && hue <= 58 && sat >= 0.6 && l >= 0.35 && l <= 0.9;
}
const PINK = 0xff9fc8;
/** For palettes that hold a gold among other colours: with the flag on that one entry turns pink. Hex, or linear-ish [r, g, b] (call at build time, not per frame). */
export const decoHex = (/** @type {number} */ c) => (cuesOn() && isCueGold(c) ? PINK : c);
export const rgbHex = (/** @type {readonly number[]} */ c) => { const m = Math.max(1, ...c); return c.reduce((n, v) => n * 256 + Math.round((Math.max(0, v) / m) * 255), 0); };
export const decoRgb = (/** @type {number[]} */ c) => (cuesOn() && isCueGold(rgbHex(c)) ? [1, 0.62, 0.8] : c);
