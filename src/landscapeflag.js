// DEFAULT: ON for everyone in a browser; ?landscape=0 gives back the old maps (docs/superpowers/specs/2026-12-21-landscape-map-design.md).
// UNDO: change `!== '0'` on the return line below to `=== '1'` (the old default, ON only with ?landscape=1).
// Without an address bar (node tests) it stays off unless forced. A forced value (setLandscape) always wins.
/** @type {boolean | null} */
let forced = null;

export function landscapeOn() {
  if (forced !== null) return forced;
  try {
    const search = globalThis.location?.search;
    return typeof search === 'string' && new URLSearchParams(search).get('landscape') !== '0';
  } catch {
    return false;
  }
}

export function setLandscape(/** @type {unknown} */ value) {
  forced = value === null || value === undefined ? null : !!value;
}
