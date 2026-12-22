// DEFAULT: the leafy trees (clustered crowns, real trunks) for everyone; ?trees=old shows the old smooth-blob trees (src/world/treesold.js).
// UNDO for good: make treesOld() return true. A forced value (setTreesOld) always wins, so tests can build either.
/** @type {boolean | null} */
let forced = null;

export function treesOld() {
  if (forced !== null) return forced;
  try {
    const search = globalThis.location?.search;
    return typeof search === 'string' && new URLSearchParams(search).get('trees') === 'old';
  } catch {
    return false;
  }
}

export function setTreesOld(/** @type {unknown} */ value) {
  forced = value === null || value === undefined ? null : !!value;
}
