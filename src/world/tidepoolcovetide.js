// TIDEPOOL COVE: WHAT THE TIDE DOES TO THE PLACE (pure: no THREE, no clock). `coveAtTide(level)` takes the tide's level (1 high, 0 low; src/tide.js) and says where the sea's edge
// is, which pools are open, which flat stones are dry and which water records the walk gets. The level is read ONCE when the walk starts (tidepoolcove.js) and held, so no collider
// or water record changes mid-walk. Tests hand a level in directly; there is no URL parameter for it.
import { shoreBetween } from '../tide.js';
import * as P from './tidepoolcoveplan.js';

export const SEA_Z_LOW = 16; // the sea's edge at low water
export const SEA_Z_HIGH = -4; // and at high water: `shore = 16 - 20 * level`
export const SEA_X = Object.freeze({ minX: -22, maxX: 22 }); // between the two headlands
export const SEA_FAR_Z = 60; // the sea runs on past the walkable south edge to the far haze
const WADE = 90; // the whole sea is wadeable: a `shallow` wider than the sea, so she never has to swim

/** @param {number} level */
export const shoreAt = (level) => shoreBetween(level, SEA_Z_LOW, SEA_Z_HIGH);

/** A pool is open while the sea has not reached its far (south) rim; the plan's `coverBelow` is the same line as a level (the plan's table, section 2). */
export const poolOpen = (/** @type {{ z: number, r: number }} */ pool, /** @type {number} */ shore) => pool.z + pool.r <= shore + 1e-9;

/**
 * The plan's points of interest at this tide: the game wants each on dry, walkable ground (a gnome hides at one), so a point the sea has reached waits 1.2 m up the shore (the same x), and
 * the Skerry's look-out stands at the rock's foot (the rock itself is solid).
 * @param {number} shore
 */
export function poisAtTide(shore) {
  const dryZ = shore - 1.2;
  return P.TIDEPOOLCOVE_POIS.map((p) => {
    const foot = Math.hypot(p.x - P.SKERRY.x, p.z - P.SKERRY.z) < P.SKERRY.r ? P.SKERRY.z - P.SKERRY.r - 1.1 : p.z;
    return { x: p.x, z: Math.min(foot, dryZ) };
  });
}

/**
 * The cove at one tide level.
 * @param {number} level 0 (low) .. 1 (high)
 */
export function coveAtTide(level) {
  const shore = shoreAt(level);
  const sea = Object.freeze({ id: 'sea', kind: /** @type {const} */ ('rect'), minX: SEA_X.minX, maxX: SEA_X.maxX, minZ: shore, maxZ: SEA_FAR_Z, shallow: WADE, shores: ['minZ'] });
  const openPools = P.POOLS.filter((p) => poolOpen(p, shore));
  const flatStonesDry = P.FLAT_STONES.filter((s) => s.z < shore);
  // the water records: the sea alone (with the Skerry as an island once the whole rock stands inside it). The pools are painted shallows she walks through, not records: a place of interest sits
  // at a pool's middle, and the game wants every one on dry, walkable ground.
  const skerryIn = P.SKERRY.z - P.SKERRY.r >= shore;
  const waters = [{ ...sea, ...(skerryIn ? { islands: [{ x: P.SKERRY.x, z: P.SKERRY.z, r: P.SKERRY.r }] } : {}) }];
  return { level, shore, sea, openPools, coveredPools: P.POOLS.filter((p) => !poolOpen(p, shore)), flatStonesDry, waters, pois: poisAtTide(shore) };
}

/** Where the drawn water's edge lies at `x` for a sea edge `shore`: the record's straight line bent into a beach's curve (bays and low spits, a little up the rocks at the headlands), never more than 0.3 m above the line. Drawing only: the record stays straight. */
export const seaEdge = (/** @type {number} */ x, /** @type {number} */ shore) => shore + Math.max(-0.3, 0.55 + 0.75 * Math.sin(x * 0.19 + 0.8) + 0.4 * Math.sin(x * 0.43 + 2.1) + 0.18 * Math.sin(x * 0.97 + 0.4) - 0.9 * Math.min(1, Math.max(0, (Math.abs(x) - 15) / 6)));

/** True where (x, z) is under the sea at this level. */
export const inSea = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ level) => z >= shoreAt(level) && x >= SEA_X.minX && x <= SEA_X.maxX;
