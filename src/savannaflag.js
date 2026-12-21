// DEFAULT: ON for everyone in a browser; ?savanna=0 turns it off. (The owner approved it in chat, 2026-12-20.)
// The Sunset Savanna switch: the catalog row, its map circle, the River's west signpost, its story card and the walk are all behind it
// (src/edition.js areaShown, src/gateways.js liveEndsFor, src/worldwalk/landset.js, src/placestory/hook.js).
// UNDO: change `!== '0'` on the return line below to `=== '1'` (the old default, ON only with ?savanna=1).
// Without an address bar (node tests) it stays off unless a test forces it. A forced value (setSavanna) always wins.
// The developer shortcut (walk.js beginWalkFromHomebase): ?savanna=1 EXPLICITLY in the address still starts a solo walk in Savanna, never in a room.
/** @type {boolean | null} */ let forced = null;

export function savannaOn() {
  if (forced !== null) return forced;
  try {
    const search = globalThis.location?.search;
    return typeof search === 'string' && new URLSearchParams(search).get('savanna') !== '0';
  } catch {
    return false;
  }
}

export function setSavanna(/** @type {unknown} */ value) {
  forced = value === null || value === undefined ? null : !!value;
}

export function savannaShortcut() {
  return savannaOn();
}
