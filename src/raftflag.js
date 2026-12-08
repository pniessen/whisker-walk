// The Driftwood Raft's switch (docs/superpowers/specs/2026-12-07-third-arc-options.md, option A): OFF unless the page was
// loaded with ?raft=1. Off, the Seaside has no story: nothing is fetched, written or shown. Start-up code, read at call time. A test forces it with setRaftForced.
/** @type {boolean | null} */ let forced = null;
export function raftOn() {
  if (forced !== null) return forced;
  try {
    return new URLSearchParams(globalThis.location?.search ?? '').get('raft') === '1';
  } catch {
    return false;
  }
}
export function setRaftForced(/** @type {boolean | null} */ v) { forced = v; }
