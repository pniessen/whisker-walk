// DEFAULT: ON for everyone in a browser; ?lands=0 turns it off.
// The second lands on the bigger map: every land besides the Home Land opens to its name and a calm line even with no places (2-D plate), and the walkable map's bar has a Lands button.
// UNDO: change `!== '0'` on the return line below to `=== '1'` (ON only with ?lands=1).
// Without an address bar (node tests) it stays off unless forced. A forced value (setLands) always wins.
/** @type {boolean | null} */
let forced = null;

export function landsOn() {
  if (forced !== null) return forced;
  try {
    const search = globalThis.location?.search;
    return typeof search === 'string' && new URLSearchParams(search).get('lands') !== '0';
  } catch {
    return false;
  }
}

export function setLands(/** @type {unknown} */ value) {
  forced = value === null || value === undefined ? null : !!value;
}
