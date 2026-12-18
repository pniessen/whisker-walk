// Elder cat motion: ?oldcat=1 turns it on (testing phase); ?oldcat=0 turns it off (after release, default will be on).
// DEFAULT: OFF until released (?oldcat=1 turns it on). OFF in node tests unless forced.
/** @type {boolean | null} */ let forced = null;
export function oldCatOn() {
  if (forced !== null) return forced;
  try {
    const search = globalThis.location?.search;
    return typeof search === 'string' && new URLSearchParams(search).get('oldcat') === '1';
  } catch {
    return false;
  }
}
/** @param {unknown} value */
export function setOldCat(value) {
  forced = value === null || value === undefined ? null : !!value;
}
