// ZINC'S POSTCARDS (The Zinc Quays' story, design section 6; the beats and where each thing stands, as plain data and pure functions: no THREE, no clock, no saved field: the story lives for one walk).
// Nobody speaks and nobody chases: Zinc, the booksellers' grey-blue cat, points (his bubble: a postcard, a loaf, a lamp, a stamp), hums and nods. The beats, in order, any pace, always ending well:
//   1 MEET   say hello to Zinc by the last box        2 CARDS  three postcards blew away (the towpath, a cafe table, the bridge): carry each back to the box     3 LOAF  the long loaf from the bakery to the foot of the zinc roof, where a pigeon waits
//   4 LAMPS  cross the bridge and its four lamps light in turn      5 RIDE  Zinc waits by the carousel: sit with him, and he stamps the card      6 TOLD  the story is told; Zinc stays by the carousel
import { ZINC } from '../../world/parislifeplan.js';
import { CAROUSEL, MANSARD, FOOTBRIDGE, BAKERY, bridgeY } from '../../world/parisplan.js';

export const BEAT = Object.freeze({ MEET: 1, CARDS: 2, LOAF: 3, LAMPS: 4, RIDE: 5, TOLD: 6 });
export const NUDGE_S = 90; // seconds without a step forward, and the story takes the next step itself (a walk can never stall)
export const HEAR = 9; // metres: the faint chime sounds once when she first comes this near the next place
export const LAMP_NEAR = 1.9; // metres: a bridge lamp lights as she comes this near (the pair on one side of the deck, 2.2 m apart, light together only when she walks down its middle)
export const SHOW_S = 2.4; // seconds a lamp's glow takes to come up (reduced motion: at once)

const pt = (/** @type {number} */ x, /** @type {number} */ z) => Object.freeze({ x, z });
export const ZINC_AT = pt(ZINC.lid.x, ZINC.lid.z); // Zinc sits on the dry towpath beside the last box (the life's own spot for him)
export const BOX = pt(ZINC.lid.x, ZINC.lid.z - 2.1); // the last box on its shelf: a postcard is put in from the towpath
export const BOX_REACH = 3.4;
export const GREET_REACH = 2.6;
export const CARD_AT = Object.freeze([pt(-12, 4.6), pt(16.5, -28), pt(FOOTBRIDGE.x, -5)]); // the towpath, a cafe table, the bridge's hump: all on dry, walkable ground
export const LOAF_AT = pt(BAKERY.x + 3.2, BAKERY.z - BAKERY.d / 2 - 2.6); // on the square, by the bakery's door
export const FOOT = pt(MANSARD.x, MANSARD.z - MANSARD.d / 2 - 2.6); // the foot of the zinc roof: the pigeon waits above on the terrace, the loaf is set down here
export const FOOT_REACH = 3.2;
export const PIGEON = Object.freeze({ x: MANSARD.x, y: 1.5 + 3 + 0.35, z: MANSARD.z - MANSARD.d / 2 + 1.3 }); // the pigeon on the zinc terrace's rail (quay 1.5 m + terrace 3 m)
export const OUT_AT = pt(ZINC_AT.x - 2.4, ZINC_AT.z + 1.8); // where a nudge sets a postcard down if no walk fetched it: just by the box
export const OUT_LOAF = pt(FOOT.x - 2.2, FOOT.z - 1.4);
export const RIDE_AT = pt(CAROUSEL.x + 5.2, CAROUSEL.z + 1.2); // Zinc waits beside the carousel, on the gravel
export const RIDE_REACH = 3;
/** Zinc's way to the carousel (over the footbridge, never through the river): he walks it while the lamps light. */
export const ROUTE = Object.freeze([ZINC_AT, pt(ZINC_AT.x + 3, 5.5), pt(FOOTBRIDGE.x, 5.5), pt(FOOTBRIDGE.x, -18), RIDE_AT]);
export const WALK_MPS = 2.2;
export const ZINC_WAIT_FAR = 12; // metres: farther ahead than this and Zinc stops, turns round and waits
/** The four bridge lamps in the order she meets them coming from the quay, with the height of each globe. */
export const LAMPS = Object.freeze([...FOOTBRIDGE.lamps].sort((a, b) => b.z - a.z || a.x - b.x).map((l) => Object.freeze({ x: l.x, z: l.z, y: bridgeY(l.z) + 2.6 + 0.16 })));
export const SPOTS = Object.freeze({ ZINC: ZINC_AT, BOX, LOAF: LOAF_AT, FOOT, RIDE: RIDE_AT, OUT: OUT_AT, OUT_LOAF });

/** The item she must carry in this beat (the host's id), or null. */
export const itemOf = (/** @type {number} */ beat, /** @type {number} */ cards) => (beat === BEAT.CARDS ? `card${cards}` : beat === BEAT.LOAF ? 'loaf' : null);

/** The beat after this one, given what is done. */
export function beatAfter(/** @type {number} */ beat, /** @type {{ met: boolean, cards: number, fed: boolean, lamps: number, stamped: boolean }} */ d) {
  if (beat === BEAT.MEET && d.met) return BEAT.CARDS;
  if (beat === BEAT.CARDS && d.cards >= CARD_AT.length) return BEAT.LOAF;
  if (beat === BEAT.LOAF && d.fed) return BEAT.LAMPS;
  if (beat === BEAT.LAMPS && d.lamps >= LAMPS.length) return BEAT.RIDE;
  if (beat === BEAT.RIDE && d.stamped) return BEAT.TOLD;
  return beat;
}

/** Zinc's spot along ROUTE after `s` metres (clamped to its ends), and the way he faces. */
export function zincAlong(/** @type {number} */ s) {
  let left = Number.isNaN(s) ? 0 : Math.max(0, s);
  for (let i = 1; i < ROUTE.length; i++) {
    const a = ROUTE[i - 1], b = ROUTE[i], len = Math.hypot(b.x - a.x, b.z - a.z);
    if (left <= len || i === ROUTE.length - 1) { const k = len > 0 ? Math.min(1, left / len) : 1; return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k, yaw: Math.atan2(b.x - a.x, b.z - a.z), done: left >= len && i === ROUTE.length - 1 }; }
    left -= len;
  }
  return { x: ZINC_AT.x, z: ZINC_AT.z, yaw: 0, done: true };
}
