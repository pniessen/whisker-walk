// DEFAULT: ON for everyone in a browser; ?templegarden=0 turns it off.
// UNDO: change `!== '0'` on the return line below to `=== '1'` (the old default, ON only with ?templegarden=1).
// The same address starts a solo walk there (src/devworlds.js). Without an address bar (node tests) it stays off unless forced. A forced value (setTemplegarden) always wins.
/** @type {boolean | null} */
let forced = null;

export function templegardenOn() {
  if (forced !== null) return forced;
  try {
    const search = globalThis.location?.search;
    return typeof search === 'string' && new URLSearchParams(search).get('templegarden') !== '0';
  } catch {
    return false;
  }
}

export function setTemplegarden(/** @type {unknown} */ value) {
  forced = value === null || value === undefined ? null : !!value;
}
