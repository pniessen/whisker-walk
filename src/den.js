// v17 Cozy Den — furniture catalog + fixed anchor spots. Data + pure helpers
// only: no THREE import here (this module is consumed by both
// src/progression.js, which must stay free of rendering deps, and the
// Task 7.2 world builder, which turns DEN_SPOTS' positions into THREE
// objects). No import back to progression.js either, so there is no cycle:
// progression.js -> den.js is one-directional.

import { CART_DEN_ITEMS } from './cart.js';
import { ROOM_ITEMS, PLAYROOM_ITEMS, ROOM_OF_SPOT } from './denrooms.js';
import { upstairsOn } from './upstairsflag.js';
import { STYLE_SPOT, STYLE_SPOT_IDS, isPackItemId } from './denpacks.js';
import { denPacksOn } from './denpackflag.js';
/** @typedef {import('./types/save.js').DenItem} DenItem */
/** @typedef {import('./types/save.js').DenSpot} DenSpot */

// THE CATALOG IS APPEND-ONLY. Every id here is somebody's bought furniture:
// it is persisted in `state.den.owned` (an array of ids) and referenced by
// `state.den.placed` (spot id -> item id), and progression.js's sanitizeDen
// drops any id this table no longer knows. Removing or renaming an entry
// therefore does not "retire" a piece of furniture — it silently deletes it
// from every save that bought it, refunds nothing, and empties the spot it
// stood in. The six v17 pieces below are frozen for that reason; the density
// pass adds to the bottom of the table and changes nothing above it.
//
// Prices follow the v17 ladder rather than inventing a second one: small
// clutter 15-20, a real piece of furniture 25-40, a big statement piece
// 50-60. The cat tree stays the most expensive thing in the room.
/** @type {Record<string, DenItem>} */
export const DEN_ITEMS = {
  // --- v17, shipped. Do not rename, do not remove. ---
  rug: { name: 'Sunbeam Rug', price: 30 },
  cattree: { name: 'Deluxe Cat Tree', price: 60 },
  fishtank: { name: 'Bubbling Fish Tank', price: 45 },
  bed: { name: 'Donut Bed', price: 25 },
  lamp: { name: 'Warm Lamp', price: 20 },
  scratcher: { name: 'Scratching Post', price: 20 },
  // --- density pass. Six more pieces, three of them climbable. ---
  toybasket: { name: 'Basket of Toys', price: 15 },
  plant: { name: 'Big Leafy Plant', price: 20 },
  tunnel: { name: 'Crinkle Tunnel', price: 35 },
  armchair: { name: 'Comfy Armchair', price: 40 },
  telly: { name: 'Telly on a Stand', price: 50 },
  dresser: { name: 'Oak Dresser', price: 55 },
  // --- the Travelling Cart (src/cart.js): bought only in the piece's week, always hers after. ---
  ...CART_DEN_ITEMS,
  // --- the Upstairs (src/denrooms.js): room 1 itself (owned, never placed) and its six pieces (only on its own spots). ---
  ...ROOM_ITEMS,
  ...PLAYROOM_ITEMS,
};

/** Lazy: returns DEN_ITEMS plus den style packs (src/denpacksdata.js): only called when den packs may be shown. */
export async function getAllDenItems() {
  const { DENPACK_ITEMS } = await import('./denpacksdata.js');
  return { ...DEN_ITEMS, ...DENPACK_ITEMS };
}

/** Is this ID a den pack item (startup-safe check using prefix pattern)? */
function isPackItem(/** @type {string} */ id) {
  return isPackItemId(id);
}

/** Cached lazy-loaded pack items */
/** @type {Record<string, DenItem> | null} */ let cachedDenPackItems = null;

/** Load and cache pack items (called by denroomshop.ensurePacksLoaded). */
export async function loadPackItems() {
  if (!cachedDenPackItems) {
    const { DENPACK_ITEMS } = await import('./denpacksdata.js');
    cachedDenPackItems = DENPACK_ITEMS;
  }
  return cachedDenPackItems;
}

/** Get item data (pack items must be pre-loaded via loadPackItems). */
export function getItemSync(/** @type {string} */ id) {
  if (Object.hasOwn(DEN_ITEMS, id)) return DEN_ITEMS[id];
  if (isPackItem(id) && cachedDenPackItems && Object.hasOwn(cachedDenPackItems, id)) {
    return cachedDenPackItems[id];
  }
  return null;
}

