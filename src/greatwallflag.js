// DEFAULT: ON for everyone in a browser; ?greatwall=0 turns it off. (The owner approved the foreign words, 2026-12-19.)
// The Great Wall switch: its catalog row, map circle and walk are all behind it (src/edition.js areaShown, src/worldmap.js GREATWALL).
// UNDO: change `!== '0'` on the return line below to `=== '1'` (the old default, ON only with ?greatwall=1).
// Without an address bar (node tests) it stays off unless a test forces it. A forced value (setGreatwall) always wins.
/** @type {boolean | null} */
let forced = null;

export function greatwallOn() {
  if (forced !== null) return forced;
  try {
    const search = globalThis.location?.search;
    return typeof search === 'string' && new URLSearchParams(search).get('greatwall') !== '0';
  } catch {
    return false;
  }
}

export function setGreatwall(/** @type {unknown} */ value) {
  forced = value === null || value === undefined ? null : !!value;
}
