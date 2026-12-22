// FLOATING MARKET: UNDERGROWTH (the nature kit's meadow and wildflowers, coloured and placed for this canal). The lawn behind the near plank walk was bare green; now two drifts of grass with flowers through it
// fill the bank beside the arrival and beside the bridge's end, and ox-eye daisies gather in them and thicken round the palms' feet (where the shade keeps the ground damp), the way a warm wet riverbank really
// grows: grass with buttercups, a pale violet and white, and daisies, not garden flowers. Nothing stands on the planks or the bridge (a clear verge beside each), on a trunk, in an egret's feeding ground or on
// a tall tuft of the wind pass. Kit builders only (makeMeadow and makeFlowers): TWO draw calls, no collider, no light, no shadow, nothing see-through; same seed, same drifts (hash01 and the kit's seeded streams,
// no clock read: the walk's own time comes in through update); reduced motion holds the kit's still frame; LOW draws about half, LITE none. Part of the lazy stage (floatingmarketstageb.js wraps the life slot
// with addUndergrowth); nothing here runs at start-up. No fern, shrub or vine (the kit is remaking them).
import * as P from './floatingmarketplan.js';
import { hash01 } from './hashmath.js';
import { makeMeadow } from './natureplantmeadow.js';
import { makeFlowers } from './natureplantflora.js';
import { birdsPlan } from './floatingmarketbirds.js';
import { tuftPlan } from './floatingmarketwind.js';

/** @typedef {{ name?: string, shadows?: boolean, rung?: number, bare?: boolean } | null | undefined} Tier */
/** The pass's own ceiling: the meadow and the daisies together stay under 2,500 triangles (high). */
export const UNDERGROWTH = Object.freeze({ maxTriangles: 2500, seed: 97, tufts: 38, daisies: 6 });
/** The two drifts (x range, metres) on the near bank, and how far from the plank lane's edge (z 12) the grass starts. */
export const DRIFTS = Object.freeze([{ minX: -31, maxX: -18 }, { minX: 9, maxX: 22 }]);
const Z0 = 12.7, Z1 = 16.2; // the bank the drifts fill (the planks end at z 12; a clear verge of 0.7 m, then grass and flowers)
const FLOWERS = Object.freeze([0xf2cf3a, 0xf6f2e4, 0xb9a0d8]); // buttercup yellow, white, a pale violet
const DAISY = Object.freeze([0xf8f6ee, 0xf3efe0]);

/** 'lite' (bare or rung 7+): none; 'low' (name low, no shadows, rung 3+): half; else 'high'. */
export function undergrowthLevel(/** @type {Tier} */ tier) {
  if (!tier) return 'high';
  if (tier.bare || (tier.rung ?? 0) >= 7) return 'lite';
  return tier.name === 'low' || tier.shadows === false || (tier.rung ?? 0) >= 3 ? 'low' : 'high';
}

const cols = P.floatingMarketColliders(), egrets = birdsPlan().egrets, tufts = tuftPlan(), palms = P.palms();
/** Where grass or a flower may stand: inside a drift's bank, clear of every path, collider, egret and tall tuft of the wind pass, and never nearer the water than the plank lane. */
export function undergrowthOk(/** @type {number} */ x, /** @type {number} */ z) {
  if (z < Z0 || z > Z1 || !DRIFTS.some((d) => x >= d.minX && x <= d.maxX)) return false;
  if (P.pathGap(x, z) < 0.6 || P.inWater(x, z)) return false;
  if (cols.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 0.7)) return false;
  if (egrets.some((e) => Math.hypot(x - e.x, z - e.z) < 1.6)) return false;
  return !tufts.some((t) => Math.hypot(x - t.x, z - t.z) < 0.9);
}

/** The daisies' places: a few in each drift, clustered (a seeded centre, plants a hand's breadth apart), and one little ring at the foot of each palm in a drift's reach. Pure data. */
export function daisyPlan() {
  /** @type {{ x: number, z: number, scale: number, colour: number }[]} */ const out = [];
  const heart = [[-27, 13.9], [-21, 14.4], [13, 13.9], [18, 14.4]]; // the clusters' centres
  for (let i = 0; i < 200 && out.length < UNDERGROWTH.daisies; i++) {
    const c = heart[i % heart.length], a = hash01(i, 1, 89) * Math.PI * 2, r = 0.25 + hash01(i, 2, 89) * 1.0;
    const x = c[0] + Math.cos(a) * r * 1.6, z = c[1] + Math.sin(a) * r * 0.9;
    if (!undergrowthOk(x, z) || out.some((o) => Math.hypot(x - o.x, z - o.z) < 0.4)) continue;
    out.push({ x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, scale: 1.1 + hash01(i, 3, 89) * 0.25, colour: DAISY[i % 2] });
  }
  // the shade: a daisy by a palm's foot, if one stands in a drift
  for (const p of palms) {
    if (out.length >= UNDERGROWTH.daisies + 2) break;
    const x = p.x + 0.7 * p.s, z = p.z - 0.55 * p.s;
    if (undergrowthOk(x, z) && !out.some((o) => Math.hypot(x - o.x, z - o.z) < 0.4)) out.push({ x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, scale: 1, colour: DAISY[0] });
  }
  return out;
}

/** The two kit builders for a level (not yet in any scene). */
export function makeUndergrowth(/** @type {'high' | 'low'} */ tier, reducedMotion = false) {
  const meadow = makeMeadow({ area: { minX: DRIFTS[0].minX, maxX: DRIFTS[1].maxX, minZ: Z0, maxZ: Z1 }, ok: undergrowthOk, count: UNDERGROWTH.tufts, edge: 0.6, back: [0, 1], flowers: 0.7, colours: [...FLOWERS], grass: 0x679a4a, height: 1, seed: UNDERGROWTH.seed, tier, reducedMotion });
  const daisies = makeFlowers({ head: 'daisy', placements: daisyPlan(), colours: [...DAISY], seed: UNDERGROWTH.seed + 1, tier, reducedMotion });
  meadow.object.name = 'floatingmarket:meadow';
  daisies.object.name = 'floatingmarket:daisies';
  return { meadow, daisies };
}

/** Wraps the life: the meadow and the daisies join its group; they sway and part from the cat on the walk's own clock. */
export function addUndergrowth(/** @type {ReturnType<typeof import('./floatingmarketlife.js').createFloatingMarketLife>} */ life, /** @type {{ tier?: Tier, reducedMotion?: boolean } | undefined} */ ctx) {
  const level = undergrowthLevel(ctx?.tier), still = !!ctx?.reducedMotion;
  if (level === 'lite' || !life.group) return life;
  const set = makeUndergrowth(level, still);
  life.group.add(set.meadow.object, set.daisies.object);
  let T = 0, done = false;
  return {
    ...life,
    undergrowth: set,
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ at) {
      life.update(dt, t, at);
      if (done || still) return;
      T += Math.min(dt, 0.1);
      set.meadow.update(T, at);
      set.daisies.update(T, at);
    },
    dispose() {
      if (done) return;
      done = true;
      life.group.remove(set.meadow.object, set.daisies.object);
      set.meadow.dispose();
      set.daisies.dispose();
      life.dispose();
    },
  };
}
