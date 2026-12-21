// DEFAULT: OFF. Rock Canyon is built behind ?canyon=1 until the owner has seen the pictures.
// The address bar's ?canyon=1 turns it on (and starts a solo walk there: src/devworlds.js reads the same address; from the map the cat walks there by the Docks south-west road). Without an address bar (node tests) it stays off unless forced.
/** @type {boolean | null} */ let forced = null;
export function canyonOn() {
  if (forced !== null) return forced;
  try {
    const search = globalThis.location?.search;
    return typeof search === 'string' && new URLSearchParams(search).get('canyon') === '1';
  } catch {
    return false;
  }
}
/** @param {unknown} value */
export function setCanyon(value) {
  forced = value === null || value === undefined ? null : !!value;
}
