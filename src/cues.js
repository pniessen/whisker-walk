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

// Twinkles for the place chunks (finds, story items): the builders are handed in by cuetakes.js (a walk chunk), so no place's download carries them.
/** @typedef {{ x: number, y?: number, z: number }} CuePt */
/** @typedef {{ add(o: unknown): void }} CueScene */
/** @typedef {{ set(id: string, at: CuePt | null | undefined): void, update(dt: number, cat: { x: number, z: number } | null | undefined): void, dispose(): void }} TakeMarks */
/** What a place tells about its finds: found (this walk's), the walk's log and the log's key for an id; y(x, z) its ground.
 * @typedef {{ reduced?: boolean, found: { has(id: string): boolean }, log?: { count(key: string): number } | null, key: (id: string) => string, y?: (x: number, z: number) => number }} FindOpts */
/** @type {{ takes?: (scene: CueScene, o: { reduced?: boolean }) => TakeMarks, finds?: (scene: CueScene, spots: Record<string, CuePt>, o: FindOpts) => { update(dt: number, cat: { x: number, z: number } | null | undefined): void, dispose(): void } | null }} */
export const takeKit = {};
/** A set of Twinkles (cuetakes.js createTakeMarks), or null with the flag off. */
export const takeMarks = (/** @type {CueScene} */ scene, /** @type {{ reduced?: boolean }} */ o) => (cuesOn() ? takeKit.takes?.(scene, o) ?? null : null);
/** A Twinkle on each find still to make (cuetakes.js createFindMarks), or null with the flag off. */
export const findMarks = (/** @type {CueScene} */ scene, /** @type {Record<string, CuePt>} */ spots, /** @type {FindOpts} */ o) => (cuesOn() ? takeKit.finds?.(scene, spots, o) ?? null : null);
