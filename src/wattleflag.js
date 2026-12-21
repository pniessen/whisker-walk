// DEFAULT: ON for everyone in a browser; ?wattle=0 turns it off.
// UNDO: change `!== '0'` on the return line below to `=== '1'` (the old default, ON only with ?wattle=1).
// The same address starts a solo walk there (src/devworlds.js). Without an address bar (node tests) it stays off unless forced. A forced value (setWattle) always wins.
/** @type {boolean | null} */
let forced = null;

export function wattleOn() {
  if (forced !== null) return forced;
  try {
    const search = globalThis.location?.search;
    return typeof search === 'string' && new URLSearchParams(search).get('wattle') !== '0';
  } catch {
    return false;
  }
}

export function setWattle(/** @type {unknown} */ value) {
  forced = value === null || value === undefined ? null : !!value;
}
