// DEFAULT: ON for everyone in a browser; ?terraces=0 turns it off. (The owner approved the foreign words, 2026-12-19.)
// The Terraces switch: the catalog row, its map circle, the story and the walk are all behind it (src/edition.js areaShown,
// src/tour/stops.js, src/placestory/hook.js storyRow). UNDO: change `!== '0'` on the return line below to `=== '1'` (the old default, ON only with ?terraces=1).
// Without an address bar (node tests) it stays off unless a test forces it. A forced value (setTerraces) always wins.
/** @type {boolean | null} */
let forced = null;

export function terracesOn() {
  if (forced !== null) return forced;
  try {
    const search = globalThis.location?.search;
    return typeof search === 'string' && new URLSearchParams(search).get('terraces') !== '0';
  } catch {
    return false;
  }
}

export function setTerraces(/** @type {unknown} */ value) {
  forced = value === null || value === undefined ? null : !!value;
}
