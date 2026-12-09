// Den style packs (docs/superpowers/specs/2026-12-09-den-style-packs-design.md), start-up side (tiny): the switch only.
// ?denpacks=1 turns it on in a browser, ?denpacks=0 off; with nothing in the address (the iOS app, node tests)
// DENPACKS_DEFAULT_ON decides. Read at call time, never at import. A test forces it with setDenPacksForced.
// With it off no pack row is sold or shown and the den is drawn as it always was.
// The save keeps a bought piece either way (src/denrecord.js): the switch hides, it never deletes.
export const DENPACKS_DEFAULT_ON = false;
/** @type {boolean | null} */ let forced = null;
export function setDenPacksForced(/** @type {boolean | null | undefined} */ v) { forced = v === null || v === undefined ? null : !!v; }
export function denPacksOn() {
  if (forced !== null) return forced;
  try {
    const q = new URLSearchParams(globalThis.location?.search ?? '').get('denpacks');
    return q === '0' ? false : q === '1' ? true : DENPACKS_DEFAULT_ON;
  } catch {
    return DENPACKS_DEFAULT_ON;
  }
}
