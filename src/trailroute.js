// THE WAY A PAW TRAIL GOES ROUND WATER (lazy: only the job and story chunks import it, so a walk without either downloads none of it).
// The Docks' canal (world/docks.js: |z| <= 3.5) has two dry crossings, the main bridge (x 0) and the plank bridge (x -24): a trail leads over one, never into the water.
import { veniceVia, veniceLift } from './venicetrail.js';
const CANAL = 3.5, BRIDGES = [{ x: 0, end: 7.5, deck: 6.5, half: 2.5, lift: 0.2 }, { x: -24, end: 6.5, deck: 5.5, half: 1.1, lift: 0.1 }];
/** The corners a trail turns between `from` and `to` (none: it runs straight). */
export function trailVia(/** @type {string | undefined} */ place, /** @type {{ x: number, z: number }} */ from, /** @type {{ x: number, z: number }} */ to) {
  if (place === 'venice') return veniceVia(from, to);
  if (place !== 'docks' || Math.abs(to.z) < CANAL) return [];
  const side = Math.sign(to.z), onBridge = Math.abs(from.z) < CANAL;
  if (!onBridge && Math.sign(from.z) === side) return [];
  const length = (/** @type {typeof BRIDGES[number]} */ b) => Math.hypot(from.x - b.x, from.z + side * b.end) + Math.hypot(to.x - b.x, to.z - side * b.end);
  const b = length(BRIDGES[0]) <= length(BRIDGES[1]) ? BRIDGES[0] : BRIDGES[1];
  return onBridge ? [{ x: b.x, z: side * b.end }] : [{ x: b.x, z: -side * b.end }, { x: b.x, z: side * b.end }];
}
const deckLift = (/** @type {string | undefined} */ place, /** @type {number} */ x, /** @type {number} */ z) => (place === 'venice' ? veniceLift(x, z) : place === 'docks' ? BRIDGES.find((b) => Math.abs(x - b.x) < b.half && Math.abs(z) < b.deck)?.lift ?? 0 : 0);
/** pawTrail's `via` and `lift` for a trail in this place. */
export const trailRoute = (/** @type {string | undefined} */ place, /** @type {{ x: number, z: number }} */ from, /** @type {{ x: number, z: number }} */ to) => ({ via: trailVia(place, from, to), lift: (/** @type {number} */ x, /** @type {number} */ z) => deckLift(place, x, z) });
