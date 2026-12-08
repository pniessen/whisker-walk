// The den's Upstairs (paw sink B, room 1: docs/superpowers/specs/2026-12-07-bigger-den-design.md section 7), start-up side (tiny):
// the switch only. ?upstairs=1 turns it on in a browser, ?upstairs=0 off; with nothing in the address (the iOS app, node tests)
// UPSTAIRS_DEFAULT_ON decides. Read at call time, never at import. A test forces it with setUpstairsForced.
// With it off the den's painted door stays painted, nothing upstairs is reachable and no room or room piece is sold.
// The save keeps a bought room and its pieces either way (src/denrecord.js): the switch hides, it never deletes.
export const UPSTAIRS_DEFAULT_ON = false;
/** @type {boolean | null} */ let forced = null;
export function setUpstairsForced(/** @type {boolean | null | undefined} */ v) { forced = v === null || v === undefined ? null : !!v; }
export function upstairsOn() {
  if (forced !== null) return forced;
  try {
    const q = new URLSearchParams(globalThis.location?.search ?? '').get('upstairs');
    return q === '0' ? false : q === '1' ? true : UPSTAIRS_DEFAULT_ON;
  } catch {
    return UPSTAIRS_DEFAULT_ON;
  }
}
