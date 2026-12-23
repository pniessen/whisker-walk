// DEFAULT: OFF. Skyreach's parachute (the third cloud, its spiral updraft, the rack of chutes and the drift down) and the five toys that answer at once
// (world/skychutewrap.js) come only with ?skychute=1. Without an address bar (node tests) it stays off unless a test forces it. A forced value always wins.
/** @type {boolean | null} */ let forced = null;
export function skychuteOn() {
  if (forced !== null) return forced;
  try {
    const search = globalThis.location?.search;
    return typeof search === 'string' && new URLSearchParams(search).get('skychute') === '1';
  } catch {
    return false;
  }
}
/** @param {unknown} value */
export function setSkychute(value) {
  forced = value === null || value === undefined ? null : !!value;
}
