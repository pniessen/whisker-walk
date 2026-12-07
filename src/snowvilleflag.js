// DEFAULT: ON in a browser (?snowville=0 turns it off); OFF in node tests unless forced. Deliberately ON.
// N0 seam: ON by default in a browser; ?snowville=0 turns it off. Nothing visible reads it yet. Without an address bar (node tests) it stays off unless forced.
/** @type {boolean | null} */ let forced = null;
export function snowvilleOn() {
  if (forced !== null) return forced;
  try {
    const search = globalThis.location?.search;
    return typeof search === 'string' && new URLSearchParams(search).get('snowville') !== '0';
  } catch {
    return false;
  }
}
/** @param {unknown} value */
export function setSnowville(value) {
  forced = value === null || value === undefined ? null : !!value;
}

// The developer shortcut (walk.js beginWalkFromHomebase): ?snowville=1 EXPLICITLY in the address starts a solo walk in Snowville, either edition, never in a room.
// Never true just because the area is released.
export function snowvilleShortcut() {
  if (forced !== null) return forced;
  try {
    const search = globalThis.location?.search;
    return typeof search === 'string' && new URLSearchParams(search).get('snowville') === '1';
  } catch {
    return false;
  }
}
