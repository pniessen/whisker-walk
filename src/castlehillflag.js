// DEFAULT: ON for everyone in a browser; ?castlehill=0 turns it off. (The owner approved it in chat, 2026-12-20.)
// The Castle Hill switch: the catalog row, its map circle, Juniper's balloon stop (src/tour/stops.js), its story card (The Supper Bell) and the walk are all behind it.
// UNDO: change `!== '0'` on the return line below to `=== '1'` (the old default, ON only with ?castlehill=1), and the same in the castlehill row of src/tour/stops.js.
// Without an address bar (node tests) it stays off unless a test forces it. A forced value (setCastlehill) always wins.
// The developer shortcut (src/devworlds.js): ?castlehill=1 EXPLICITLY in the address still starts a solo walk there.
/** @type {boolean | null} */ let forced = null;
export function castlehillOn() {
  if (forced !== null) return forced;
  try {
    const search = globalThis.location?.search;
    return typeof search === 'string' && new URLSearchParams(search).get('castlehill') !== '0';
  } catch {
    return false;
  }
}
/** @param {unknown} value */
export function setCastlehill(value) {
  forced = value === null || value === undefined ? null : !!value;
}