/** Get item data (pack items loaded lazily when first accessed). Don't use at module init time. */
export async function getDenItem(/** @type {string} */ id) {
  if (Object.hasOwn(DEN_ITEMS, id)) return DEN_ITEMS[id];
  if (isPackItem(id)) {
    if (!cachedDenPackItems) await loadPackItems();
    return cachedDenPackItems?.[id];
  }
  return null;
}

// May this piece stand on this spot, for a save that owns `owned`? A room is never placed. A room's piece stands only on
// its own room's spots; a den spot takes everything else. A room spot also takes the Travelling Cart's pieces, and only
// once the room is owned. The one rule for the sanitizer, placing, and the den shop.
/** @param {string} spotId @param {string} itemId @param {readonly string[]} owned */
export function canPlaceDen(spotId, itemId, owned) {
  const item = Object.hasOwn(DEN_ITEMS, itemId) ? DEN_ITEMS[itemId] : null;
  if (!owned.includes(itemId)) return false;
  // pack items can be placed if packs are on and the item is a valid pack ID and is owned
  if (isPackItem(itemId)) {
    // a style's paper and floor stand only on their own pseudo-spot
    if (itemId.endsWith('wall')) return STYLE_SPOT_IDS.includes(spotId) && spotId === STYLE_SPOT.wall;
    if (itemId.endsWith('floor')) return STYLE_SPOT_IDS.includes(spotId) && spotId === STYLE_SPOT.floor;
    // other pack pieces are in the den if packs are on
    return denPacksOn() && STYLE_SPOT_IDS.every(id => spotId !== id);
  }
  if (!item || item.room) return false;
  // a style's paper and floor stand only on their own pseudo-spot, and nothing else stands there
  if (STYLE_SPOT_IDS.includes(spotId)) return false;
  const room = Object.hasOwn(ROOM_OF_SPOT, spotId) ? ROOM_OF_SPOT[spotId] : null;
  if (!room) return !item.forRoom;
  return owned.includes(room) && (item.forRoom === room || typeof item.cart === 'number');
}

// Is this den item for sale to a save that owns `owned`? The Upstairs' rows only with the switch on (src/upstairsflag.js),
// and a room's pieces only once the room is hers. Everything else as before.
/** @param {string} id @param {readonly string[]} owned */
export function denForSale(id, owned) {
  // pack items are for sale only when den packs are on
  if (isPackItem(id)) return denPacksOn();
  const item = Object.hasOwn(DEN_ITEMS, id) ? DEN_ITEMS[id] : null;
  if (!item) return false;
  if (!item.room && !item.forRoom) return true;
  return upstairsOn() && (!item.forRoom || owned.includes(item.forRoom));
}

// ---------------------------------------------------------------------------
// THE CAMERA WEDGE — why the room is furnished around a hole.
//
// The den's south side is deliberately open (a knee-high rail instead of a
// wall) because the third-person follow camera sits ~4.4 units further +z
// than the cat and would otherwise spend every den walk looking at the
// outside of a wall. See the long comment in src/world/den.js's build().
//
// Leaving the WALL open is only half of it. The cat spawns at (0, 4) facing
// -z, which puts the camera at roughly (0, 2.2, 8.4) looking down at the cat
// at (0, 0.6, 4): a straight line through the volume z >= 4.5, |x| <= 3.
// Anything tall standing in that volume fills the frame the instant a den
// walk starts, which is the same bug as a solid south wall wearing a
// different hat. So nothing taller than `maxH` may stand there — and that
// includes every ANCHOR SPOT, since a spot can hold the 1.6-tall cat tree.
//
// maxH 0.5 is chosen off the shipped south rail (0.4) plus a little: a rug, a
// mat, a bag or a basket may sit in the wedge; a bookcase, a plant or a
// dresser may not. test/den.test.js checks every spot and every fixed
// furnishing against this, so a future prop cannot quietly re-close the
// fourth wall.
// ---------------------------------------------------------------------------
export const DEN_CAMERA_WEDGE = Object.freeze({ halfWidth: 3, minZ: 4.5, maxH: 0.5 });

