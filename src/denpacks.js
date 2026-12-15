// Den style packs, start-up side: constants and the two reserved pseudo-spots only. The item data (DENPACK_ITEMS) is lazy.
// Design: docs/superpowers/specs/2026-12-09-den-style-packs-design.md. Imports nothing here, so den.js and the save code can read it at no cost.
//
// THE SAVE (owner approved in principle, 2026-12-09): no new key. A pack piece is a den item; a style's paper and floor are
// den items with a `surface`, "on" when den.placed names them at `style-wall` / `style-floor` (two more keys of den.placed).

export { DENPACK_ITEMS } from './denpacksdata.js';

export const STYLE_WALL = 'style-wall';
export const STYLE_FLOOR = 'style-floor';
/** the two reserved pseudo-spots of den.placed, by surface */
export const STYLE_SPOT = Object.freeze({ wall: STYLE_WALL, floor: STYLE_FLOOR });
export const STYLE_SPOT_IDS = Object.freeze([STYLE_WALL, STYLE_FLOOR]);

/** Check if an ID is a den pack item (using prefixes: cab*, sea*, star*, tea*). Exception: starpillow is a cart item. */
export function isPackItemId(/** @type {string} */ id) {
  return typeof id === 'string' && /^(cab|sea|star|tea)/.test(id) && id !== 'starpillow';
}
