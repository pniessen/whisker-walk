// DEFAULT: ON for everyone in a browser; ?aurora=0 turns it off.
// The Aurora Ice Bay switch: its map spot, catalog row, Snowville's north signpost and the bay's own way back are all behind it.
// UNDO: change `!== '0'` on the return line below to `=== '1'` (the old default, ON only with ?aurora=1).
// The same address starts a solo walk there (src/devworlds.js). Without an address bar (node tests) it stays off unless forced. A forced value (setAurora) always wins.
/** @type {boolean | null} */
let forced = null;

export function auroraOn() {
  if (forced !== null) return forced;
  try {
    const search = globalThis.location?.search;
    return typeof search === 'string' && new URLSearchParams(search).get('aurora') !== '0';
  } catch {
    return false;
  }
}

export function setAurora(/** @type {unknown} */ value) {
  forced = value === null || value === undefined ? null : !!value;
}
