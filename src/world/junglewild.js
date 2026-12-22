// =============================================================================
// THE JUNGLE LODGE: BEAUTY PASS 25 (2026-12-22), WILD ANIMALS: two agoutis (the rabbit-sized, orange-brown forest-floor rodent of the Neotropics, a new recipe in the nature kit) on the
// ground between the stone ring and the lodge, and a yellow-spotted river turtle with an amber shell on the river's south bank (west of the log bridge: pass 21's sunning turtle keeps the bank by the bridge). They are the shared kit's bodies (natureanimals.js, loaded
// by stage c, junglestagec.js, as ST.c): one joined skin each, calm clock-driven idling, a look up at the cat, a few steps away when she comes close (the turtle tucks its head in).
// No mesh of ours but the kit's one, no light, no collider, no sound, no gameplay: nothing here is a rule, a find or a danger. Seeded: the places are fixed numbers, the kit's own
// stream does the rest. LOW keeps one animal (the near agouti), LITE none; reduced motion holds the kit's one pleasant frame. Lives in the lazy story stage (junglestagestory.js).
// =============================================================================
import * as P from './jungleplan.js';
import { ST } from './junglestages.js';
import { isLowTier } from './junglelight.js';

/** The animals' places: the near agouti by the way from the ring to the lodge, its mate a little further on, and the turtle on the bank. Metres. */
export const WILD = Object.freeze({
  animals: Object.freeze([
    Object.freeze({ kind: 'agouti', x: 3.0, z: 24.0, yaw: 2.6, scale: 1.5 }),
    Object.freeze({ kind: 'turtle', x: -1.6, z: -0.6, yaw: 2.2, scale: 1.7, look: Object.freeze({ extra: Object.freeze({ shell: Object.freeze([0xc58a2c, 0x5a3412, 0xa06a22]) }) }) }),
    Object.freeze({ kind: 'agouti', x: 3.5, z: 15.0, yaw: -2.2, scale: 1.5 }),
  ]),
  seed: 25,
  clear: 0.75, // metres kept round every solid thing, the story's places and the lodge
  bank: P.RIVER_W + 0.5, // never nearer the water than this: the turtle sits on the bank, never in the river
});

/** Where a wild animal may stand or step: inside the walk, off the river and its bed, off the story's places, clear of the lodge, the trees and every collider. Pure. */
export function wildFree(/** @type {number} */ x, /** @type {number} */ z, /** @type {readonly { x: number, z: number, r: number }[]} */ solid = P.jungleColliders()) {
  if (!P.clearOf(x, z, 0)) return false;
  if (P.riverDist(x, z) < WILD.bank) return false;
  return !solid.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + WILD.clear);
}

/** The quality the kit draws at on this tier: 'lite' (none) on the bare and lite rungs, 'low' on the low tier. */
export function wildQuality(/** @type {{ bare?: boolean, rung?: number, name?: string, shadows?: boolean } | null | undefined} */ tier, /** @type {(rung: number) => string} */ tierOf) {
  if (!tier) return 'high';
  if (tier.bare || tier.shadows === false) return 'lite';
  const q = tierOf(tier.rung ?? 0);
  return q === 'high' && (isLowTier(tier) || tier.name === 'low') ? 'low' : q;
}

/** `ctx` = { scene, tier, reducedMotion }. Returns { update(dt, t, catPos), dispose(), wild } (the kit's group, or nothing when stage c is not in). */
export function createJungleWild(/** @type {{ scene: import('three').Object3D, tier?: { bare?: boolean, rung?: number, name?: string, shadows?: boolean } | null, reducedMotion?: boolean }} */ ctx) {
  const W = ST.c, still = !!ctx.reducedMotion;
  const quality = /** @type {'high' | 'low' | 'lite'} */ (!W ? 'lite' : wildQuality(ctx.tier, (r) => /** @type {string} */ (W.animalTier(r))));
  const solid = [...P.jungleColliders(), ...(ST.b?.colliders?.() ?? [])];
  // LOW keeps one animal: the kit's own LOW keeps every other one, which would be two of these three, so the list is cut here first.
  const list = quality === 'low' ? [WILD.animals[0]] : WILD.animals;
  const wild = W && quality !== 'lite'
    ? W.makeAnimals({ animals: list.map((a) => ({ ...a })), seed: WILD.seed, quality, reducedMotion: still, ground: P.jungleY, ok: (/** @type {number} */ x, /** @type {number} */ z) => wildFree(x, z, solid), name: 'jungle:wild' })
    : null;
  if (wild) ctx.scene.add(wild.object);
  let gone = false;
  return {
    wild,
    update(/** @type {number} */ _dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | null | undefined} */ cat) { if (!gone && wild && !still) wild.update(t, cat ?? null); },
    dispose() { if (gone) return; gone = true; if (wild) { ctx.scene.remove(wild.object); wild.dispose(); } },
  };
}
