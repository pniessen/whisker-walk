// DEFAULT: ON for everyone in a browser; ?hollow=0 turns it off. (The owner approved it in chat, 2026-12-20.)
// The Harvest Hollow switch: the catalog row, its map circle, the River's south signpost, its story card (Burdock's Long Sleep, src/placestory/hollow/) and the walk are all behind it
// (src/edition.js areaShown, src/gateways.js liveEndsFor, src/placestory/hook.js).
// UNDO: change `!== '0'` on the return line below to `=== '1'` (the old default, ON only with ?hollow=1).
// Without an address bar (node tests) it stays off unless a test forces it. A forced value (setHollow) always wins.
// The developer shortcut (src/devworlds.js): ?hollow=1 EXPLICITLY in the address still starts a solo walk in the Hollow, never in a room.
/** @type {boolean | null} */
let forced = null;

export function hollowOn() {
  if (forced !== null) return forced;
  try {
    const search = globalThis.location?.search;
    return typeof search === 'string' && new URLSearchParams(search).get('hollow') !== '0';
  } catch {
    return false;
  }
}

export function setHollow(/** @type {unknown} */ value) {
  forced = value === null || value === undefined ? null : !!value;
}
