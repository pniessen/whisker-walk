// DEFAULT: OFF everywhere; ?granite=1 turns it on (and starts a solo walk there, src/devworlds.js).
// The Granite Valley switch: the catalog row, its circle on the world map, its stop and road on the walkable map and the River's signpost are all behind it
// (src/edition.js areaShown, src/gateways.js liveEndsFor). Without an address bar (node tests) it stays off unless a test forces it. A forced value (setGranite) always wins.
/** @type {boolean | null} */ let forced = null;
export function graniteOn() {
  if (forced !== null) return forced;
  try {
    const search = globalThis.location?.search;
    return typeof search === 'string' && new URLSearchParams(search).get('granite') === '1';
  } catch {
    return false;
  }
}
/** @param {unknown} value */
export function setGranite(value) {
  forced = value === null || value === undefined ? null : !!value;
}
