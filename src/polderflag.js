// DEFAULT: ON for everyone in a browser; ?polder=0 turns it off. (The owner approved it in chat, 2026-12-21.)
// The Tulip Polder switch: its catalog row, map spot, region, icon, Juniper's balloon stop, its story card (The Storks Come Home) and the walk are all behind it (src/edition.js areaShown, src/tour/stops.js).
// UNDO: change `!== '0'` on the return line below to `=== '1'` (the old default, ON only with ?polder=1), and the same in the polder row of src/tour/stops.js.
// Without an address bar (node tests) it stays off unless a test forces it. A forced value (setPolder) always wins.
// The developer shortcut (src/devworlds.js): ?polder=1 EXPLICITLY in the address still starts a solo walk in the polder.
/** @type {boolean | null} */ let forced = null;
export function polderOn() {
  if (forced !== null) return forced;
  try {
    const search = globalThis.location?.search;
    return typeof search === 'string' && new URLSearchParams(search).get('polder') !== '0';
  } catch {
    return false;
  }
}
/** @param {unknown} value */
export function setPolder(value) {
  forced = value === null || value === undefined ? null : !!value;
}
