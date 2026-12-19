// DEFAULT: ON for everyone in a browser; ?lakefen=0 turns it off. (Lake and Fen at Dusk is built and on the map.)
// The Lake and Fen switch: the catalog row, the map circle, the place and the walk are all behind it (src/edition.js areaShown,
// src/worldmap.js, src/teleport.js). UNDO: change `!== '0'` on the return line below to `=== '1'` (the old default, ON only with ?lakefen=1).
// Without an address bar (node tests) it stays off unless a test forces it. A forced value (setLakefen) always wins.
/** @type {boolean | null} */ let forced = null;
export function lakefenOn() {
  if (forced !== null) return forced;
  try {
    const search = globalThis.location?.search;
    return typeof search === 'string' && new URLSearchParams(search).get('lakefen') !== '0';
  } catch {
    return false;
  }
}
/** @param {unknown} value */
export function setLakefen(value) {
  forced = value === null || value === undefined ? null : !!value;
}
