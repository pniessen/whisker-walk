// The cue language's palette and switch (docs/superpowers/specs/2026-12-08-cue-language-design.md): the one place the colours of the marks are written.
// Start-up code, tiny (the corner map's pin reads it). The builders that draw the marks are in cuemarks.js. On by default; ?cues=0 turns it off (cuesOn).
export const CUE = Object.freeze({ take: 0xffc83c, go: 0xffd466, call: 0xe7f3ff, trail: 0x35d3e6 });
/** The palette as CSS, for 2D canvases (the map pin). */
export const cueCss = (/** @type {number} */ n) => '#' + n.toString(16).padStart(6, '0');

/** @type {boolean | null} */ let forced = null;
export const setCuesForced = (/** @type {boolean | null | undefined} */ v) => { forced = v === null || v === undefined ? null : !!v; };
/** On by default; ?cues=0 turns the cue language off (?cues=1 is harmless). Read at call time. */
export function cuesOn() {
  if (forced !== null) return forced;
  try { return new URLSearchParams(globalThis.location?.search ?? '').get('cues') !== '0'; } catch { return true; }
}

// Twinkles for the place chunks (finds, story items): the builders are handed in by cuetakes.js (a walk chunk), so no place's download carries them.
/** @typedef {{ x: number, y?: number, z: number }} CuePt */
/** @typedef {{ add(o: unknown): void }} CueScene */
/** @typedef {{ cls?: 0|1|2|3|4, task?: string, next?: boolean, reach?: number }} HintTag */
/** @typedef {{ set(id: string, at: CuePt | null | undefined, tag?: HintTag): void, update(dt: number, cat: { x: number, z: number } | null | undefined): void, dispose(): void }} TakeMarks */
/** What a place tells about its finds: found (this walk's), the walk's log and the log's key for an id; y(x, z) its ground; marksLost true if cue chunks failed to arrive.
 * @typedef {{ reduced?: boolean, found: { has(id: string): boolean }, log?: { count(key: string): number } | null, key: (id: string) => string, y?: (x: number, z: number) => number, marksLost?: () => boolean }} FindOpts */
/** @type {{ takes?: (scene: CueScene, o: { reduced?: boolean }) => TakeMarks, finds?: (scene: CueScene, spots: Record<string, CuePt>, o: FindOpts) => { update(dt: number, cat: { x: number, z: number } | null | undefined): void, dispose(): void } | null }} */
export const takeKit = {};
/** A set of Twinkles (cuetakes.js createTakeMarks), or null with ?cues=0. */
export const takeMarks = (/** @type {CueScene} */ scene, /** @type {{ reduced?: boolean }} */ o) => (cuesOn() ? takeKit.takes?.(scene, o) ?? null : null);
/** A Twinkle on each find still to make (cuetakes.js createFindMarks), or null with ?cues=0. */
export const findMarks = (/** @type {CueScene} */ scene, /** @type {Record<string, CuePt>} */ spots, /** @type {FindOpts} */ o) => (cuesOn() ? takeKit.finds?.(scene, spots, o) ?? null : null);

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
