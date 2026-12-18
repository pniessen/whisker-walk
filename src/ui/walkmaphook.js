// The door to the walkable world map (src/worldwalk/, a lazy chunk). It is ON unless the player turns off "Walk-around map" in Settings
// (settings.walkMap, per device; the default since 2026-12-10, the owner's decision). ?map=new / ?map=old on the address set that switch and are remembered,
// and the old 'ww-map' key is read once and then removed. A device with no WebGL has no picture to walk, so it keeps the flat map
// whatever. The setting is read each time the picker opens, so a change needs no reload. This is all start-up carries: the keeper
// (src/worldwalk/index.js createDoor) and the map itself arrive with the chunk, on the first look at Change place.
import { note } from '../diagnostics.js';
import { readMemory } from '../render/adaptive.js';
import { safeStorage } from '../safestorage.js';
import { createSettings } from '../settings.js';

const MAP_KEY = 'ww-map';
/** @typedef {{ get(k: string): unknown, set(k: string, v: boolean | string): void }} WalkMapSettings */

/** @param {string} [search] @param {{ getItem(k: string): string | null, setItem(k: string, v: string): void, removeItem?(k: string): void }} [storage]
 * @param {WalkMapSettings} [settings] the live settings, so a write here is not undone by their cached copy */
export function walkMapOn(search = globalThis.location?.search ?? '', storage = safeStorage(), settings = createSettings(storage)) {
  const asked = /[?&]map=(old|new)\b/.exec(search)?.[1] ?? null;
  /** @type {string | null} */ let old = null; try { old = storage.getItem(MAP_KEY); } catch { /* a blocked store: nothing to carry over */ }
  const carry = asked ?? (old === 'new' || old === 'old' ? old : null);
  if (carry) { settings.set('walkMap', carry === 'new'); }
  if (old !== null) { try { storage.removeItem?.(MAP_KEY); } catch { /* left behind: read again, harmless */ } }
  return !!settings.get('walkMap') && typeof globalThis.WebGLRenderingContext !== 'undefined';
}

/**
 * The map's look: 'board' (the board-game style) or 'diorama' (today's, the default). ?mapstyle=board / ?mapstyle=diorama on the
 * address set it, remembered per device (settings.mapStyle); Settings has a "Map style" row for it.
 * @param {string} [search] @param {WalkMapSettings} [settings]
 */
export function walkMapStyle(search = globalThis.location?.search ?? '', settings = createSettings(safeStorage())) {
  const asked = /[?&]mapstyle=(board|diorama)\b/.exec(search)?.[1];
  if (asked) settings.set('mapStyle', asked);
  return settings.get('mapStyle') === 'board' ? 'board' : 'diorama';
}

/**
 * How the map shows places she cannot enter yet (a trial): 'all' (the default), 'next' or 'hidden'. ?maplocks=all|next|hidden on the
 * address sets it, remembered per device (settings.mapLocks).
 * @param {string} [search] @param {WalkMapSettings} [settings]
 */
export function walkMapLocks(search = globalThis.location?.search ?? '', settings = createSettings(safeStorage())) {
  const asked = /[?&]maplocks=(all|next|hidden)\b/.exec(search)?.[1];
  if (asked) settings.set('mapLocks', asked);
  const now = settings.get('mapLocks');
  return now === 'next' || now === 'hidden' ? now : 'all';
}

/** The list-first trial: ?maplist=first on the address opens Change place on the list (the map one tap away). Off otherwise; not remembered. */
export function walkMapListFirst(/** @type {string} */ search = globalThis.location?.search ?? '') {
  return /[?&]maplist=first\b/.test(search);
}

/** @param {Parameters<typeof import('../worldwalk/index.js').createDoor>[0] & { settings?: WalkMapSettings }} o */
export function createWalkMapDoor(o) {
  /** @type {Promise<ReturnType<typeof import('../worldwalk/index.js').createDoor>> | null} */ let door = null;
  /** @type {ReturnType<typeof import('../worldwalk/index.js').createDoor> | null} */ let kept = null; // the keeper, once it is here
  let addressSeen = false;
  let styleSeen = false; let locksSeen = false;
  // the address speaks once per page for the style and the locks too, so a later Settings change is not written over by it
  const style = () => { const search = styleSeen ? '' : undefined; styleSeen = true; return walkMapStyle(search, o.settings); };
  const locks = () => { const search = locksSeen ? '' : undefined; locksSeen = true; return walkMapLocks(search, o.settings); };
  const ask = () => (door ??= import('../worldwalk/index.js').then((m) => (kept = m.createDoor({ ...o, style, locks, listFirst: () => walkMapListFirst(), storage: safeStorage(), lite: readMemory(safeStorage()).rung >= 6 }))).catch((err) => { door = null; throw err; }));
  return {
    on: () => { const search = addressSeen ? '' : undefined; addressSeen = true; return walkMapOn(search, undefined, o.settings); }, // the address speaks once per page, so the switch can be turned back
    /** What the frame holds until the chunk arrives. */
    html: '🗺️',
    mount() { ask().then((d) => { if (o.live()) d.mount(); }).catch((err) => note('ui', err)); },
    drop(/** @type {boolean} */ keep) { if (kept) kept.drop(keep); },
    depth: () => kept?.depth() ?? 0,
    back: () => kept?.back() ?? false,
  };
}
