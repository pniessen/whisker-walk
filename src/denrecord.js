// The save's den record, `den: { owned: [ids], placed: { spot: id } }`: its sanitizer (lifted out of progression.js
// unchanged in posture) (the merge refunds a piece both devices bought: catmerge.js). No new key: the Upstairs lives in this record
// (owner's decision 1a, 2026-12-07; docs/superpowers/specs/2026-12-07-bigger-den-design.md section 5).
//
// Cloud-loaded (or otherwise externally supplied): same untrusted threat model as every other field of sanitizeState.
// owned is filtered to DEN_ITEMS' own keys, deduped, and capped at DEN_OWNED_MAX. placed is a plain object whose keys
// must be a known spot (the den's twelve or a room's) and whose value must pass canPlaceDen: a known, owned piece, never
// a room, a room's piece only on its own room's spots, and nothing on a room's spot unless the room is owned. A piece
// placed in a room the save does not own is dropped, the same way an unowned piece always was.
import { DEN_ITEMS, DEN_SPOTS, canPlaceDen } from './den.js';
import { PLAYROOM_SPOTS } from './denrooms.js';
import { STYLE_SPOT_IDS, isPackItemId } from './denpacks.js';
/** @typedef {import('./types/save.js').DenState} DenState */

// Ceiling on den.owned's length. 12 den pieces + 16 of the Travelling Cart's (which still fitted under the old 32) +
// room 1 and its six pieces is 35, so the Upstairs raises it to 64 (the design's number, room for rooms 2 and 3). Its
// real job is capping the array so a hostile cloud payload cannot pad it past the localStorage quota.
export const DEN_OWNED_MAX = 128; // 64 before the style packs (48 more ids; 83 at most today, room for rooms 2 and 3)
const ITEM_IDS = new Set(Object.keys(DEN_ITEMS));
// Validation: an ID is known if it's in DEN_ITEMS or matches a pack item pattern
const isKnownItem = (/** @type {string} */ id) => ITEM_IDS.has(id) || isPackItemId(id);
// every spot den.placed may name: the den's own and the rooms'
export const ALL_DEN_SPOT_IDS = new Set([...DEN_SPOTS, ...PLAYROOM_SPOTS].map((s) => s.id).concat(STYLE_SPOT_IDS));

const isPlainObject = (/** @type {unknown} */ v) => !!v && typeof v === 'object' && !Array.isArray(v) && Object.getPrototypeOf(v) === Object.prototype;

/** @param {{ owned?: unknown, placed?: unknown } | null | undefined} v @returns {DenState} */
export function sanitizeDen(v) {
  const raw = Array.isArray(v?.owned) && v.owned.every((/** @type {unknown} */ x) => typeof x === 'string') ? v.owned : [];
  /** @type {string[]} */ const owned = [];
  for (const id of raw) {
    if (owned.length >= DEN_OWNED_MAX) break;
    if (isKnownItem(id) && !owned.includes(id)) owned.push(id);
  }
  /** @type {Record<string, string>} */ const placed = {};
  if (isPlainObject(v?.placed)) {
    for (const [spotId, itemId] of Object.entries(/** @type {object} */ (v?.placed))) {
      if (!ALL_DEN_SPOT_IDS.has(spotId) || typeof itemId !== 'string' || !canPlaceDen(spotId, itemId, owned)) continue;
      placed[spotId] = itemId;
    }
  }
  return { owned, placed };
}
// (The merge's refund for a den piece both devices bought, rooms and style packs included, is catmerge.js's PAID list.)
