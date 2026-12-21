// DEFAULT: OFF until the owner has seen the pictures.
// Fjord Harbour on the maps and its way in: ?fjord=1 EXPLICITLY in the address (the place itself is the same dev switch, src/devworlds.js).
/** @type {boolean | null} */
let forced = null;

export function fjordOn() {
  if (forced !== null) return forced;
  try {
    const search = globalThis.location?.search;
    return typeof search === 'string' && new URLSearchParams(search).get('fjord') === '1';
  } catch {
    return false;
  }
}

export function setFjord(/** @type {unknown} */ value) {
  forced = value === null || value === undefined ? null : !!value;
}
