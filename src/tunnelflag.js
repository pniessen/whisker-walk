// The secret-tunnels switch (docs/superpowers/specs/2026-12-07-teleport-doors-design.md, owner decisions 2026-12-06): OFF for
// everyone until the owner's go; ?tunnels=1 turns it on. Read at call time, never at import time. Without an address bar
// (node tests) it stays off unless a test forces it with setTunnels.
/** @type {boolean | null} */ let forced = null;
export function tunnelsOn() {
  if (forced !== null) return forced;
  try {
    const search = globalThis.location?.search;
    return typeof search === 'string' && new URLSearchParams(search).get('tunnels') === '1';
  } catch {
    return false;
  }
}
export function setTunnels(value) {
  forced = value === null || value === undefined ? null : !!value;
}
