// Which pieces and spots the den shop shows, by where she stands (paw sink B, the Upstairs). In the den, and from the
// home screen: the den's twelve spots and every den piece but the Upstairs' own (a room is bought at its door, a room's
// piece only stands in its room). In the Playroom: its six spots, its six pieces, and the Travelling Cart's pieces she
// owns (they may stand in a room too). Pure; the den shop's chunk. Pack data is lazy: ensurePacksLoaded() must run before
// shopFor is called on a device with packs on.
import { DEN_ITEMS, DEN_SPOTS, denForSale, loadPackItems } from '../den.js';
import { PLAYROOM_SPOTS } from '../denrooms.js';
import { denPacksOn } from '../denpackflag.js';
/** @typedef {import('../types/save.js').DenItem} DenItem */

const ROOM_SPOTS = /** @type {import('../types/save.js').DenSpot[]} */ ([...PLAYROOM_SPOTS]);
const DOWNSTAIRS = Object.freeze(Object.fromEntries(Object.entries(DEN_ITEMS).filter(([, it]) => !it.room && !it.forRoom && !it.pack)));
const PLAYROOM = Object.freeze(Object.fromEntries(Object.entries(DEN_ITEMS).filter(([, it]) => it.forRoom === 'room1' || typeof it.cart === 'number')));

/** @type {Record<string, DenItem> | null} */ let cachedWithPacks = null;

/** Load and cache den pack items. Lazy: only called if packs are on. */
export async function ensurePacksLoaded() {
  if (cachedWithPacks || !denPacksOn()) return;
  const DENPACK_ITEMS = await loadPackItems();
  const allItems = { ...DEN_ITEMS, ...(DENPACK_ITEMS ?? {}) };
  cachedWithPacks = Object.freeze(Object.fromEntries(Object.entries(allItems).filter(([, it]) => !it.room && !it.forRoom)));
}

/** @param {unknown} areaId the walk's place, or null on the home screen @param {readonly string[]} owned */
export function shopFor(areaId, owned = []) {
  if (areaId === 'playroom' && denForSale('room1', owned) && owned.includes('room1')) return { items: PLAYROOM, spots: ROOM_SPOTS, others: DEN_SPOTS };
  // Fall back to DOWNSTAIRS if packs are on but not yet loaded (should not happen in practice)
  return { items: (denPacksOn() && cachedWithPacks) ? cachedWithPacks : DOWNSTAIRS, spots: DEN_SPOTS, others: ROOM_SPOTS };
}
