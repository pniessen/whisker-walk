// Venice's gondola ride, THE PLAN: the fixed route (from the south quay's landing east along the grand canal, under the hump bridge, up the side canal under its bridge, to the
// landing by the square), the two landings, the hop-off spots on the banks and the pure geometry the ride reads. No THREE, no clock, no Math.random.
import { pathLength, posAt } from './pathride.js';
import { BRIDGES } from './veniceplan.js';

const freeze = Object.freeze;
const pt = (/** @type {number} */ x, /** @type {number} */ z) => freeze({ x, z });

export const ROUTE = freeze([pt(-13, 8.7), pt(-10.6, 7.4), pt(-8, 6.7), pt(-5, 6.5), pt(15, 6.5), pt(18, 6), pt(19.8, 4.4), pt(20.5, 2), pt(20.5, -12.6), pt(19, -15.2), pt(19, -17.4)]);
export const ROUTE_LEN = pathLength(ROUTE);
export const SPEC = /** @type {import('./pathride.js').PathSpec} */ (/** @type {unknown} */ (freeze({ id: 'boat', vMin: 1.1, vMax: 2.8, laneHalf: 0, loop: false, bumpers: false, accel: 1.2, ease: 0.5, latSpeed: 0, stops: freeze([]) })));

/** The landings: `quay` is where the cat stands and is set down (`along`: the way the bank runs); `s` the gondola's place on the route. */
export const LANDINGS = freeze([
  freeze({ id: 'south', quay: pt(-13, 11.2), along: pt(1, 0), s: 0 }),
  freeze({ id: 'square', quay: pt(16.9, -17), along: pt(0, 1), s: ROUTE_LEN }),
]);
export const REACH = freeze({ quay: 4.5, boat: 3.8 }); // generous: a press by a landing always does something
export const PUSH_OFF = 1.5; // the gondolier waits this long after she lands (a second cat has time to jump in)

/** Dry spots on the banks along the route, each with the way the bank runs (a second cat is set down a little way along it). */
export const HOP_SPOTS = freeze([
  ...[-13, -8, -3, 3, 8, 12, 16, 18.5, 21, 25].map((x) => freeze({ x, z: 11.2, along: pt(1, 0) })), // the grand canal's south bank
  ...[-11, -6, -3, 3, 8, 12, 16].map((x) => freeze({ x, z: 1.8, along: pt(1, 0) })), // its north bank
  ...[-1, -3.2, -12, -17, -20].map((z) => freeze({ x: 16.7, z, along: pt(0, 1) })), // the side canal's west bank
  ...[-1.5, -4].map((z) => freeze({ x: 24, z, along: pt(0, 1) })), // and its east bank
]);
export const END_SPOTS = freeze(LANDINGS.map((l) => freeze({ x: l.quay.x, z: l.quay.z, along: l.along })));
export const BESIDE = 0.8; // a second cat lands this far along the bank from the first

/** Where the gondola's middle is at distance s (past an end, straight on), and the way its length lies (always toward the square's landing). */
export function boatAt(/** @type {number} */ s) {
  const at = (/** @type {number} */ q) => {
    const c = q < 0 ? 0 : q > ROUTE_LEN ? ROUTE_LEN : q;
    const p = posAt(ROUTE, c);
    return { x: p.x + Math.sin(p.heading) * (q - c), z: p.z + Math.cos(p.heading) * (q - c) };
  };
  const p = at(s), a = at(s - 1.3), b = at(s + 1.3);
  return { x: p.x, z: p.z, heading: Math.atan2(b.x - a.x, b.z - a.z) };
}

/** How far (x, z) is from under the nearest bridge, measured along the way the boat passes (0: under it). */
export function bridgeGap(/** @type {number} */ x, /** @type {number} */ z) {
  let best = Infinity;
  for (const b of BRIDGES) {
    const k = b.deck, cx = (k.minX + k.maxX) / 2, cz = (k.minZ + k.maxZ) / 2;
    const [across, along] = b.axis === 'z' ? [Math.abs(z - cz), Math.abs(x - cx) - (k.maxX - k.minX) / 2] : [Math.abs(x - cx), Math.abs(z - cz) - (k.maxZ - k.minZ) / 2];
    if (across < 3) best = Math.min(best, Math.max(0, along));
  }
  return best;
}
