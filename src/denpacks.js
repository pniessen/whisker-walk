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

/** @param {string} name @param {number} price @param {'cabin'|'sea'|'star'|'tea'} pack @param {'wall'|'floor'} [surface] @returns {DenItem} */
const row = (name, price, pack, surface) => Object.freeze(surface ? { name, price, pack, surface } : { name, price, pack });

/** @type {Record<string, DenItem>} */
export const DENPACK_ITEMS = Object.freeze({
  // --- Cabin ---
  cablogs: row('Log Basket', 15, 'cabin'),
  cabjar: row('Lantern Jar', 15, 'cabin'),
  cabcones: row('Pine Cone Bowl', 20, 'cabin'),
  cabquilt: row('Patchwork Quilt', 20, 'cabin'),
  cabstool: row('Whittled Stool', 25, 'cabin'),
  cabrug: row('Braided Hearth Rug', 30, 'cabin'),
  cabshelf: row('Mug Shelf', 35, 'cabin'),
  cabchair: row('Rocking Chair', 40, 'cabin'),
  cabstove: row('Little Stove', 50, 'cabin'),
  cabbunk: row('Bunk Nest', 55, 'cabin'),
  cabwall: row('Cabin wallpaper', 60, 'cabin', 'wall'),
  cabfloor: row('Cabin floor', 40, 'cabin', 'floor'),
  // --- Seaside ---
  seashell: row('Shell Dish', 15, 'sea'),
  seajar: row('Sea-glass Jar', 15, 'sea'),
  seanet: row('Net Basket', 20, 'sea'),
  seabuoy: row('Little Buoy', 20, 'sea'),
  seabench: row('Driftwood Bench', 25, 'sea'),
  searug: row('Blue Stripe Rug', 30, 'sea'),
  seapot: row('Lobster-pot Table', 35, 'sea'),
  seadeck: row('Deck Chair', 40, 'sea'),
  sealight: row('Lighthouse Lamp', 50, 'sea'),
  seaboat: row('Dinghy Bed', 55, 'sea'),
  seawall: row('Seaside wallpaper', 60, 'sea', 'wall'),
  seafloor: row('Seaside floor', 40, 'sea', 'floor'),
  // --- Star Nook ---
  starstring: row('Paper Star String', 15, 'star'),
  starjar: row('Glow Jar', 15, 'star'),
  starpouf: row('Comet Pouf', 20, 'star'),
  staratlas: row('Sky Atlas Stack', 20, 'star'),
  startable: row('Midnight Side Table', 25, 'star'),
  starrug: row('Night Sky Rug', 30, 'star'),
  starcot: row('Canopy Cot', 35, 'star'),
  starchair: row('Moon Chair', 40, 'star'),
  startelescope: row('Telescope', 50, 'star'),
  starmoon: row('Crescent Moon Bed', 55, 'star'),
  starwall: row('Star Nook wallpaper', 60, 'star', 'wall'),
  starfloor: row('Star Nook floor', 40, 'star', 'floor'),
  // --- Tea Garden ---
  teatins: row('Tea Tin Stack', 15, 'tea'),
  teacup: row('Teacup Bowl', 15, 'tea'),
  teabloom: row('Blossom Vase', 20, 'tea'),
  teafern: row('Fern Pot', 20, 'tea'),
  teaseat: row('Cushion Seat', 25, 'tea'),
  teamat: row('Bamboo Mat', 30, 'tea'),
  teatable: row('Low Tea Table', 35, 'tea'),
  teascreen: row('Paper Screen', 40, 'tea'),
  teafountain: row('Stone Fountain', 50, 'tea'),
  teatree: row('Little Bonsai Tree', 55, 'tea'),
  teawall: row('Tea Garden wallpaper', 60, 'tea', 'wall'),
  teafloor: row('Tea Garden floor', 40, 'tea', 'floor'),
});
