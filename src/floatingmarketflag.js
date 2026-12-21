// DEFAULT: ON for everyone in a browser; ?floatingmarket=0 turns it off.
// UNDO: change `!== '0'` on the return line below to `=== '1'` (the old default, ON only with ?floatingmarket=1).
// The same address starts a solo walk there (src/devworlds.js). Without an address bar (node tests) it stays off unless forced. A forced value (setFloatingmarket) always wins.
/** @type {boolean | null} */ let forced = null;
export function floatingmarketOn() {
  if (forced !== null) return forced;
  try {
    const search = globalThis.location?.search;
    return typeof search === 'string' && new URLSearchParams(search).get('floatingmarket') !== '0';
  } catch {
    return false;
  }
}
/** @param {unknown} value */
export function setFloatingmarket(value) {
  forced = value === null || value === undefined ? null : !!value;
}
