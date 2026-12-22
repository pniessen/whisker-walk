// The ski hill switch: ?skihill=1 grows Snowville north into the cat ski area (docs/superpowers/specs/2026-12-10-cat-ski-area-design.md, slice 1).
// DEFAULT: OFF (?skihill=1 turns it on); the owner switches it on by default only after seeing it on a device. With it off Snowville is exactly as it was.
// Read at call time, never at import time, so one test file can build the same place both ways. Nothing here is saved.
/** @type {boolean | null} */ let forced = null;

export function skihillOn() {
  if (forced !== null) return forced;
  try {
    const search = globalThis.location?.search;
    return typeof search === 'string' && new URLSearchParams(search).get('skihill') === '1';
  } catch {
    return false;
  }
}

/** For tests and picture pages: true or false forces it, null goes back to the address bar. @param {unknown} value */
export function setSkihill(value) {
  forced = value === null || value === undefined ? null : !!value;
}
