// CASTLE HILL, BEAUTY PASS: THE UNDERGROWTH. The meadow beside the winding path was a bare lawn with a few lone grass spikes. Now three drifts of the kit's meadow (natureplantmeadow.js) fill the verge where
// the cat arrives and walks up: grass with seed heads and flowers through it, thick by the path's edge and thinning out into the lawn.
//   WHY THESE: the design's hill is free-draining, chalky grassland in a mild country (no real place). Such turf really carries ox-eye daisy (white), bird's-foot trefoil (yellow), knapweed (purple),
//   field scabious (blue-violet) and a few poppies (red) through its fescue and cocksfoot, with straw-coloured seed heads by summer's end. No tulips, no garden plants, no shrub, no vine, no fern (chalk is not shade).
//   WHAT: ONE kit meadow call (one draw call, about 38 triangles a tuft, at most 2,500 triangles on HIGH, about half on LOW, none on LITE). Seeded (the kit's stream and hash01), clear of every path (0.9 m past its
//   edge), collider, the bench, the hop-downs, the spawn, the rabbits' ground and the hedgehog's line; no collider, no light. The kit moves it with the wind and parts it round the cat; reduced motion holds its
//   still frame (the kit builds that and nothing is updated).
import { makeMeadow, meadowPlacements } from './natureplantmeadow.js';
import { createCastleHillGround } from './castlehillplan.js';
import * as P from './castlehillplan.js';

export const UNDERGROWTH_TRI_CAP = 2500;
const GROUND = createCastleHillGround();
const COLLIDERS = P.castleHillColliders();
/** The three drifts, as [x, z, rx, rz]: by the first leg's far end, between the first bend and the second, and round the second bend. */
export const DRIFTS = Object.freeze([[-4.5, 35.4, 4.8, 2.8], [4.5, 32, 4.5, 1.8], [11, 36.8, 4, 2]].map((d) => Object.freeze(d)));
const NO_GO = Object.freeze([[-4.5, 30.5, 3], [-8.5, 32.5, 2.6], [-0.5, 27, 2.6]].map((d) => Object.freeze(d))); // the rabbits' ground and the hedgehog's line
/** The kit's wildflower colours for turf like this: ox-eye white, trefoil yellow, knapweed purple, scabious blue-violet, a few poppies. */
export const COLOURS = Object.freeze([0xf3f0e4, 0xeccb3a, 0x8c5fb0, 0x7b8fd6, 0xf3f0e4, 0xd24a32]);

/** Where a tuft may stand: in a drift, flat ground the walk's own, off every path, collider and special spot. @param {number} x @param {number} z */
export function undergrowthOk(x, z) {
  const B = P.CASTLEHILL_BOUNDS;
  if (x < B.minX + 3 || x > B.maxX - 3 || z < B.minZ + 3 || z > B.maxZ - 3) return false;
  if (!DRIFTS.some(([cx, cz, rx, rz]) => ((x - cx) / rx) ** 2 + ((z - cz) / rz) ** 2 <= 1)) return false;
  if (P.pathGap(x, z) < 0.9) return false;
  const y = GROUND.y(x, z);
  if (y < -0.5 || [[0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]].some(([dx, dz]) => Math.abs(GROUND.y(x + dx, z + dz) - y) > 0.25)) return false; // not on a bank's rim, not over the pit
  if (COLLIDERS.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 0.8)) return false;
  if (NO_GO.some(([nx, nz, r]) => Math.hypot(x - nx, z - nz) < r)) return false;
  if (P.HOP_DOWNS.some((h) => Math.hypot(x - h.x, z - h.z) < 2.2)) return false;
  return Math.hypot(x - P.BENCH.x, z - P.BENCH.z) > 2.2 && Math.hypot(x - P.CASTLEHILL_SPAWN.x, z - P.CASTLEHILL_SPAWN.z) > 3;
}

/** The meadow's options (the one call's words), shared by the build and the tests. @param {string} tier 'high' | 'low' | 'lite' */
export function undergrowthOptions(tier) {
  return {
    area: { minX: -9, maxX: 16, minZ: 29, maxZ: 40 },
    ok: undergrowthOk, count: 64, edge: 1, flowers: 1, colours: [...COLOURS], height: 1, back: /** @type {[number, number]} */ ([0, -1]), // taller toward the hill
    y: (/** @type {number} */ x, /** @type {number} */ z) => GROUND.y(x, z), seed: 77, tier,
  };
}
/** The tufts' places (the same every time). @param {string} [tier] */
export const undergrowthPlacements = (tier = 'high') => meadowPlacements(/** @type {never} */ (undergrowthOptions(tier)));

/** 'high' | 'low' | 'lite' for the life's tier (bare or rung 6 and up: none). @param {{ bare?: boolean, rung?: number } | null | undefined} tier */
export const undergrowthLevel = (tier) => (!tier ? 'high' : tier.bare || (tier.rung ?? 0) >= 6 ? 'lite' : (tier.rung ?? 0) >= 3 ? 'low' : 'high');

/**
 * Adds the meadow drifts to the life by chaining update and dispose onto it, keeping every other member. LITE adds nothing.
 * @template {{ group: import('three').Object3D, dispose: () => void, update: (dt: number, t: number, cat?: { x: number, z: number, y?: number }) => void }} L
 * @param {L} life @param {{ tier?: { bare?: boolean, rung?: number } | null, reducedMotion?: boolean } | undefined} ctx
 */
export function addUndergrowth(life, ctx) {
  const level = undergrowthLevel(ctx?.tier);
  if (level === 'lite' || !life.group) return life;
  const still = !!ctx?.reducedMotion;
  const meadow = makeMeadow(/** @type {never} */ ({ ...undergrowthOptions(level), reducedMotion: still }));
  meadow.object.name = 'castlehill:undergrowth';
  meadow.object.userData.noMerge = true;
  life.group.add(meadow.object);
  let T = 0, done = false;
  return {
    ...life,
    meadow,
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number, y?: number } | undefined} */ cat) {
      life.update(dt, t, cat);
      if (done || still) return;
      T += Math.min(dt, 0.1);
      meadow.update(T, cat && (cat.y ?? 0) < 8 ? cat : undefined);
    },
    dispose() {
      life.dispose();
      if (done) return;
      done = true;
      life.group.remove(meadow.object);
      meadow.dispose();
    },
  };
}
