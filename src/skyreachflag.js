// DEFAULT: ON for everyone in a browser; ?skyreach=0 turns it off. (Skyreach's map step merged 2026-12-19.)
// The Skyreach switch: the catalog row and its map circle are behind it (src/edition.js areaShown, src/ui/territorymap.js).
// UNDO: change `!== '0'` on the return line below to `=== '1'` (the old default, ON only with ?skyreach=1).
// Without an address bar (node tests) it stays off unless a test forces it. A forced value (setSkyreach) always wins.
/** @type {boolean | null} */ let forced = null;
export function skyreachOn() {
  if (forced !== null) return forced;
  try {
    const search = globalThis.location?.search;
    return typeof search === 'string' && new URLSearchParams(search).get('skyreach') !== '0';
  } catch {
    return false;
  }
}
/** @param {unknown} value */
export function setSkyreach(value) {
  forced = value === null || value === undefined ? null : !!value;
}

const value = () => {
  try {
    const search = globalThis.location?.search;
    return typeof search === 'string' ? new URLSearchParams(search).get('skyreach') : null;
  } catch {
    return null;
  }
};

// The developer shortcut (walk.js beginWalkFromHomebase): true only when ?skyreach=1 (or =b) is EXPLICITLY in the address, or a test forces it.
export function skyreachShortcut() {
  const v = value();
  return v === '1' || v === 'b';
}

// Where she arrives: ledge B (facing west, back at A) for ?skyreach=b, else null (the spawn, on A). The same spot as SKYREACH_ARRIVE_B in
// world/skyreachplan.js (a test pins it); it lives here so start-up does not carry the plan.
export function skyreachArrive() {
  return value() === 'b' ? { x: 36, z: 1.5, yaw: Math.PI / 2 } : null;
}
