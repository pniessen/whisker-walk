// The Moonflower's switch (docs/superpowers/specs/2026-12-09-bonus-episodes-design.md, episode B): OFF unless the page was loaded
// with ?moonflower=1, until the children have played it. Off, the Greenhouse has no story: nothing is fetched, written or shown.
// Start-up code, read at call time. A test forces it with setMoonflowerForced.
/** @type {boolean | null} */ let forced = null;
export function moonflowerOn() {
  if (forced !== null) return forced;
  try {
    return new URLSearchParams(globalThis.location?.search ?? '').get('moonflower') === '1';
  } catch {
    return false;
  }
}
export function setMoonflowerForced(/** @type {boolean | null} */ v) { forced = v; }
