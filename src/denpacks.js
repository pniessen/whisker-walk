// Den style packs, start-up side: catalogue rows and the two reserved pseudo-spots only (palettes are lazy:
// src/world/denstyles.js). Design: docs/superpowers/specs/2026-12-09-den-style-packs-design.md.
// Imports nothing, so den.js and the save code can read it at no cost.
//
// THE SAVE (owner approved in principle, 2026-12-09): no new key. A pack piece is a den item; a style's paper and floor are
// den items with a `surface`, "on" when den.placed names them at `style-wall` / `style-floor` (two more keys of den.placed).
// THE IDS ARE APPEND-ONLY, like DEN_ITEMS: every one is somebody's bought piece. Ten pieces, a paper (60) and a floor (40)
// per style, 405 paws a style; the dearest piece is 55, so the Deluxe Cat Tree (60) stays the dearest thing in the room.
/** @typedef {import('./types/save.js').DenItem} DenItem */

export const STYLE_WALL = 'style-wall';
export const STYLE_FLOOR = 'style-floor';
/** the two reserved pseudo-spots of den.placed, by surface */
export const STYLE_SPOT = Object.freeze({ wall: STYLE_WALL, floor: STYLE_FLOOR });
export const STYLE_SPOT_IDS = Object.freeze([STYLE_WALL, STYLE_FLOOR]);

// Every style has the same twelve prices, in this order: ten pieces, then its paper and its floor.
const PRICES = [15, 15, 20, 20, 25, 30, 35, 40, 50, 55, 60, 40];
// pack, id prefix, then the twelve names and the twelve id endings
/** @type {[NonNullable<DenItem['pack']>, string, string, string][]} */
const SETS = [
  ['cabin', 'cab', 'Log Basket|Lantern Jar|Pine Cone Bowl|Patchwork Quilt|Whittled Stool|Braided Hearth Rug|Mug Shelf|Rocking Chair|Little Stove|Bunk Nest|Cabin wallpaper|Cabin floor', 'logs jar cones quilt stool rug shelf chair stove bunk wall floor'],
  ['sea', 'sea', 'Shell Dish|Sea-glass Jar|Net Basket|Little Buoy|Driftwood Bench|Blue Stripe Rug|Lobster-pot Table|Deck Chair|Lighthouse Lamp|Dinghy Bed|Seaside wallpaper|Seaside floor', 'shell jar net buoy bench rug pot deck light boat wall floor'],
  ['star', 'star', 'Paper Star String|Glow Jar|Comet Pouf|Sky Atlas Stack|Midnight Side Table|Night Sky Rug|Canopy Cot|Moon Chair|Telescope|Crescent Moon Bed|Star Nook wallpaper|Star Nook floor', 'string jar pouf atlas table rug cot chair telescope moon wall floor'],
  ['tea', 'tea', 'Tea Tin Stack|Teacup Bowl|Blossom Vase|Fern Pot|Cushion Seat|Bamboo Mat|Low Tea Table|Paper Screen|Stone Fountain|Little Bonsai Tree|Tea Garden wallpaper|Tea Garden floor', 'tins cup bloom fern seat mat table screen fountain tree wall floor'],
];

/** @type {Record<string, DenItem>} */
export const DENPACK_ITEMS = Object.freeze(Object.fromEntries(SETS.flatMap(([pack, pre, names, ids]) => {
  const n = names.split('|');
  return ids.split(' ').map((end, i) => [pre + end, Object.freeze(i > 9 ? { name: n[i], price: PRICES[i], pack, surface: i > 10 ? 'floor' : 'wall' } : { name: n[i], price: PRICES[i], pack })]);
})));

