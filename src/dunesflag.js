// DEFAULT: ON for everyone in a browser; ?dunes=0 turns it off. (The owner approved the foreign words, 2026-12-19.)
// The Dune Oasis switch: the catalog row, its map circle and the walk are all behind it (src/edition.js areaShown,
// src/worldmap.js, src/teleport.js). UNDO: change `!== '0'` on the return line below to `=== '1'` (the old default, ON only with ?dunes=1).
// Without an address bar (node tests) it stays off unless a test forces it. A forced value (setDunes) always wins.
/** @type {boolean | null} */ let forced = null;
export function dunesOn() {
  if (forced !== null) return forced;
  try {
    const search = globalThis.location?.search;
    return typeof search === 'string' && new URLSearchParams(search).get('dunes') !== '0';
  } catch {
    return false;
  }
}
// The Dune Oasis picture (its map icon and passport stamp) is shown unless ?dunes=0 is in the address: with no address bar at
// all (node tests) it is shown, so every region member has a picture. In a browser this is the same as dunesOn().
export function dunesIconOn() {
  if (forced !== null) return forced;
  try {
    const loc = globalThis.location;
    if (!loc) return true;
    return typeof loc.search !== 'string' || new URLSearchParams(loc.search).get('dunes') !== '0';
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
