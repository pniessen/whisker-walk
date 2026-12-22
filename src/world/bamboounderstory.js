// =============================================================================
// BAMBOO MIST (beauty pass: undergrowth). The floor of a damp bamboo grove was a bare tinted lawn. Real ones carry a low, shade-loving carpet: soft woodland grass in drifts along the banks and the path
// verges where a little light comes through, with a few small pale flowers in it (white wood-anemone-like and pale-yellow buttercup-like, both plants of wet shady ground), and ferns in the shade of the wall. Nothing here is hand-modelled: it is the shared nature kit's makeMeadow (one draw) and makeFern (one draw), coloured cool and dark for the grove.
//   Where: two drifts at the arrival (the first thing a child sees): the bank west of the landing, and the verge between the landing's boards and the south leg; a few ferns in the bamboo wall's shade. Nothing on the boards (the verge starts 1.1 m off them), nothing in the water, near the posts, the hut, a collider or the spawn. No collider, no light, no shadow.
// Seeded only (the kit's own seeded streams and hash01); motion is the kit's (clock-driven wind, parts a little for the cat); reduced motion holds the kit's still frame; LOW draws about half, LITE none
// (the kit's meadow would keep one tuft in seven; this pass keeps none). Part of the lazy stage: bamboomistlife.js builds it and puts it in the scene. Draws no random number and reads no clock.
// =============================================================================

import { makeMeadow } from './natureplantmeadow.js'; // the kit's own files, not its barrel
import { makeFern } from './natureplantflora.js';
import { tierName } from './natureplantbase.js';
import { pathGap, streamGap, BAMBOO_BOUNDS, BAMBOO_SPAWN, CHIME_POSTS, HERON_POST, HUT, bambooMistColliders } from './bambooplan.js';
import { stoneColliders } from './bamboorockbark.js';

export const UG = Object.freeze({ tufts: 54, seed: 41, fernSeed: 43, grass: 0x4d7a41, fern: 0x3f7a3a, flowers: 0.35, meadow: 'bamboo-ug:meadow', ferns: 'bamboo-ug:ferns' });
/** The drifts' box: the bank west of the arrival landing, and the verge between the landing's boards and the south leg. */
export const AREA = Object.freeze({ minX: -41, maxX: -25, minZ: 12, maxZ: 30 });
/** The flowers' colours: white (wood-anemone-like, twice as common) and pale yellow (buttercup-like). */
export const PALETTE = Object.freeze([0xf4f1e6, 0xf4f1e6, 0xe3d46a]);

/** May a tuft or a fern stand at (x, z): inside the drift's box, 1.1 m or more off the boards, off the water's edge, clear of the posts, the hut, the spawn and every collider, and not far from the boards or the stream. */
export function ugOk(/** @type {number} */ x, /** @type {number} */ z) {
  const B = BAMBOO_BOUNDS;
  if (x < AREA.minX || x > AREA.maxX || z < AREA.minZ || z > AREA.maxZ) return false;
  if (x < B.minX + 3 || x > B.maxX - 3 || z < B.minZ + 3 || z > B.maxZ - 3) return false;
  if (pathGap(x, z) < 1.1 || streamGap(x, z) < 0.6) return false;
  if (!(x < -36.2 && z > 14) && !(x > -32.5 && x < -25 && z > 15.5 && z < 25 && pathGap(x, z) < 4)) return false; // two drifts: the west bank, and one patch by the boards
  if (Math.hypot(x - BAMBOO_SPAWN.x, z - BAMBOO_SPAWN.z) < 2.5 || Math.hypot(x - HUT.x, z - HUT.z) < 7) return false;
  if (CHIME_POSTS.some((c) => Math.hypot(x - c.x, z - c.z) < 1.4) || Math.hypot(x - HERON_POST.x, z - HERON_POST.z) < 1.6) return false;
  return ![...bambooMistColliders(), ...stoneColliders()].some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 0.4);
}

/** The ferns: three in a loose group on the west bank, where the bamboo wall's shade keeps the ground wet (a fern's own place); a spot that is not free is left out; [{ x, z, yaw, scale }]. */
const FERN_SPOTS = Object.freeze([[-38.6, 21.4], [-38.0, 19.0], [-39.4, 18.6]]);
export function fernPlan() {
  return FERN_SPOTS.filter(([x, z]) => ugOk(x, z)).map(([x, z], i) => ({ x, z, yaw: 1.3 + i * 2.1, scale: 0.9 + 0.1 * (i % 2) }));
}

/** The undergrowth: { object (a group of two instanced meshes), update(t, cat), dispose(), info }. */
export function createBambooUndergrowth(/** @type {{ reducedMotion?: boolean, tier?: { name?: string, rung?: number, bare?: boolean } | null }} */ ctx) {
  const still = !!ctx.reducedMotion, tier = ctx.tier ?? undefined, lite = tierName(tier) === 'lite'; // LITE draws none (the kit's meadow would keep one tuft in seven; this pass keeps none)
  const meadow = makeMeadow({ area: AREA, ok: ugOk, count: UG.tufts, back: [-1, 0], edge: 1.6, flowers: UG.flowers, colours: [...PALETTE], grass: UG.grass, seed: UG.seed, tier, reducedMotion: still });
  const ferns = makeFern({ placements: fernPlan(), frond: UG.fern, seed: UG.fernSeed, tier, reducedMotion: still });
  ferns.object.name = UG.ferns;
  meadow.object.name = UG.meadow;
  const parts = lite ? [] : [meadow, ferns];
  if (lite) { meadow.dispose(); ferns.dispose(); }
  return {
    object: parts.map((p) => p.object),
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { for (const p of parts) p.update(t, cat); },
    dispose() { for (const p of parts) p.dispose(); },
    info: { triangles: parts.reduce((n, p) => n + p.stats.count * p.stats.trianglesEach, 0), drawCalls: parts.reduce((n, p) => n + p.stats.draws, 0) },
  };
}
