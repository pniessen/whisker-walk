// DEFAULT: OFF until the owner has seen the pictures.
// The Great Wall's story (Momo and the Cold Beacons, src/placestory/greatwall/): ?greatwall=1 EXPLICITLY in the address (the place itself is the same dev switch, src/devworlds.js).
/** @type {boolean | null} */
let forced = null;

export function greatwallOn() {
  if (forced !== null) return forced;
  try {
    const search = globalThis.location?.search;
    return typeof search === 'string' && new URLSearchParams(search).get('greatwall') === '1';
  } catch {
    return false;
  }
}

export function setGreatwall(/** @type {unknown} */ value) {
  forced = value === null || value === undefined ? null : !!value;
}
