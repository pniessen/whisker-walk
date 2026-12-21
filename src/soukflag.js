// DEFAULT: ON for everyone in a browser; ?souk=0 turns it off.
// The Marrakech Souk switch: its map spot, catalog row, the Market Square's east signpost, story and walk are all behind it.
// UNDO: change `!== '0'` on the return line below to `=== '1'` (the old default, ON only with ?souk=1).
// The same address starts a solo walk there (src/devworlds.js). Without an address bar (node tests) it stays off unless forced. A forced value (setSouk) always wins.
/** @type {boolean | null} */
let forced = null;

export function soukOn() {
  if (forced !== null) return forced;
  try {
    const search = globalThis.location?.search;
    return typeof search === 'string' && new URLSearchParams(search).get('souk') !== '0';
  } catch {
    return false;
  }
}

export function setSouk(/** @type {unknown} */ value) {
  forced = value === null || value === undefined ? null : !!value;
}