// clearsCamera(x, z, r, h) — may a prop of height `h` and footprint radius `r`
// stand at (x, z)? True for anything short enough not to matter, and for
// anything whose footprint clears the wedge on either side or in front of it.
export function clearsCamera(/** @type {number} */ x, /** @type {number} */ z, r = 0, h = 0) {
  if (h <= DEN_CAMERA_WEDGE.maxH) return true;
  return Math.abs(x) - r > DEN_CAMERA_WEDGE.halfWidth || z + r < DEN_CAMERA_WEDGE.minZ;
}

// Twelve fixed anchor points inside a 16x16 den room centered on the origin
// (bounds ±8 on both axes). Every spot sits at least 2 units from every
// other spot and at least 1.5 units clear of the walls, so the Task 7.2
// world builder can drop a furniture mesh at each position without it
// clipping a wall or overlapping a neighboring piece.
//
// The six v17 ids are frozen for the same reason the catalog ids are: they
// are the keys of `state.den.placed`. The six added by the density pass all
// clear the camera wedge above (all six are either north of z 4.5 or more
// than 3 units off the centre line), and all twelve are far enough apart that
// the room stays walkable with the widest piece in the catalog standing in
// every one of them — test/den.test.js flood-fills exactly that case.
/** @type {DenSpot[]} */
export const DEN_SPOTS = [
  // --- v17, shipped. Do not rename, do not remove. ---
  { id: 'rug-spot', x: 0, z: 2 },
  { id: 'corner-a', x: -6, z: -6 },
  { id: 'corner-b', x: 6, z: -6 },
  { id: 'window', x: 0, z: -6.5 },
  { id: 'shelf', x: 6.5, z: 0 },
  { id: 'center', x: 0, z: 0 },
  // --- density pass. ---
  { id: 'nook', x: -3.5, z: -6.5 },       // west of the window, under the pictures
  { id: 'alcove', x: 3.5, z: -6.5 },      // east of the window
  { id: 'west-wall', x: -6.5, z: 0 },     // mirrors 'shelf' across the room
  { id: 'east-mid', x: 3.2, z: -3.2 },    // the one mid-floor anchor away from the centre
  { id: 'corner-c', x: -6.5, z: 5.5 },    // fireside, |x| 6.5 — well clear of the camera wedge
  { id: 'corner-d', x: 6.2, z: 5.5 },     // the same on the east side of the open wall
];

// v21 Stream 2: where the colony's tamed cats live. A tamed cat's home is
// DEN_HOMES[its taming order] (colony.js's denHome), and the colony holds at
// most DEN_HOMES.length cats (colony.js's COLONY_MAX), so that two siblings'
// full solo colonies (12 each) still all fit once they pair.
//
// The first twelve are the furniture anchors above, in the same order, so the
// cats that already had a home keep it. The twelve after them are cat-only
// spots: no furniture is ever placed there (they are not DEN_SPOTS, so the
// home base offers no select for them and state.den.placed can't name them).
// They follow the anchors' rules: inside the room with 1.5 units to the walls,
// at least 1.8 from every anchor and from each other, clear of the den's fixed
// props, and with the cat's stand-off position (dencats.js) outside the camera
// wedge. test/den.test.js checks all of that.
export const DEN_HOMES = Object.freeze([
  ...DEN_SPOTS.map(({ id, x, z }) => Object.freeze({ id, x, z })),
  ...[
    { id: 'home-west-mid', x: -3.2, z: -3.2 },   // mirrors 'east-mid'
    { id: 'home-north-mid', x: 0, z: -3.5 },     // between the window and the centre
    { id: 'home-bookcase', x: -6, z: -3 },       // in front of the bookcase, off its shelves
    { id: 'home-east-north', x: 6.3, z: -3 },    // mirrors it on the east wall
    { id: 'home-west-centre', x: -3.3, z: 0 },   // between 'center' and 'west-wall'
    { id: 'home-east-centre', x: 3.3, z: 0.6 },  // the same east, clear of the box
    { id: 'home-rug-west', x: -3.2, z: 3 },      // either side of the rug, short of the opening shot
    { id: 'home-rug-east', x: 3.2, z: 3 },
    { id: 'home-hearth', x: -5.1, z: 3 },        // the warm side of the room
    { id: 'home-plant', x: 5.3, z: 1.6 },        // beside the floor plant
    { id: 'home-fireside', x: -4.2, z: 6.5 },    // by the fireplace, outside the wedge
    { id: 'home-south-east', x: 4.4, z: 6.5 },   // the same on the east side
  ].map((o) => Object.freeze(o)),
]);
