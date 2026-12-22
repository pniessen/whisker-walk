// DEFAULT: OFF until the owner has seen the pictures.
// Stillwater Garden (Temple Garden) on the maps and its way in: ?templegarden=1 EXPLICITLY in the address (the place itself is the same dev switch, src/devworlds.js).
/** @type {boolean | null} */
let forced = null;

export function templegardenOn() {
  if (forced !== null) return forced;
  try {
    const search = globalThis.location?.search;
    return typeof search === 'string' && new URLSearchParams(search).get('templegarden') === '1';
  } catch {
    return false;
  }
}

export function setTemplegarden(/** @type {unknown} */ value) {
  forced = value === null || value === undefined ? null : !!value;
}
