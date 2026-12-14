// DEFAULT: OFF unless the address has ?venice=1. The Venice switch (S1-S3 builds).
// Until S3 lands, Venice is OFF for everyone: ?venice=1 turns it on (the catalog row, its map circle and the Docks' gate are all behind it:
// src/edition.js areaShown, src/teleport.js liveTeleEnds). The story milestone (S3) flips the default to on (?venice=0 then turns it off).
// Without an address bar (node tests) it stays off unless a test forces it.
/** @type {boolean | null} */ let forced = null;
export function veniceOn() {
  if (forced !== null) return forced;
  try {
    const search = globalThis.location?.search;
    return typeof search === 'string' && new URLSearchParams(search).get('venice') === '1';
  } catch {
    return false;
  }
}
/** @param {unknown} value */
export function setVenice(value) {
  forced = value === null || value === undefined ? null : !!value;
}
