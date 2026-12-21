// DEFAULT: ON for everyone in a browser; ?silverleaf=0 turns it off.
// The Greece (Silverleaf) switch: its map spot, catalog row, Juniper's balloon stop (src/tour/stops.js), story and walk are all behind it.
// UNDO: change `!== '0'` on the return line below to `=== '1'` (the old default, ON only with ?silverleaf=1), and the same in the silverleaf row of src/tour/stops.js.
// The same address starts a solo walk there (src/devworlds.js). Without an address bar (node tests) it stays off unless forced. A forced value (setSilverleaf) always wins.
/** @type {boolean | null} */ let forced = null;
export function silverleafOn() {
  if (forced !== null) return forced;
  try {
    const search = globalThis.location?.search;
    return typeof search === 'string' && new URLSearchParams(search).get('silverleaf') !== '0';
  } catch {
    return false;
  }
}
/** @param {unknown} value */
export function setSilverleaf(value) {
  forced = value === null || value === undefined ? null : !!value;
}
