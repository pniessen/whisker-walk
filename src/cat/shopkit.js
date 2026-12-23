// The bigger shop's lazy kit (2026-12-22): the names of its rows and the builders of its forty things to wear, registered
// with src/shophook.js when this chunk lands. The rows themselves (ids, prices, slots) stay in shophook.js at start-up.
import { registerShopKit } from '../shophook.js';
import { SHOP_HATS, SHOP_HEN_HATS } from './shophats.js';
import { SHOP_FACES, SHOP_NECKS, SHOP_COLLARS } from './shopneck.js';
import { SHOP_BODY, SHOP_PACKS, SHOP_FLOATS, SHOP_FEET } from './shopwear.js';
import { tintPieces, TINT_COLOURS } from './shoptint.js';

// each collection's five names in its row's order, cheapest first
const WEAR_NAMES = {
  harbour: ['Harbour Rope', 'Harbour Scarf', 'Harbour Cap', 'Harbour Boots', 'Harbour Coat'],
  peak: ['Peak Cord', 'Peak Snood', 'Peak Goggles', 'Bobble Hat', 'Peak Pack'],
  comet: ['Star Tag', 'Comet Specs', 'Comet Boots', 'Comet Cape', 'Little Planet'],
  garden: ['Garden Daisy', 'Leaf Scarf', 'Garden Clogs', 'Garden Bonnet', 'Petal Cape'],
  baker: ["Baker's Bow", "Baker's Kerchief", 'Bun Slippers', "Baker's Apron", "Chef's Hat"],
  castle: ['Castle Crest', 'Castle Cowl', 'Castle Boots', 'Castle Cloak', 'Turret Crown'],
  tune: ['Note Tag', 'Tune Specs', 'Tune Bow', 'Headphones', 'Little Guitar'],
  candy: ['Lolly Charm', 'Heart Specs', 'Jelly Boots', 'Candy Coat', 'Cupcake Hat'],
};
const DEN_NAMES = {
  harbour: ['Fish Crate', 'Ship in a Bottle', 'Fish Lamp', "Ship's Wheel", 'Window Seat'],
  comet: ['Star Rug', 'Star Mobile', 'Spinning Globe', 'Toy Rocket', 'Star Dome'],
  tune: ['Little Drum', 'Music Stand', 'Music Box', 'Little Piano', 'Record Player'],
  play: ['Toy Blocks', 'Spinning Top', 'Rocking Horse', 'Play Tent', 'Toy Train'],
};
const ENDS = {
  harbour: ['rope', 'scarf', 'cap', 'boots', 'coat', 'crate', 'bottle', 'lamp', 'wheel', 'seat'],
  peak: ['cord', 'snood', 'goggles', 'bobble', 'pack'],
  comet: ['star', 'specs', 'boots', 'cape', 'planet', 'rug', 'mobile', 'globe', 'rocket', 'dome'],
  garden: ['daisy', 'leaf', 'clogs', 'bonnet', 'petal'],
  baker: ['bow', 'kerchief', 'buns', 'apron', 'chef'],
  castle: ['crest', 'cowl', 'boots', 'cloak', 'helm'],
  tune: ['note', 'specs', 'bow', 'phones', 'guitar', 'drum', 'stand', 'box', 'piano', 'record'],
  candy: ['lolly', 'hearts', 'jelly', 'coat', 'cupcake'],
  play: ['blocks', 'top', 'horse', 'tent', 'train'],
};
/** @type {Record<string, string>} */ const NAMES = {};
for (const [shop, ends] of Object.entries(ENDS)) {
  const names = [...(/** @type {Record<string, string[]>} */ (WEAR_NAMES)[shop] ?? []), ...(/** @type {Record<string, string[]>} */ (DEN_NAMES)[shop] ?? [])];
  ends.forEach((e, i) => { NAMES[shop + e] = names[i]; });
}
export const SHOP_NAMES = Object.freeze(NAMES);

export const SHOP_TABLES = Object.freeze({ NAMES: SHOP_NAMES, HATS: SHOP_HATS, HEN: SHOP_HEN_HATS, FACES: SHOP_FACES, NECKS: SHOP_NECKS, COLLARS: SHOP_COLLARS,
  BODY: SHOP_BODY, PACKS: SHOP_PACKS, FLOATS: SHOP_FLOATS, FEET: SHOP_FEET, TINT: tintPieces, COLOURS: TINT_COLOURS }); // TINT, COLOURS: the colours (src/shoptints.js)
export function installShopKit() { registerShopKit(SHOP_TABLES); }
