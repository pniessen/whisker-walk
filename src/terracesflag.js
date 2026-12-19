// DEFAULT: OFF until the owner has seen the pictures.
// Andean Terraces' story (Quilla and the hiding cloud, src/placestory/terraces/): ?terraces=1 EXPLICITLY in the address (the place itself is the same dev switch, src/devworlds.js).
/** @type {boolean | null} */
let forced = null;

export function terracesOn() {
  if (forced !== null) return forced;
  try {
    const search = globalThis.location?.search;
    return typeof search === 'string' && new URLSearchParams(search).get('terraces') === '1';
  } catch {
    return false;
  }
}

export function setTerraces(/** @type {unknown} */ value) {
  forced = value === null || value === undefined ? null : !!value;
}
