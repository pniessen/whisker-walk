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
