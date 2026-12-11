// The Harvest Hollow switch: ?hollow=1 (or a test's setHollow(true)) puts the Hollow on the maps and gives it a way in (the catalog row's `flag: 'hollow'`: src/edition.js areaShown,
// src/gateways.js liveEndsFor, src/worldmap.js FLAGGED_GATEWAYS). OFF for everyone else, in a browser and in node tests. Read at call time, never at import.
/** @type {boolean | null} */ let forced = null;
export function hollowOn() {
  if (forced !== null) return forced;
  try {
    const search = globalThis.location?.search;
    return typeof search === 'string' && new URLSearchParams(search).get('hollow') === '1';
  } catch {
    return false;
  }
}
/** @param {unknown} value */
export function setHollow(value) {
  forced = value === null || value === undefined ? null : !!value;
}
