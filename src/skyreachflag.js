// The Skyreach switch (the glide prototype, docs/superpowers/specs/2026-12-09-skyreach-design.md section 7): the OPPOSITE of the Moon's.
// OFF unless the address has ?skyreach=1 (?skyreach=b is the same switch, arriving on ledge B). No catalog row, map circle, gate or save key:
// the address is the only way in, so a child on a normal address never sees it. Read at call time, never at import. A test forces it with setSkyreach.
/** @type {boolean | null} */ let forced = null;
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
  if (forced !== null) return forced;
  const v = value();
  return v === '1' || v === 'b';
}

// Where she arrives: ledge B (facing west, back at A) for ?skyreach=b, else null (the spawn, on A). The same spot as SKYREACH_ARRIVE_B in
// world/skyreachplan.js (a test pins it); it lives here so start-up does not carry the plan.
export function skyreachArrive() {
  return value() === 'b' ? { x: 36, z: 1.5, yaw: Math.PI / 2 } : null;
}
