// DEFAULT: ON for everyone in a browser; ?tidepoolcove=0 turns it off.
// UNDO: change `!== '0'` on the return line below to `=== '1'` (the old default, ON only with ?tidepoolcove=1).
// The same address starts a solo walk there (src/devworlds.js). Without an address bar (node tests) it stays off unless forced. A forced value (setTidepoolcove) always wins.
/** @type {boolean | null} */
let forced = null;

export function tidepoolcoveOn() {
  if (forced !== null) return forced;
  try {
    const search = globalThis.location?.search;
    return typeof search === 'string' && new URLSearchParams(search).get('tidepoolcove') !== '0';
  } catch {
    return false;
  }
}

export function setTidepoolcove(/** @type {unknown} */ value) {
  forced = value === null || value === undefined ? null : !!value;
}
