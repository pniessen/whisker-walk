// =============================================================================
// THE TREEHOUSE VILLAGE: THE WILD ANIMALS (beauty pass, wild animals). Two hedgehogs and a wild rabbit on the forest floor beside the worn track, made with the shared animals kit
// (natureanimals.js: one joined body per animal, calm clock-driven movement, feet on the ground; one draw call for all three). Where they live is treehousewildplan.js. They look up at her from
// a few metres and move a little way off (the hedgehogs tuck in) when she comes close; nothing chases, blocks or needs her; no collider, no light, nothing see-through. LOW keeps the
// first of every other (two), LITE none; reduced motion holds one still frame. The kit is a lazy import of its own (its own chunk, loaded after the walk starts), so start-up does not grow.
// Made once a walk by the story stage (treehousestagestory.js); treehouse.js calls it inside its life.
// =============================================================================
import { wildPlan, wildOk, WILD_SEED } from './treehousewildplan.js';
import { seasonWeights } from './treehouseseason.js';

/** The kit's tier for the game's tier object (the same reading as the village's other life: shadows off or a high rung is the bare end). */
export const wildQuality = (/** @type {{ name?: string, rung?: number, shadows?: boolean, bare?: boolean } | null | undefined} */ tier) => (!tier ? 'high' : tier.bare || tier.shadows === false || (tier.rung ?? 0) >= 6 ? 'lite' : tier.name === 'low' || tier.name === 'lite' || (tier.rung ?? 0) >= 3 ? 'low' : 'high');

/** createTreehouseWild(ctx) -> { update(t, catPos), dispose(), ready: Promise<number> (animals made) }; ctx is the life's context (scene, reducedMotion, tier). */
export function createTreehouseWild(/** @type {{ scene: import('three').Scene, reducedMotion?: boolean, season?: string | null, now?: unknown, tier?: { name?: string, rung?: number, shadows?: boolean, bare?: boolean } | null }} */ ctx) {
  const quality = wildQuality(ctx.tier);
  /** @type {{ object: import('three').Object3D, update: (t: number, cat: { x: number, z: number } | null) => void, dispose: () => void, info: { count: number, triangles: number, drawCalls: number }, animals: { x: number, z: number }[] } | null} */
  let wild = null; let gone = false;
  const ready = quality === 'lite' ? Promise.resolve(0) : import('./natureanimals.js').then((kit) => {
    if (gone) return 0;
    const made = kit.makeAnimals({ animals: wildPlan(WILD_SEED, seasonWeights(ctx)[3] > 0.5), seed: WILD_SEED, quality, reducedMotion: !!ctx.reducedMotion, ground: () => 0, ok: wildOk, name: 'treehouse:wild' });
    wild = made; ctx.scene.add(made.object);
    return made.info.count;
  });
  return {
    ready,
    update(/** @type {number} */ t, /** @type {{ x: number, y?: number, z: number } | null | undefined} */ catPos) {
      if (!wild) return;
      wild.update(ctx.reducedMotion ? 0 : t, catPos && !((catPos.y ?? 0) > 0.5) ? catPos : null); // on a deck or a bridge she is above them: they go about their day
    },
    /** What was drawn (a test and the picture page read it). */
    get info() { return wild?.info ?? { count: 0, triangles: 0, drawCalls: 0 }; },
    get animals() { return wild?.animals ?? []; },
    get object() { return wild?.object ?? null; },
    dispose() { gone = true; if (wild) { ctx.scene.remove(wild.object); wild.dispose(); wild = null; } },
  };
}
