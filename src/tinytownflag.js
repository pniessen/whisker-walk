// DEFAULT: OFF until the owner has seen the pictures.
// Tiny Town on the maps and its way in: ?tinytown=1 EXPLICITLY in the address (the place itself is the same dev switch, src/devworlds.js).
/** @type {boolean | null} */
let forced = null;

export function tinytownOn() {
  if (forced !== null) return forced;
  try {
    const search = globalThis.location?.search;
    return typeof search === 'string' && new URLSearchParams(search).get('tinytown') === '1';
  } catch {
    return false;
  }
}

export function setTinytown(/** @type {unknown} */ value) {
  forced = value === null || value === undefined ? null : !!value;
}
