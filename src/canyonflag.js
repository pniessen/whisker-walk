// DEFAULT: ON for everyone in a browser; ?canyon=0 turns it off. (The owner approved it in chat, 2026-12-20.)
// UNDO: change `!== '0'` on the return line below to `=== '1'` (the old default, ON only with ?canyon=1).
// ?canyon=1 EXPLICITLY in the address still starts a solo walk there (src/devworlds.js); from the map the cat walks there by the Docks south-west road.
// Without an address bar (node tests) it stays off unless a test forces it. A forced value (setCanyon) always wins.
/** @type {boolean | null} */ let forced = null;
export function canyonOn() {
  if (forced !== null) return forced;
  try {
    const search = globalThis.location?.search;
    return typeof search === 'string' && new URLSearchParams(search).get('canyon') !== '0';
  } catch {
    return false;
  }
}
/** @param {unknown} value */
export function setCanyon(value) {
  forced = value === null || value === undefined ? null : !!value;
}
