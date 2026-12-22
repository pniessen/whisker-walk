// DEFAULT: OFF; ?landscape=1 turns on the one world map grouped by landscape (being built; docs/superpowers/specs/2026-12-21-landscape-map-design.md).
// UNDO: nothing to undo while it is off. Without an address bar (node tests) it stays off unless forced. A forced value (setLandscape) always wins.
/** @type {boolean | null} */
let forced = null;

export function landscapeOn() {
  if (forced !== null) return forced;
  try {
    const search = globalThis.location?.search;
    return typeof search === 'string' && new URLSearchParams(search).get('landscape') === '1';
  } catch {
    return false;
  }
}

export function setLandscape(/** @type {unknown} */ value) {
  forced = value === null || value === undefined ? null : !!value;
}
