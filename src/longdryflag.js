// The Long Dry's switch (docs/superpowers/plans/2026-12-05-long-dry.md): OFF unless the address says ?longdry=1, until the story
// can be played to its end. Start-up code, read at call time. A test forces it with setLongDryForced.
/** @type {boolean | null} */ let forced = null;
export function longDryOn() {
  if (forced !== null) return forced;
  try {
    return new URLSearchParams(globalThis.location?.search ?? '').get('longdry') === '1';
  } catch {
    return false;
  }
}
export function setLongDryForced(/** @type {boolean | null} */ v) { forced = v; }
