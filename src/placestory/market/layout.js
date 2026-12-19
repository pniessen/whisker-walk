// Where the Market story's things are, pure numbers off the square's plan (x east, z south, y over the cobbles).
//
// THE HIGH ROAD. The butcher's board runs from his awning across the cheese seller's to its far end; the cheese seller's
// board runs from that far end to a lookout balcony on the north shop fronts. So both are needed: from the cheese stall's
// own awning perch the second board is more than a hop (and a Sure Claws hop) away. The road starts at awning height and
// each perch is 6 cm higher than the one before: so jump, pressed again and again, walks her forward (climbing.js picks the
// highest), and the paw button wears its "up" badge all the way (game/tips.js asks for more than 5 cm). The second board
// starts more than 35 cm above the cheese awning's perch, so a wall-running cat's level dash cannot skip the first one.
import { stallById, fromStall } from '../../world/marketplan.js';

const freeze = Object.freeze;
const cm = (/** @type {number} */ v) => Math.round(v * 100) / 100;
const pt = (/** @type {number} */ x, /** @type {number} */ z) => freeze({ x: cm(x), z: cm(z) });
const stall = (/** @type {string} */ id) => /** @type {NonNullable<ReturnType<typeof stallById>>} */ (stallById(id));

const BUTCHER_ROOF = freeze({ x: 14.51, z: -8.02 }); // the butcher's and the cheese stall's awning perches (marketplan.js)
const CHEESE_FAR = pt(6.17, -11.05); // the far end of the cheese awning from its own perch
export const BALCONY = freeze({ x: 6, z: -20.55, y: 2.88, w: 1.6, front: -20.1, back: -21.8 });

const run = (/** @type {{ x: number, z: number }} */ a, /** @type {{ x: number, z: number }} */ b, /** @type {number[]} */ ys) =>
  freeze(ys.map((y, i) => freeze({ ...pt(a.x + ((b.x - a.x) * (i + 1)) / ys.length, a.z + ((b.z - a.z) * (i + 1)) / ys.length), y, kind: 'roof' })));

export const BOARDS = freeze({
  butcher: freeze({ from: BUTCHER_ROOF, y: 2.33, perches: run(BUTCHER_ROOF, CHEESE_FAR, [2.4, 2.47, 2.55, 2.63]) }),
  cheese: freeze({ from: CHEESE_FAR, y: 2.63, perches: run(CHEESE_FAR, BALCONY, [2.7, 2.76, 2.82, BALCONY.y]) }),
});

// The boy by the fountain's east side, his boat, and the lost-things basket beside him.
export const BOY = freeze({ x: 4.35, z: 0.9, yaw: 0.9 }); // (yaw: his front is (sin, cos), turned toward the way up from the spawn)
export const BOAT = freeze({ x: 4.75, z: 1.55 });
export const BASKET = freeze({ x: 4.3, z: -0.75 });
export const BOY_R = 1.3, BASKET_R = 1.1;
// the boat once it sails: a ring on the fountain's water
export const SAIL = freeze({ r: 2.2, y: 0.75 });

// The things that lie in the square, each where it came from.
export const HOMES = freeze({
  button: pt(2.3, 6.5),
  wedge: pt(9.5, -3.6),
  slat: pt(9.6, 4.6),
  jug: pt(-5.4, 8.2),
  broom: pt(-2.6, 12.4),
  brush: pt(2, 10.9),
});

// Where she offers what she holds: in front of each stallholder's counter.
export const OFFER_R = 1.3;
export const offerSpot = (/** @type {string} */ id) => { const s = stall(id); return pt(fromStall(s, 0, s.d / 2 + 0.85).x, fromStall(s, 0, s.d / 2 + 0.85).z); };

// A stall's want sits on a little shelf on its counter's front, away from the treat. `lx` along the counter, `y` over the cobbles.
export const SHELF = freeze({ y: 0.6, out: 0.19 }); // (out far enough that a want's backing clears the counter's top board)
export const shelfAt = (/** @type {string} */ id, /** @type {number} */ lx, /** @type {number} */ y = SHELF.y) => {
  const s = stall(id);
  const p = fromStall(s, lx, s.d / 2 + SHELF.out);
  return freeze({ x: p.x, z: p.z, y, yaw: Math.atan2(s.face.x, s.face.z) });
};
export const WANT_LX = freeze({ toys: -0.35, flowers: 0, vase: -0.55, stand: -0.15, apron: -0.55, block: 0.2, plants: -0.35, fruit: -0.35, cheese: -0.25 });

// The three keys on the trinket counter (rules.js KEY_IDS' order, left to right as she faces the counter: the stall's +x is on
// her left), on the side away from its treat.
export const KEY_LX = freeze([0.8, 0.5, 0.2]);
export const KEY_R = 0.65;
export const KEY_Y = 0.72; // they hang on a dark board on the counter's front
export const keySpot = (/** @type {number} */ i) => { const s = stall('bric'); const p = fromStall(s, KEY_LX[i], s.d / 2 + 0.55); return pt(p.x, p.z); };

// her paws on the balcony, near enough to the flag
export const FLAG_R = 1.1;
export const MIDDLE_R = 9; // the middle of the square: the lunch is finished in view of it
export const SEEN_R = 5.5, AWAY_R = 7.5; // she has seen what the cheese seller wants; she has gone off to fetch

// the cheese seller eats what was left once his lunch is finished: three bites, each an arm to his mouth and a small tick
export const MUNCH = Object.freeze({ bites: 3, s: 0.7 });
/** His arm (0..1, to his mouth) this long after the lunch was finished, and which bite it is on; null once it is eaten. */
export function munchAt(/** @type {number} */ t) {
  if (t < 0 || t >= MUNCH.bites * MUNCH.s) return null;
  return { k: Math.sin((Math.PI * (t % MUNCH.s)) / MUNCH.s), bite: Math.floor(t / MUNCH.s) };
}
