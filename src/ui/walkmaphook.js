// The door to the walkable world map (src/worldwalk/, a lazy chunk). It is the default Change place. Two ways back to the pannable map
// (the owner's ask, 2026-12-06): WALK_MAP_FOR_EVERYONE = false turns it off on every device in one line, and ?map=old (or ?map=new)
// on one device is remembered there (localStorage 'ww-map'), so one visit switches that device for good. A device with no WebGL has no
// picture to walk, so it keeps the old map whatever. This is all start-up carries: the keeper (src/worldwalk/index.js createDoor) and the
// map itself arrive with the chunk, on the first look at Change place.
import { note } from '../diagnostics.js';
import { safeStorage } from '../safestorage.js';

/** The switch for everyone: false brings back the pannable map on every device (a device's own ?map=new still wins there). */
export const WALK_MAP_FOR_EVERYONE = true;
const MAP_KEY = 'ww-map';

/** @param {string} [search] @param {{ getItem(k: string): string | null, setItem(k: string, v: string): void }} [storage] */
export function walkMapOn(search = globalThis.location?.search ?? '', storage = safeStorage()) {
  const asked = /[?&]map=(old|new)\b/.exec(search)?.[1];
  if (asked) { try { storage.setItem(MAP_KEY, asked); } catch { /* a full or blocked store: this visit still follows the address */ } }
  const pick = asked ?? storage.getItem(MAP_KEY);
  const wanted = pick === 'old' ? false : pick === 'new' ? true : WALK_MAP_FOR_EVERYONE;
  return wanted && typeof globalThis.WebGLRenderingContext !== 'undefined';
}

/** @param {Parameters<typeof import('../worldwalk/index.js').createDoor>[0]} o */
export function createWalkMapDoor(o) {
  /** @type {Promise<ReturnType<typeof import('../worldwalk/index.js').createDoor>> | null} */ let door = null;
  /** @type {ReturnType<typeof import('../worldwalk/index.js').createDoor> | null} */ let kept = null; // the keeper, once it is here
  const ask = () => (door ??= import('../worldwalk/index.js').then((m) => (kept = m.createDoor(o))).catch((err) => { door = null; throw err; }));
  return {
    on: walkMapOn,
    /** What the frame holds until the chunk arrives. */
    html: '🗺️',
    mount() { ask().then((d) => { if (o.live()) d.mount(); }).catch((err) => note('ui', err)); },
    drop(/** @type {boolean} */ keep) { if (kept) kept.drop(keep); },
    depth: () => kept?.depth() ?? 0,
    back: () => kept?.back() ?? false,
  };
}
