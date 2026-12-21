// DEFAULT: OFF. The Floating Market is built behind ?floatingmarket=1 until the owner has seen the pictures (docs/superpowers/specs/2026-12-10-floating-market-design.md).
// The address bar's ?floatingmarket=1 turns it on (and starts a solo walk there: src/devworlds.js reads the same address; from the map the cat walks there by the River's north road). Without an address bar (node tests) it stays off unless forced.
/** @type {boolean | null} */ let forced = null;
export function floatingmarketOn() {
  if (forced !== null) return forced;
  try {
    const search = globalThis.location?.search;
    return typeof search === 'string' && new URLSearchParams(search).get('floatingmarket') === '1';
  } catch {
    return false;
  }
}
/** @param {unknown} value */
export function setFloatingmarket(value) {
  forced = value === null || value === undefined ? null : !!value;
}
