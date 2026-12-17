// Scenes flag: ?scenes=1 turns on cutscenes, behind a feature flag for slice 1.
// DEFAULT: OFF (?scenes=1 turns it on); developer and testing shortcut.
// Read at call time, never at import time.

/** @type {boolean | null} */ let forced = null;

export function scenesOn() {
  if (forced !== null) return forced;
  try {
    const search = globalThis.location?.search;
    return typeof search === 'string' && new URLSearchParams(search).get('scenes') === '1';
  } catch {
    return false;
  }
}

export function setScenes(/** @type {unknown} */ value) {
  forced = value === null || value === undefined ? null : !!value;
}

// "Watch again" from the journal (home base, homebaseclick.js): a one-shot request, in memory and never saved. The next walk
// start takes it (placestory/hook.js startPlaceStory), whatever place that walk is in, so a request never waits for a later walk.
/** @type {{ place: string, id: string } | null} */ let replay = null;
/** @param {string} place @param {string} id */
export function requestReplay(place, id) { replay = { place, id }; }
/** @param {string} place @returns {string | null} the scene id to watch in this walk, or null */
export function takeReplay(place) {
  const r = replay;
  replay = null;
  return r && r.place === place ? r.id : null;
}
