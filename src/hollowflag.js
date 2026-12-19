// DEFAULT: OFF until the owner has seen the pictures.
// Harvest Hollow's story (Burdock's Long Sleep, src/placestory/hollow/): ?hollow=1 EXPLICITLY in the address (the place itself is the same dev switch, src/devworlds.js).
/** @type {boolean | null} */
let forced = null;

export function hollowOn() {
  if (forced !== null) return forced;
  try {
    const search = globalThis.location?.search;
    return typeof search === 'string' && new URLSearchParams(search).get('hollow') === '1';
  } catch {
    return false;
  }
}

export function setHollow(/** @type {unknown} */ value) {
  forced = value === null || value === undefined ? null : !!value;
}
