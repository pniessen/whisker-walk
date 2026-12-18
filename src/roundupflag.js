// Gaffer's Round-up's switch (docs/superpowers/specs/2026-12-09-bonus-episodes-design.md, episode A): OFF unless the page was loaded with
// ?roundup=1, until the kids have played it. Off, the Farm has no story: nothing is fetched, written or shown. Start-up code, read at call
// time. A test forces it with setRoundupForced.
/** @type {boolean | null} */ let forced = null;
export function roundupOn() {
  if (forced !== null) return forced;
  try {
    return new URLSearchParams(globalThis.location?.search ?? '').get('roundup') === '1';
  } catch {
    return false;
  }
}
export function setRoundupForced(/** @type {boolean | null} */ v) { forced = v; }
