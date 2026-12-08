// DEFAULT: ON in a browser (?crystal=0 turns it off); OFF in node tests unless forced.
// RELEASE (2026-11-26): ON for everyone in a browser; ?crystal=0 turns it off. Without an address bar (node tests) it stays off unless a test forces it.
// The Crystal Cave switch: ?crystal=1 (or a test's setCrystal(true)) starts a solo walk in the cave, either edition, never in a room.
// Until the gate hand-off (milestone C6) nothing a child sees offers it. Read at call time, never at import.
/** @type {boolean | null} */ let forced = null;
export function crystalOn() {
  if (forced !== null) return forced;
  try {
    const search = globalThis.location?.search;
    return typeof search === 'string' && new URLSearchParams(search).get('crystal') !== '0';
  } catch {
    return false;
  }
}
// For tests and harness pages: true or false forces it, null goes back to the address bar.
export function setCrystal(/** @type {unknown} */ value) {
  forced = value === null || value === undefined ? null : !!value;
}

// The developer shortcut (walk.js beginWalkFromHomebase): ?crystal=1 EXPLICITLY in the address starts a solo walk here. Never true just because the area is released.
export function crystalShortcut() {
  if (forced !== null) return forced;
  try {
    const search = globalThis.location?.search;
    return typeof search === 'string' && new URLSearchParams(search).get('crystal') === '1';
  } catch {
    return false;
  }
}

// The second story (the Echo Deep) switch. RELEASE (2026-11-28, owner decision): ON for everyone in a browser; ?deep=0 turns it off. Without an address bar (node tests) it stays off unless a test forces it.
/** @type {boolean | null} */ let deepForced = null;
export const crystalDeepOn = () => {
  if (deepForced !== null) return deepForced;
  const search = globalThis.location?.search;
  return typeof search === 'string' && !/[?&]deep=0(&|$)/.test(search);
};
export const setCrystalDeep = (/** @type {unknown} */ v) => { deepForced = v == null ? null : !!v; };
