// Kettle Quay (slice 2b: the people), PURE DATA: the six shopkeepers, their plates and the small reward each door gives (spec sections 5 and 6, cultural rules C1 to C11 binding).
// THE CAST BELOW IS THE NATIVE READER'S CONFIRMED TABLE (owner, 2026-12-21): names, spellings, diacritics and lines are copied from it and must not drift (a contract row compares them with the spec's own table).
// A NEW line for a named person is not allowed here without being listed in the pull request as "not yet read"; this file holds none.
// No costume and no head covering of any kind (C1, D4 default: none): every look says `hat: null`. No accent, no haggling, no foreign word, no brand. Plates hold cat-safe food only (C7).
// No THREE, no DOM, no clock, no random number. North is -z, east is +x, metres.
import { LANE_DOORS } from './istanbulcatsplan.js';
import { PEOPLE_SPOTS } from './istanbulcatslifeplan.js';

const freeze = Object.freeze;

/** The six, in the spec's order (door ids as the plan names them). `habit` is what they do while the cat is about; `food` is what is on the plate (cat-safe, C7); `reward` is what the door gives once the plate is taken. */
export const FOLK = freeze([
  freeze({ id: 'd1', name: 'Hatice', job: 'baker', habit: 'sweeps her step every dusk', line: "Little one. There's a corner left for you.", food: 'fish', reward: 'cosy' }),
  freeze({ id: 'd2', name: 'Selim', job: 'spice seller', habit: 'counts his jars aloud, loses count', line: "Sniff the air if you like. The plate's by the door.", food: 'water and cooked chicken', reward: 'sneeze' }),
  freeze({ id: 'd3', name: 'Mehmet', job: 'fishmonger', habit: 'talks to the gulls like old friends', line: 'Eat up before the gulls hear.', food: 'a fish head', reward: 'gull' }),
  freeze({ id: 'd4', name: 'Kemal', job: 'keeper of the tea garden', habit: 'polishes the same glass', line: "The wall's yours. Sit anywhere.", food: 'milk and water', reward: 'heads' }),
  freeze({ id: 'd5', name: 'Zeynep', job: 'lives above the lane, hangs the washing', habit: 'hums', line: "Mind the socks, they're drying.", food: 'rice and chicken', reward: 'socks' }),
  freeze({ id: 'd6', name: 'Barış', job: 'deckhand on the ferry', habit: 'ties the rope, whistles', line: "Last boat's tied up. Stay as long as you like.", food: 'water and a cat treat', reward: 'horn' }),
]);
/** The only names the world may show (one constant list; a contract row checks nothing else is shown). */
export const FOLK_NAMES = freeze(FOLK.map((f) => f.name));
/** What a plate is drawn with, by food: a plain colour for the dish's contents (no writing, no ceremony). */
export const FOOD_LOOK = freeze({ fish: 0x8aa0b0, 'water and cooked chicken': 0xe6d3ac, 'a fish head': 0x9aa0a8, 'milk and water': 0xeef0f2, 'rice and chicken': 0xf2ead6, 'water and a cat treat': 0xc89a5a });
/** Words that may never be on a plate (C7: no onion, chocolate, spice or sweets for a cat). */
export const NOT_FOR_CATS = freeze(['onion', 'garlic', 'chocolate', 'spice', 'sweet', 'sugar', 'raisin', 'grape', 'coffee', 'tea', 'bread', 'nut']);

