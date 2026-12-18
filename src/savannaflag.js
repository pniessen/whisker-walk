// DEFAULT: OFF until the owner has seen the pictures.
// The developer shortcut (walk.js beginWalkFromHomebase): ?savanna=1 EXPLICITLY in the address starts a solo walk in Savanna, never in a room.
/** @type {boolean | null} */ let forced = null;

export function savannaOn() {
  if (forced !== null) return forced;
  try {
    const search = globalThis.location?.search;
    return typeof search === 'string' && new URLSearchParams(search).get('savanna') === '1';
  } catch {
    return false;
  }
}

export function setSavanna(/** @type {unknown} */ value) {
  forced = value === null || value === undefined ? null : !!value;
}

export function savannaShortcut() {
  return savannaOn();
}
