// DEFAULT: ON for everyone in a browser; ?bamboo=0 turns it off.
// Bamboo Mist on the maps and its way in (the Jungle Lodge signpost): its map spot, catalog row, story and walk are all behind this switch.
// UNDO: change `!== '0'` on the return line below to `=== '1'` (the old default, ON only with ?bamboo=1).
// The same address starts a solo walk there (src/devworlds.js). Without an address bar (node tests) it stays off unless forced. A forced value (setBamboo) always wins.
/** @type {boolean | null} */
let forced = null;

export function bambooOn() {
  if (forced !== null) return forced;
  try {
    const search = globalThis.location?.search;
    return typeof search === 'string' && new URLSearchParams(search).get('bamboo') !== '0';
  } catch {
    return false;
  }
}

export function setBamboo(/** @type {unknown} */ value) {
  forced = value === null || value === undefined ? null : !!value;
}
