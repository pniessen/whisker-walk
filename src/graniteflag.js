// DEFAULT: ON for everyone in a browser; ?granite=0 turns it off. (The place is fully built on main, map step merged.)
// The Granite Valley switch: the catalog row, its map circle, the place walk, and the River's signpost are all behind it (src/edition.js areaShown,
// src/gateways.js liveEndsFor). UNDO: change `!== '0'` on the return line below to `=== '1'` (the old default, ON only with ?granite=1).
// Without an address bar (node tests) it stays off unless a test forces it. A forced value (setGranite) always wins.
/** @type {boolean | null} */ let forced = null;
export function graniteOn() {
  if (forced !== null) return forced;
  try {
    const search = globalThis.location?.search;
    return typeof search === 'string' && new URLSearchParams(search).get('granite') !== '0';
  } catch {
    return false;
  }
}
/** @param {unknown} value */
export function setGranite(value) {
  forced = value === null || value === undefined ? null : !!value;
}
