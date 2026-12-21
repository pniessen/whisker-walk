// DEFAULT: ON for everyone in a browser; ?alpine=0 turns it off. (The owner approved it in chat, 2026-12-20.)
// The Alpine Village switch: the catalog row, its map circle, Snowville's west signpost, its story (The Bells of the Village) and the walk are all behind it.
// UNDO: change `!== '0'` on the return line below to `=== '1'` (the old default, ON only with ?alpine=1).
// Without an address bar (node tests) it stays off unless a test forces it. A forced value (setAlpine) always wins.
// The developer shortcut (src/devworlds.js): ?alpine=1 EXPLICITLY in the address still starts a solo walk there.
/** @type {boolean | null} */ let forced = null;
export function alpineOn() {
  if (forced !== null) return forced;
  try {
    const search = globalThis.location?.search;
    return typeof search === 'string' && new URLSearchParams(search).get('alpine') !== '0';
  } catch {
    return false;
  }
}
/** @param {unknown} value */
export function setAlpine(value) {
  forced = value === null || value === undefined ? null : !!value;
}
