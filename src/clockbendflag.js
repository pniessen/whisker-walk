// DEFAULT: ON for everyone in a browser; ?clockbend=0 turns it off. (The owner approved it in chat, 2026-12-20.)
// The Clockbend switch: the catalog row, its map spot, Juniper's balloon stop (src/tour/stops.js), its story card (The Quiet Clock) and the walk are all behind it.
// UNDO: change `!== '0'` on the return line below to `=== '1'` (the old default, ON only with ?clockbend=1), and the same in the clockbend row of src/tour/stops.js.
// Without an address bar (node tests) it stays off unless a test forces it. A forced value (setClockbend) always wins.
// The developer shortcut (src/devworlds.js): ?clockbend=1 EXPLICITLY in the address still starts a solo walk there.
/** @type {boolean | null} */
let forced = null;

export function clockbendOn() {
  if (forced !== null) return forced;
  try {
    const search = globalThis.location?.search;
    return typeof search === 'string' && new URLSearchParams(search).get('clockbend') !== '0';
  } catch {
    return false;
  }
}

export function setClockbend(/** @type {unknown} */ value) {
  forced = value === null || value === undefined ? null : !!value;
}
