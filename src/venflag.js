// DEFAULT: ON for everyone in a browser; ?venice=0 turns it off. (The owner approved the Italian words, 2026-12-14.)
// The Venice switch: the catalog row, its map circle, the Docks' gate and the walk are all behind it (src/edition.js areaShown,
// src/teleport.js liveTeleEnds). UNDO: change `!== '0'` on the return line below to `=== '1'` (the old default, ON only with ?venice=1).
// Without an address bar (node tests) it stays off unless a test forces it. A forced value (setVenice) always wins.
/** @type {boolean | null} */ let forced = null;
export function veniceOn() {
  if (forced !== null) return forced;
  try {
    const search = globalThis.location?.search;
    return typeof search === 'string' && new URLSearchParams(search).get('venice') !== '0';
  } catch {
    return false;
  }
}
/** @param {unknown} value */
export function setVenice(value) {
  forced = value === null || value === undefined ? null : !!value;
}
