// Pocket and the Snow's switch (docs/superpowers/specs/2026-12-09-bonus-episodes-design.md, episode C): OFF unless the page was loaded with
// ?pocket=1, until the kids have played it. Off, Snowville has no story: nothing is fetched, written or shown. Start-up code, read at call
// time. A test forces it with setPocketForced.
/** @type {boolean | null} */ let forced = null;
export function pocketOn() {
  if (forced !== null) return forced;
  try {
    return new URLSearchParams(globalThis.location?.search ?? '').get('pocket') === '1';
  } catch {
    return false;
  }
}
export function setPocketForced(/** @type {boolean | null} */ v) { forced = v; }
