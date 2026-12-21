// DEFAULT: OFF. Greece (Silverleaf) is on the maps only while ?silverleaf=1 is in the address (the map step; docs/new-world.md).
// The same switch starts a solo walk there (src/devworlds.js reads the same address). Without an address bar (node tests) it stays off unless forced.
/** @type {boolean | null} */ let forced = null;
export function silverleafOn() {
  if (forced !== null) return forced;
  try {
    const search = globalThis.location?.search;
    return typeof search === 'string' && new URLSearchParams(search).get('silverleaf') === '1';
  } catch {
    return false;
  }
}
/** @param {unknown} value */
export function setSilverleaf(value) {
  forced = value === null || value === undefined ? null : !!value;
}
