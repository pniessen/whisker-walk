import { makeMeadow, meadowPlacements } from './natureplantmeadow.js';

// The Gorge's first view (beauty pass): the Narrows, where the cat arrives, had a bare sand verge between
// the path and the wall foot. A dry canyon floor really does grow drifts of wiry bunch grass where the
// wall sheds a little water and soil, so the shared nature kit's meadow tufts (one root each, blades fanned
// from it, kit size, never enlarged, no flowers: dry straw seed heads only) stand there along both sides of
// the Narrows, between the path's edge and the scree at the wall. One instanced draw, seeded, no collider,
// no light. HIGH draws all, LOW about half (the kit's own rule), LITE none; reduced motion holds the kit's
// still frame, and the walk's clock drives the wind otherwise.

export const FIRST_VIEW = Object.freeze({
  minX: -48.5, maxX: -27, // from the border's first paces to the Narrows' bend: the arrival and the next two path views
  rows: Object.freeze([-14.6, -7.4]), // z of the two verges, either side of the Narrows path at z -11
  band: 0.8, // half the width of a verge where a tuft may stand
  count: 36, // tufts on HIGH (about 38 triangles each)
  maxTufts: 36,
  seed: 0x6f17,
  grass: 0x8c9a52, // dry green
  seedColours: Object.freeze([0xd6cf9a, 0xbfc48a, 0xc9b98a]),
});

/** The meadow's options for a given ground: `ok(x, z)` true where a tuft may stand clear of paths and finds, `y(x, z)` the ground's height. @param {{ ok: (x: number, z: number) => boolean, y: (x: number, z: number) => number }} ctx */
function options(ctx) {
  const F = FIRST_VIEW;
  const onVerge = (/** @type {number} */ x, /** @type {number} */ z) => F.rows.some((r) => Math.abs(z - r) <= F.band) && x >= F.minX && x <= F.maxX && ctx.ok(x, z);
  return {
    area: { minX: F.minX, maxX: F.maxX, minZ: F.rows[0] - F.band, maxZ: F.rows[1] + F.band },
    ok: onVerge, y: ctx.y, count: F.count, edge: 0.7, flowers: 0, grass: F.grass, seedColours: [...F.seedColours], height: 0.8, seed: F.seed,
  };
}

/** The tufts' places, as data (pure: the same call gives the same list). @param {Parameters<typeof options>[0]} ctx */
export function firstViewPlacements(ctx) {
  return meadowPlacements(options(ctx)).slice(0, FIRST_VIEW.maxTufts);
}

/**
 * Adds the tufts to `scene`; returns { object, tufts, triangles, wrap(life) } where wrap() ticks the kit's wind with the walk's clock.
 * `tier` is the water quality the Gorge was built with (a name or { name, rung }).
 * @param {import('three').Object3D} scene
 * @param {Parameters<typeof options>[0] & { tier?: unknown, reducedMotion?: boolean }} ctx
 */
export function addFirstView(scene, ctx) {
  const tier = /** @type {string | { name?: string, rung?: number, bare?: boolean } | undefined} */ (ctx.tier);
  const lite = tier === 'lite' || (typeof tier === 'object' && !!tier && (tier.bare === true || (tier.rung ?? 0) >= 5));
  const plant = makeMeadow({ ...options(ctx), tier, reducedMotion: !!ctx.reducedMotion });
  if (lite) plant.dispose(); // LITE draws none
  else { plant.object.name = 'gorge:firstView'; scene.add(plant.object); }
  return {
    object: plant.object,
    tufts: lite ? 0 : plant.stats.count,
    triangles: lite ? 0 : plant.stats.count * plant.stats.trianglesEach,
    /** @template {{ update: Function }} L @param {L} life @returns {L} */
    wrap(life) {
      if (lite) return life;
      const update = life.update;
      life.update = (/** @type {number} */ dt, /** @type {number} */ t, /** @type {unknown[]} */ ...rest) => {
        if (typeof t === 'number') plant.update(t);
        return update.call(life, dt, t, ...rest);
      };
      return life;
    },
  };
}