/** How each person looks: the people kit's own fields, nothing worn on the head (hat: null), everyday clothes. `look.height` in metres. Skin and hair vary, plainly. */
export const LOOK = freeze({
  d1: freeze({ kind: 'adult', sex: 'f', height: 1.62, skin: 0xe6bf9e, hairStyle: 'long', hairColor: 'dark', top: freeze({ kind: 'jumper', color: 0xc8604a }), bottom: freeze({ kind: 'skirt', color: 0x4a4a52 }), shoes: 0x3a3330, hat: null, glasses: false }),
  d2: freeze({ kind: 'adult', sex: 'm', height: 1.74, skin: 0xcf9d74, hairStyle: 'short', hairColor: 'black', top: freeze({ kind: 'jumper', color: 0x7a8a4a }), bottom: freeze({ kind: 'trousers', color: 0x3e4a66 }), shoes: 0x5a3a28, hat: null, glasses: true }),
  d3: freeze({ kind: 'adult', sex: 'm', height: 1.78, skin: 0xe6bf9e, hairStyle: 'crop', hairColor: 'brown', top: freeze({ kind: 'coat', color: 0x3e5a7a }), bottom: freeze({ kind: 'trousers', color: 0x2e2e36 }), shoes: 0x2a2a30, hat: null, glasses: false }),
  d4: freeze({ kind: 'older', sex: 'm', height: 1.7, skin: 0xcf9d74, hairStyle: 'short', hairColor: 'grey', top: freeze({ kind: 'jumper', color: 0x5d7fb8 }), bottom: freeze({ kind: 'trousers', color: 0x5a6a48 }), shoes: 0x3a3330, hat: null, glasses: true }),
  d5: freeze({ kind: 'adult', sex: 'f', height: 1.6, skin: 0xefcfb4, hairStyle: 'bob', hairColor: 'auburn', top: freeze({ kind: 'tshirt', color: 0xd8a640 }), bottom: freeze({ kind: 'skirt', color: 0x6a5a8a }), shoes: 0xe8e4dc, hat: null, glasses: false }),
  d6: freeze({ kind: 'adult', sex: 'm', height: 1.76, skin: 0xa8734c, hairStyle: 'short', hairColor: 'black', top: freeze({ kind: 'coat', color: 0x3e5a7a }), bottom: freeze({ kind: 'trousers', color: 0x4a4a52 }), shoes: 0x3a3330, hat: null, glasses: false }),
});

const door = (/** @type {string} */ id) => /** @type {{ id: string, x: number, z: number, side: string }} */ (LANE_DOORS.find((d) => d.id === id));
/** Where each plate lies (the plan's door, a step toward the lane or garden: the baked cream disc the world already has sits there) and where its lamp hangs. The plates are the plan's own disc spots. */
export const PLATES = freeze(FOLK.map((f) => {
  const d = door(f.id), sx = d.side === 'west' ? 1 : d.side === 'east' ? -1 : 0;
  const at = d.side === 'garden' ? { x: d.x + 1.2, z: d.z } : d.side === 'west' || d.side === 'east' ? { x: d.x + sx * 0.9, z: d.z } : { x: d.x, z: d.z };
  return freeze({ id: f.id, x: at.x, z: at.z, deck: d.side === 'ferry', side: d.side });
}));
/** A step aside for two of them, so nobody stands on the plate or with their back to the way she comes (the quay's fishmonger beside his plate; the deckhand on the deck's near side): metres from the plan's doorway spot. */
const ASIDE = freeze({ d3: freeze([1.5, 0.3]), d6: freeze([-1.6, -1.1]) });
/** Each person's own spot (the plan's doorway spot for that door, a step aside where ASIDE says) and which way they face (yaw, radians, 0 = toward +z, toward their plate). */
export const STAND = freeze(FOLK.map((f) => {
  const s = /** @type {{ id: string, x: number, z: number }} */ (PEOPLE_SPOTS.find((p) => p.id === f.id)), p = /** @type {{ x: number, z: number }} */ (PLATES.find((q) => q.id === f.id));
  const [ax, az] = /** @type {Record<string, readonly number[]>} */ (ASIDE)[f.id] ?? [0, 0], x = s.x + ax, z = s.z + az;
  return freeze({ id: f.id, x, z, yaw: Math.atan2(p.x - x, p.z - z) });
}));

/** How near (metres) the cat must be to a plate to be offered it; how near a person must be to be drawn; the most people drawn at once (spec section 6). */
export const REACH = 1.5;
export const SHOW_WITHIN = 26;
export const MAX_VISIBLE = 3;
/** Plates that make a round (any four of the six). D6: no paws. */
export const ROUND_OF = 4;
