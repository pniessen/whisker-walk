// ALPINE VILLAGE: THE UNDERGROWTH. Three drifts of mountain-meadow grass and flowers on the banks beside the arrival lane and the main paths, from the shared nature kit (docs/nature-kit/plants.md):
// makeMeadow (grass tufts with straw seed heads and arnica-yellow, ox-eye white, harebell-blue and clover-pink flower heads) and, in the same drifts, groups of two and three low open flowers
// (buttercup, white saxifrage, primrose). What grows in a high hay meadow, nothing from a garden. Two draws. Seeded (hash01 / the kit's stream), no clock, no collider, no light; clear of every path,
// chalet, fence post, boulder and trunk. HIGH only for the full drifts; LOW the kit's half; LITE nothing. Reduced motion holds the kit's still frame. Part of the lazy stage (alpinestageb.js wraps the life).
import { makeMeadow, meadowPlacements } from './natureplantmeadow.js';
import { makeFlowers } from './natureplantflora.js';
import { tierName } from './natureplantbase.js';
import { hash01 } from './hashmath.js';
import { ALPINEVILLAGE_BOUNDS as B, VILLAGE, PASTURE, HAY_HUTS, VALLEY_STATION, TOP_STATION, pathGap, slopeY, alpineVillageColliders } from './alpinevillageplan.js';

/** @typedef {{ x: number, z: number, y?: number, scale?: number, colour?: number }} Spot */
/** @typedef {{ x: number, z: number } | null | undefined} CatSpot */

const DRIFTS = Object.freeze([
  { id: 'lane-east', area: { minX: 2.8, maxX: 9.5, minZ: 32.5, maxZ: 38.5 }, tufts: 13, groups: 2 },
  { id: 'lane-west', area: { minX: -9.5, maxX: -2.8, minZ: 32.5, maxZ: 39 }, tufts: 12, groups: 1 },
  { id: 'main-path', area: { minX: 2.8, maxX: 8.5, minZ: -13, maxZ: -4 }, tufts: 11, groups: 1 },
]);
export const MAX_TUFTS = 36, MAX_FLOWERS = 12;
const COLOURS = [0xf0c92e, 0xf4f1e6, 0x6f86d0, 0xd9708f]; // arnica, ox-eye, harebell, clover
const OPEN = [0xf2d23c, 0xf6f3ea, 0xe9d36a, 0xf6f3ea, 0xf2d23c, 0xe9b0c4]; // buttercup, saxifrage, primrose-pale, a pink campion

const SOLID = alpineVillageColliders();
/** Open bank in a drift: a metre and a half off every path's edge (and no further than eight), clear of every solid thing, the village, pasture, huts and stations, and the rim. */
function bank(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ clear) {
  if (x < B.minX + 4 || x > B.maxX - 4 || z < B.minZ + 6 || z > B.maxZ - 3) return false;
  const g = pathGap(x, z);
  if (g < 1.4 + clear || g > 9) return false;
  if (x > VILLAGE.minX - 1.5 && x < VILLAGE.maxX + 1.5 && z > VILLAGE.minZ - 1.5 && z < VILLAGE.maxZ + 1.5) return false;
  if (x > PASTURE.minX - 1.5 && x < PASTURE.maxX + 1.5 && z > PASTURE.minZ - 1.5 && z < PASTURE.maxZ + 1.5) return false;
  if (HAY_HUTS.some((h) => Math.hypot(x - h.x, z - h.z) < 4.5)) return false;
  if (Math.hypot(x - VALLEY_STATION.x, z - VALLEY_STATION.z) < 5 || Math.hypot(x - TOP_STATION.x, z - TOP_STATION.z) < 6) return false;
  return SOLID.every((c) => Math.hypot(x - c.x, z - c.z) >= c.r + 0.8 + clear);
}

/** Every spot the undergrowth uses: `tufts` for the meadow and `flowers` (groups of two and three buttercups and saxifrage). Pure. */
export function undergrowthPlan() {
  /** @type {Spot[]} */ const tufts = [];
  /** @type {Spot[]} */ const flowers = [];
  DRIFTS.forEach((d, i) => {
    const ok = (/** @type {number} */ x, /** @type {number} */ z) => bank(x, z, 0.3);
    for (const p of meadowPlacements({ area: d.area, ok, count: d.tufts, edge: 0.9, flowers: 0.8, colours: COLOURS, height: 0.9, back: [0, -1], seed: 11 + i })) tufts.push({ x: p.x, z: p.z, y: slopeY(p.x, p.z), scale: p.scale, colour: p.colour });
    for (let g = 0; g < d.groups; g++) { // a group is two or three plants of one kind within half a metre of each other, at a tuft's side
      const anchor = tufts.filter((t) => d.area.minX <= t.x && t.x <= d.area.maxX && d.area.minZ <= t.z && t.z <= d.area.maxZ)[Math.floor(hash01(i, g, 77) * d.tufts * 0.999)];
      if (!anchor) continue;
      const n = 3, colour = OPEN[(i * 3 + g) % OPEN.length];
      for (let k = 0; k < n; k++) {
        const x = anchor.x + 0.55 + (hash01(i * 9 + g, k, 79) - 0.3) * 0.6, z = anchor.z + 0.2 + (hash01(i * 9 + g, k, 80) - 0.5) * 0.7;
        if (bank(x, z, 0.1) && flowers.length < MAX_FLOWERS) flowers.push({ x, z, y: slopeY(x, z), scale: 0.95 + 0.3 * hash01(x, z, 81), colour });
      }
    }
  });
  return { tufts: tufts.slice(0, MAX_TUFTS), flowers };
}

/**
 * Adds the undergrowth to the life (HIGH and LOW; LITE draws nothing).
 * @template {{ dispose: () => void }} L
 * @param {L} life
 * @param {{ scene: import('three').Scene, reducedMotion?: boolean, tier?: import('./natureplantbase.js').TierLike }} ctx
 */
export function withUndergrowth(life, ctx) {
  if (tierName(ctx.tier) === 'lite') return life;
  const plan = undergrowthPlan(), reducedMotion = !!ctx.reducedMotion;
  const meadow = makeMeadow({ area: { minX: B.minX, maxX: B.maxX, minZ: B.minZ, maxZ: B.maxZ }, spots: plan.tufts, grass: 0x6f9f4c, seed: 4, tier: ctx.tier, reducedMotion });
  const flowers = makeFlowers({ head: 'open', placements: plan.flowers, colours: OPEN, seed: 9, tier: ctx.tier, reducedMotion });
  const groups = [meadow, flowers];
  for (const g of groups) ctx.scene.add(g.object);
  const inner = /** @type {{ update?: (dt: number, t: number, cat: CatSpot) => void, dispose: () => void }} */ (/** @type {unknown} */ (life));
  return /** @type {L & { undergrowth: typeof groups }} */ (/** @type {unknown} */ ({
    ...life,
    undergrowth: groups,
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {CatSpot} */ cat) {
      inner.update?.(dt, t, cat);
      for (const g of groups) g.update(t, cat);
    },
    dispose() {
      for (const g of groups) { ctx.scene.remove(g.object); g.dispose(); }
      inner.dispose();
    },
  }));
}
