// The Long Dry's switch (docs/superpowers/plans/2026-12-05-long-dry.md): ON for everyone since 2026-12-05 (the owner's call, once
// the fourth playthrough's fixes were live); ?longdry=0 turns it off for one page load. Start-up code, read at call time. A test forces it with setLongDryForced.
/** @type {boolean | null} */ let forced = null;
export function longDryOn() {
  if (forced !== null) return forced;
  try {
    return new URLSearchParams(globalThis.location?.search ?? '').get('longdry') !== '0';
  } catch {
    return true;
  }
}
export function setLongDryForced(/** @type {boolean | null} */ v) { forced = v; }
