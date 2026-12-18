// DEFAULT: OFF. Dune Oasis is built behind ?dunes=1 until the owner has seen the pictures (docs/superpowers/specs/2026-12-09-dune-oasis-design.md section 7).
// The address bar's ?dunes=1 turns it on (and starts a solo walk there: src/devworlds.js reads the same address). Without an address bar (node tests) it stays off unless forced.
/** @type {boolean | null} */ let forced = null;
export function dunesOn() {
  if (forced !== null) return forced;
  try {
    const search = globalThis.location?.search;
    return typeof search === 'string' && new URLSearchParams(search).get('dunes') === '1';
  } catch {
    return false;
  }
}
/** @param {unknown} value */
export function setDunes(value) {
  forced = value === null || value === undefined ? null : !!value;
}

// The developer shortcut: ?dunes=1 EXPLICITLY in the address starts a solo walk there, either edition, never in a room. Never true just because the area is released.
export const dunesShortcut = dunesOn;
