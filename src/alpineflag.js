// DEFAULT: OFF until the owner has seen the pictures.
// Alpine Village on the maps and its way in: ?alpine=1 EXPLICITLY in the address (the place itself is the same dev switch, src/devworlds.js).
/** @type {boolean | null} */
let forced = null;

export function alpineOn() {
  if (forced !== null) return forced;
  try {
    const search = globalThis.location?.search;
    return typeof search === 'string' && new URLSearchParams(search).get('alpine') === '1';
  } catch {
    return false;
  }
}

export function setAlpine(/** @type {unknown} */ value) {
  forced = value === null || value === undefined ? null : !!value;
}
