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
